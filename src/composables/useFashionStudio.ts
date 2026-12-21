import { computed, onBeforeUnmount, onMounted, ref, toRaw, watch } from "vue";
import { referenceImageError, type useStudio } from "./useStudio";
import { cacheMedia } from "@/lib/studio-api";
import { saveRecord, type StudioRecord } from "@/lib/studio-history";
import {
  buildFashionPrompt, fashionPackagePurposes, fashionTargets, type FashionAnalysis, type FashionBrief,
  type FashionJob, type FashionPlan, type FashionShot,
} from "@/lib/studio-fashion";
import {
  claimFashionJob, claimFashionReview, deleteFashionJob, deleteFashionProduct, readFashionJobs, readFashionProducts,
  saveFashionJob, saveFashionJobs, saveFashionProduct, type FashionProduct,
} from "@/lib/studio-fashion-storage";
import { fashionAiStatus, fashionAnalysisImage, requestFashionAi } from "@/lib/studio-fashion-ai";
import type { FashionVlogDraft } from "@/lib/studio-vlog";

type Studio = ReturnType<typeof useStudio>;
type Photo = { file: File; role: string; url: string };
const photoRoles = ["平铺主图", "挂拍图", "正面", "背面", "细节", "补充"];
const defaults = (): FashionBrief => ({
  productName: "", target: "模特展示", modelStyle: "自然棚拍", modelAppearance: "", modelMarket: "", scene: "简洁棚拍", colors: "", customPrompt: "",
  audience: "", channel: "商品详情页", positioning: "", brandStyle: "", productFacts: "", lockedFeatures: [],
  packagePurpose: "video", packageRequest: "",
});
const clone = <T>(value: T): T => structuredClone(toRaw(value));
const message = (cause: unknown) => cause instanceof Error ? cause.message : "操作未完成，请重试。";

export function useFashionStudio(studio: Studio) {
  const brief = ref(defaults());
  const photos = ref<Photo[]>([]);
  const modelPhoto = ref<{ file: File; url: string }>();
  const analysis = ref<FashionAnalysis>();
  const plans = ref<FashionPlan[]>([]);
  const selectedPlanId = ref("");
  const selectedShotIds = ref<string[]>([]);
  const products = ref<FashionProduct[]>([]);
  const selectedProductIds = ref<string[]>([]);
  const jobs = ref<FashionJob[]>([]);
  const aiAvailable = ref<boolean | null>(null);
  const aiBusy = ref("");
  const feedback = ref("");
  const error = ref("");
  const storageError = ref("");
  const loading = ref(true);
  const running = ref(false);
  const preparing = ref(false);
  const paused = ref(true);
  const planMode = ref<"manual" | "ai">("manual");
  const studioMode = ref<"director" | "manual">("director");
  const autoReview = ref(true);
  const editTarget = ref<{ record: StudioRecord; index: number }>();
  const editInstruction = ref("");
  const comparison = ref<{ record: StudioRecord; index: number }>();
  const showVersions = ref(false);
  const viewedLegacyId = ref("");
  const initialized = ref(false);
  const statusController = new AbortController();
  const thumbnails = new WeakMap<Blob, Promise<string>>();
  let aiController: AbortController | undefined;
  let disposed = false;
  const isConnected = computed(() => !!studio.sessions.image.key);
  const imageModels = computed(() => studio.sessions.image.models.filter(model => model.kind === "image"));
  const busy = computed(() => !!studio.submitting.value || running.value || preparing.value || !!aiBusy.value || loading.value);
  const selectedPlan = computed(() => plans.value.find(plan => plan.id === selectedPlanId.value));
  const chosenShots = computed(() => selectedPlan.value?.shots.filter(shot => selectedShotIds.value.includes(shot.id)) ?? []);
  const directorStale = computed(() => {
    const plan = selectedPlan.value;
    return !!plan?.direction && (plan.packagePurpose !== brief.value.packagePurpose ||
      plan.packageRequest !== brief.value.packageRequest?.trim());
  });
  const directorReady = computed(() => planMode.value === "ai" && !!selectedPlan.value?.direction &&
    !directorStale.value && !!chosenShots.value.length);
  const featureKeys = computed(() => analysis.value?.attributes.map(attribute => `${attribute.name}：${attribute.value}`) ?? []);
  const selectedFeatureCount = computed(() => featureKeys.value.filter(feature => brief.value.lockedFeatures?.includes(feature)).length);
  const allFeaturesSelected = computed(() => featureKeys.value.length > 0 && selectedFeatureCount.value === featureKeys.value.length);
  const someFeaturesSelected = computed(() => selectedFeatureCount.value > 0 && !allFeaturesSelected.value);
  const productRecords = computed(() => studio.history.value.filter(record => record.fashion &&
    (record.fashion.productId === brief.value.productId || record.id === viewedLegacyId.value)));
  const currentRecord = computed(() => {
    const selected = studio.selected.value;
    if (selected?.fashion && (selected.fashion.productId === brief.value.productId || selected.id === viewedLegacyId.value)) return selected;
    return productRecords.value[0];
  });
  const visibleRecords = computed(() => showVersions.value ? productRecords.value : currentRecord.value ? [currentRecord.value] : []);
  const usesModel = computed(() => !!modelPhoto.value && ["模特展示", "场景图"].includes(brief.value.target));
  const generatedPrompt = computed(() => buildFashionPrompt(brief.value, photos.value.map(photo => photo.role), usesModel.value));
  const queuedCount = computed(() => jobs.value.filter(job => job.state === "queued").length);
  const previousVersion = computed(() => {
    const revision = comparison.value?.record.fashion?.revision;
    if (!revision) return;
    return studio.history.value.find(record => record.id === revision.parentRecordId)?.media[revision.mediaIndex];
  });

  function originalPhotos(record: StudioRecord): { file: File; role: string }[] {
    const job = jobs.value.find(item => item.recordId === record.id);
    if (job) {
      return job.originals ?? job.references.slice(Number(job.hasModel)).map((file, index) => ({
        file, role: job.photoRoles[index] ?? "补充",
      }));
    }
    const parentId = record.fashion?.revision?.parentRecordId;
    const parent = parentId && studio.history.value.find(item => item.id === parentId);
    if (parent) return originalPhotos(parent);
    const productId = record.fashion?.productId;
    if (productId === brief.value.productId || record.id === viewedLegacyId.value) {
      const saved = products.value.find(product => product.id === productId);
      return saved?.photos ?? photos.value;
    }
    return products.value.find(product => product.id === productId)?.photos ?? [];
  }
  const comparisonOriginals = computed(() => comparison.value && !previousVersion.value
    ? originalPhotos(comparison.value.record).map(photo => ({
      role: photo.role, url: studio.mediaSource({ blob: photo.file, url: "" }),
    }))
    : []);

  function cancelAi() {
    aiController?.abort();
    aiController = undefined;
    aiBusy.value = "";
  }
  function invalidatePhotos() {
    cancelAi();
    analysis.value = undefined;
    plans.value = [];
    selectedPlanId.value = "";
    selectedShotIds.value = [];
    planMode.value = "manual";
    brief.value.lockedFeatures = [];
  }
  function releasePhotos() {
    photos.value.forEach(photo => URL.revokeObjectURL(photo.url));
    photos.value = [];
    removeModel();
  }
  function addPhotos(files?: FileList | null) {
    if (!files?.length || busy.value) return;
    error.value = "";
    const added: Photo[] = [];
    for (const file of files) {
      const issue = referenceImageError(file);
      if (issue) { error.value = issue; continue; }
      if (photos.value.length + added.length + Number(!!modelPhoto.value) >= 8) {
        error.value = "参考图含模特照片最多 8 张。"; break;
      }
      added.push({ file, role: photoRoles[photos.value.length + added.length] ?? "补充", url: URL.createObjectURL(file) });
    }
    if (added.length) { invalidatePhotos(); photos.value.push(...added); }
  }
  function pickPhotos(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    addPhotos(input.files);
    input.value = "";
  }
  function removePhoto(index: number) {
    if (busy.value) return;
    const [photo] = photos.value.splice(index, 1);
    if (photo) URL.revokeObjectURL(photo.url);
    invalidatePhotos();
  }
  function removeModel() {
    if (modelPhoto.value) URL.revokeObjectURL(modelPhoto.value.url);
    modelPhoto.value = undefined;
  }
  function pickModel(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file || busy.value) return;
    error.value = referenceImageError(file);
    if (error.value) return;
    if (photos.value.length >= 8) { error.value = "请先移除一张商品图，再添加模特照片。"; return; }
    removeModel();
    modelPhoto.value = { file, url: URL.createObjectURL(file) };
  }
  function restoreBrief(saved: Partial<FashionBrief>) {
    const next = defaults();
    for (const key of ["productName", "modelStyle", "modelAppearance", "modelMarket", "scene", "colors", "customPrompt", "audience", "channel", "positioning", "brandStyle", "productFacts", "productId", "packageRequest"] as const) {
      if (typeof saved[key] === "string") next[key] = saved[key]!.slice(0, key === "customPrompt" ? 4000 : 2000);
    }
    if (fashionTargets.includes(saved.target!)) next.target = saved.target!;
    if (fashionPackagePurposes.some(item => item.id === saved.packagePurpose)) next.packagePurpose = saved.packagePurpose;
    next.lockedFeatures = Array.isArray(saved.lockedFeatures) ? saved.lockedFeatures.filter(item => typeof item === "string").slice(0, 20) : [];
    brief.value = next;
  }
  async function saveProduct() {
    if (!photos.value.length) throw new Error("请先上传商品照片，再保存商品档案。");
    brief.value.productId ||= crypto.randomUUID();
    const product: FashionProduct = {
      id: brief.value.productId, updatedAt: Date.now(), brief: clone(brief.value),
      photos: photos.value.map(photo => ({ file: toRaw(photo.file), role: photo.role })),
      modelPhoto: modelPhoto.value?.file,
      analysis: analysis.value ? clone(analysis.value) : undefined,
      plans: clone(plans.value),
      selectedPlanId: planMode.value === "ai" ? selectedPlanId.value : undefined,
      selectedShotIds: planMode.value === "ai" ? [...selectedShotIds.value] : undefined,
    };
    await saveFashionProduct(product);
    products.value = [product, ...products.value.filter(item => item.id !== product.id)];
    return product;
  }
  async function saveProductClick() {
    error.value = "";
    try { await saveProduct(); feedback.value = "商品资料与原始照片已保存在此浏览器。"; }
    catch (cause) { storageError.value = message(cause); }
  }
  function loadProduct(product: FashionProduct) {
    viewedLegacyId.value = "";
    cancelAi();
    releasePhotos();
    restoreBrief(product.brief);
    brief.value.productId = product.id;
    photos.value = product.photos.map(photo => ({ ...photo, url: URL.createObjectURL(photo.file) }));
    if (product.modelPhoto) modelPhoto.value = { file: product.modelPhoto, url: URL.createObjectURL(product.modelPhoto) };
    analysis.value = product.analysis ? clone(product.analysis) : undefined;
    plans.value = clone(product.plans ?? []);
    selectedPlanId.value = "";
    selectedShotIds.value = [];
    planMode.value = "manual";
    const savedPlan = plans.value.find(item => item.id === product.selectedPlanId);
    studioMode.value = savedPlan?.direction || !plans.value.length ? "director" : "manual";
    if (savedPlan) {
      choosePlan(savedPlan);
      if (product.selectedShotIds) selectedShotIds.value = savedPlan.shots.filter(shot => product.selectedShotIds!.includes(shot.id)).map(shot => shot.id);
    }
    editTarget.value = undefined;
    comparison.value = undefined;
    error.value = "";
    feedback.value = "已载入商品资料、原始照片和已保存的 AI 方案。";
  }
  function newProduct() {
    viewedLegacyId.value = "";
    cancelAi(); releasePhotos();
    brief.value = defaults();
    brief.value.productId = crypto.randomUUID();
    restorePreferences();
    analysis.value = undefined; plans.value = [];
    selectedPlanId.value = ""; selectedShotIds.value = [];
    planMode.value = "manual"; editTarget.value = undefined; comparison.value = undefined;
    studioMode.value = "director";
    error.value = ""; feedback.value = "";
  }
  async function removeProduct(id: string) {
    if (jobs.value.some(job => job.productId === id && ["queued", "running"].includes(job.state))) {
      error.value = "请先完成或移除该商品的待处理任务。"; return;
    }
    try {
      await deleteFashionProduct(id);
      products.value = products.value.filter(product => product.id !== id);
      selectedProductIds.value = selectedProductIds.value.filter(value => value !== id);
      if (brief.value.productId === id) newProduct();
    } catch { storageError.value = "商品档案移除失败，请重试。"; }
  }
  function restorePreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem("studio.fashion.preferences.v1") ?? "null");
      for (const key of ["audience", "channel", "positioning", "brandStyle", "modelAppearance", "modelMarket"] as const) {
        if (typeof saved?.[key] === "string") brief.value[key] = saved[key].slice(0, 300);
      }
    } catch { /* Optional shop preferences. */ }
  }
  function savePreferences() {
    try {
      const { audience, channel, positioning, brandStyle, modelAppearance, modelMarket } = brief.value;
      localStorage.setItem("studio.fashion.preferences.v1", JSON.stringify({ audience, channel, positioning, brandStyle, modelAppearance, modelMarket }));
      feedback.value = "已保存店铺默认客群、渠道与视觉偏好。";
    } catch { storageError.value = "店铺偏好未能保存，请检查浏览器存储权限。"; }
  }
  async function requireConnection() {
    if (isConnected.value) return true;
    await studio.openKeyDialog("image"); return false;
  }
  async function thumbnail(file: Blob) {
    if (!thumbnails.has(file)) thumbnails.set(file, fashionAnalysisImage(file));
    return thumbnails.get(file)!;
  }
  async function aiInput(record?: StudioRecord, index?: number) {
    const originals = record ? originalPhotos(record) : photos.value;
    if (!originals.length) throw new Error("请上传或载入这款商品的原始照片。");
    const input = {
      brief: record?.fashion ? clone(record.fashion) : clone(brief.value),
      photos: await Promise.all(originals.map(async photo => ({ role: photo.role, dataUrl: await thumbnail(toRaw(photo.file)) }))),
      analysis: analysis.value ? clone(analysis.value) : undefined,
      hasModel: !!modelPhoto.value,
      resultImage: undefined as string | undefined,
    };
    if (record && index !== undefined) {
      const item = record.media[index];
      const blob = item?.blob ?? (item ? await cacheMedia(item.url) : undefined);
      if (!blob || !["image/png", "image/jpeg", "image/webp"].includes(blob.type)) throw new Error("当前成果图片无法读取，请先重新打开或下载图片确认。");
      input.resultImage = await thumbnail(toRaw(blob));
    }
    return input;
  }
  async function withAi(label: string, action: (signal: AbortSignal) => Promise<void>) {
    if (busy.value || !await requireConnection() || busy.value) return;
    if (aiAvailable.value === false) { error.value = "服装 AI 服务尚未启用，请检查服务端模型配置。"; return; }
    error.value = "";
    const controller = new AbortController();
    aiController = controller;
    aiBusy.value = label;
    try { await action(controller.signal); }
    catch (cause) { if (!controller.signal.aborted) error.value = message(cause); }
    finally { if (aiController === controller) { aiBusy.value = ""; aiController = undefined; } }
  }
  async function analyze() {
    return withAi("识别商品", async signal => {
      const result = await requestFashionAi("analyze", await aiInput(), studio.sessions.image.key, signal);
      if (signal.aborted) return;
      analysis.value = result;
      for (const role of result.photoRoles) if (photos.value[role.photoIndex - 1]) photos.value[role.photoIndex - 1]!.role = role.role;
      feedback.value = "已识别商品，请核对特征并勾选必须保留的细节。";
      await saveProduct();
    });
  }
  function lockFeature(value: string, checked: boolean) {
    const locks = brief.value.lockedFeatures ?? [];
    brief.value.lockedFeatures = checked ? [...new Set([...locks, value])] : locks.filter(item => item !== value);
  }
  function toggleAllFeatures(checked: boolean) {
    const locks = new Set(brief.value.lockedFeatures ?? []);
    for (const feature of featureKeys.value) {
      if (checked) locks.add(feature);
      else locks.delete(feature);
    }
    brief.value.lockedFeatures = [...locks];
  }
  function updateAttribute(index: number, value: string) {
    const attribute = analysis.value?.attributes[index];
    if (!attribute) return;
    const previous = `${attribute.name}：${attribute.value}`;
    attribute.value = value.slice(0, 200);
    brief.value.lockedFeatures = brief.value.lockedFeatures?.map(item => item === previous ? `${attribute.name}：${attribute.value}` : item);
  }
  async function plan() {
    return withAi("规划图片", async signal => {
      if (brief.value.target === "多色图") defaultShots(brief.value);
      const result = await requestFashionAi("plan", await aiInput(), studio.sessions.image.key, signal);
      if (signal.aborted) return;
      plans.value = [...result.plans, ...plans.value.filter(item => item.direction)];
      choosePlan(result.plans[0]!);
      await saveProduct();
      feedback.value = "已生成图片方案，可编辑每张图的要求并选择需要制作的图片。";
    });
  }
  async function direct() {
    return withAi("策划素材包", async signal => {
      const result = await requestFashionAi("director", await aiInput(), studio.sessions.image.key, signal);
      if (signal.aborted) return;
      if (!analysis.value) {
        analysis.value = result.analysis;
        for (const { photoIndex, role } of result.analysis.photoRoles) {
          const photo = photos.value[photoIndex - 1];
          if (photo) photo.role = role;
        }
      }
      const plan = result.plans[0]!;
      plan.id = crypto.randomUUID();
      plan.packagePurpose = brief.value.packagePurpose;
      plan.packageRequest = brief.value.packageRequest?.trim();
      plans.value = [plan, ...plans.value.filter(item => !item.direction)];
      choosePlan(plan);
      await saveProduct();
      feedback.value = "素材包已规划，请核对实物特征并勾选要制作的图片。";
    });
  }
  function switchStudioMode(mode: typeof studioMode.value) {
    studioMode.value = mode;
    if (selectedPlan.value && !!selectedPlan.value.direction === (mode === "director")) {
      planMode.value = "ai";
      return;
    }
    const savedPlan = plans.value.find(item => !!item.direction === (mode === "director"));
    if (savedPlan) choosePlan(savedPlan);
    else planMode.value = "manual";
  }
  function choosePlan(plan: FashionPlan) {
    selectedPlanId.value = plan.id;
    selectedShotIds.value = plan.shots.map(shot => shot.id);
    planMode.value = "ai";
  }
  function toggleShot(id: string, checked: boolean) {
    selectedShotIds.value = checked ? [...new Set([...selectedShotIds.value, id])] : selectedShotIds.value.filter(value => value !== id);
  }
  function defaultShots(productBrief: FashionBrief, count = photos.value.length): FashionShot[] {
    if (productBrief.target !== "多色图") return [];
    const colors = [...new Set(productBrief.colors.split(/[、，,\n]+/).map(value => value.trim()).filter(Boolean))];
    if (!colors.length || colors.length > 6) throw new Error("请填写 1 至 6 个目标颜色，用逗号或顿号分隔。");
    return colors.map((color, index) => ({
      id: `color-${index}`, title: `${color}商品图`, target: "多色图", description: `仅展示${color}这一种颜色`,
      prompt: `仅生成一张单色商品展示图，服装主体颜色为${color}，不拼图，不并排展示多个颜色。`,
      ratio: "2:3", referenceIndexes: Array.from({ length: count }, (_, photoIndex) => photoIndex + 1), color,
    }));
  }
  function buildJobs(product: FashionProduct, shots: FashionShot[], planValue?: FashionPlan, checkResults = false) {
    const modelId = studio.form.value.model;
    if (!imageModels.value.some(model => model.id === modelId)) throw new Error("请选择可用的图片模型。");
    const work = shots.length ? shots : [undefined];
    const runId = planValue?.direction ? crypto.randomUUID() : undefined;
    const newJobs: FashionJob[] = work.map(shot => {
      const taskBrief = clone(product.brief);
      taskBrief.productId = product.id;
      taskBrief.analysis = product.analysis ? clone(product.analysis) : undefined;
      taskBrief.plan = planValue ? clone(planValue) : undefined;
      taskBrief.shot = shot ? clone(shot) : undefined;
      taskBrief.packageRunId = runId;
      if (shot) taskBrief.target = shot.target;
      const refs = shot?.referenceIndexes.length ? shot.referenceIndexes.map(index => product.photos[index - 1]).filter(Boolean) : product.photos;
      if (!refs.length) throw new Error("图片方案引用的商品照片已变更，请重新规划。");
      const includeModel = !!product.modelPhoto && ["模特展示", "场景图"].includes(taskBrief.target);
      return { id: crypto.randomUUID(), productId: product.id, productName: product.brief.productName || "未命名商品",
        brief: taskBrief, state: "queued", autoReview: checkResults, references: [...(includeModel ? [product.modelPhoto!] : []), ...refs.map(photo => toRaw(photo!.file))],
        photoRoles: refs.map(photo => photo!.role), hasModel: includeModel,
        originals: product.photos.map(photo => ({ file: toRaw(photo.file), role: photo.role })),
        settings: { modelId, size: studio.form.value.size, quality: studio.form.value.quality, ratio: shot?.ratio ?? studio.form.value.ratio } };
    });
    return newJobs;
  }
  async function generate() {
    if (busy.value || !await requireConnection() || busy.value) return;
    preparing.value = true;
    error.value = "";
    try {
      if (studioMode.value === "director" && !directorReady.value) throw new Error("请先策划素材包并选择要制作的图片。");
      const shots = planMode.value === "ai" ? chosenShots.value : defaultShots(brief.value);
      if (planMode.value === "ai" && !shots.length) throw new Error("请至少选择一张需要制作的图片。");
      const product = await saveProduct();
      const batch = buildJobs(product, shots, planMode.value === "ai" ? selectedPlan.value : undefined, studioMode.value === "director" && autoReview.value);
      await saveFashionJobs(batch);
      jobs.value.push(...batch);
      if (shots.length > 1) showVersions.value = true;
    } catch (cause) { error.value = message(cause); }
    finally { preparing.value = false; }
    if (!error.value) void runQueue();
  }
  function syncJob(job: FashionJob) {
    const record = studio.history.value.find(item => item.id === job.recordId);
    if (!record) return;
    job.state = record.state === "completed" ? "completed" : record.state === "failed" ? "failed"
      : record.state === "uncertain" ? "uncertain" : "running";
    job.error = record.error;
  }
  async function runQueue() {
    if (busy.value || !await requireConnection() || busy.value) return;
    running.value = true;
    paused.value = false;
    try {
      for (const job of jobs.value) {
        if (paused.value || disposed) break;
        if (job.state !== "queued") continue;
        if (!imageModels.value.some(model => model.id === job.settings.modelId)) {
          job.error = "当前图片 Key 无法使用任务的模型，请连接原 Key 后继续。";
          paused.value = true; await saveFashionJob(clone(job)); break;
        }
        if (!await claimFashionJob(job.id)) {
          job.state = "uncertain";
          job.error = "该任务已在另一个页面处理。请刷新查看状态。";
          continue;
        }
        job.state = "running";
        job.recordId = job.id;
        const prompt = buildFashionPrompt(job.brief, job.photoRoles, job.hasModel);
        const ratio = job.brief.shot?.ratio ?? job.settings.ratio;
        const size = job.brief.shot ? ratio === "1:1" ? "1024x1024" : ["3:2", "16:9"].includes(ratio) ? "1536x1024" : "1024x1536" : job.settings.size;
        const record = await studio.generate({ kind: "image", modelId: job.settings.modelId, recordId: job.id,
          prompt, fashion: clone(job.brief), referenceImages: job.references.map(file => toRaw(file)),
          stream: false, count: 1, outputFormat: "png", geminiOutput: "image", size, quality: job.settings.quality, ratio,
        });
        if (disposed) break;
        if (!record) { job.state = "queued"; job.recordId = undefined; paused.value = true; }
        else syncJob(job);
        await saveFashionJob(clone(job));
        if (["uncertain", "failed"].includes(job.state)) { paused.value = true; break; }
      }
    } catch (cause) {
      error.value = message(cause);
      paused.value = true;
    } finally { running.value = false; }
  }
  function pauseQueue() { paused.value = true; feedback.value = "已暂停后续提交，正在处理的任务会继续完成。"; }
  async function removeJob(job: FashionJob) {
    if (job.state === "running") return;
    try { await deleteFashionJob(job.id); jobs.value = jobs.value.filter(item => item.id !== job.id); }
    catch { storageError.value = "任务移除失败，请重试。"; }
  }
  async function batchGenerate() {
    if (busy.value || !await requireConnection() || busy.value) return;
    preparing.value = true;
    error.value = "";
    try {
      const selected = products.value.filter(product => selectedProductIds.value.includes(product.id));
      if (!selected.length) throw new Error("请先选择需要批量制作的商品。");
      const batch = selected.flatMap(product => {
        const savedPlan = product.plans.find(item => item.id === product.selectedPlanId) ?? product.plans.find(item => !item.direction);
        if (savedPlan?.direction && (savedPlan.packagePurpose !== product.brief.packagePurpose ||
          savedPlan.packageRequest !== product.brief.packageRequest?.trim())) {
          throw new Error(`「${product.brief.productName || "未命名商品"}」的制作需求有变，请重新策划素材包。`);
        }
        const shots = savedPlan && product.selectedShotIds && product.selectedPlanId === savedPlan.id
          ? savedPlan.shots.filter(shot => product.selectedShotIds!.includes(shot.id))
          : savedPlan?.shots ?? defaultShots(product.brief, product.photos.length);
        if (savedPlan && !shots.length) throw new Error(`请先为「${product.brief.productName || "未命名商品"}」选择要制作的图片。`);
        return buildJobs(product, shots, savedPlan, !!savedPlan?.direction && autoReview.value);
      });
      await saveFashionJobs(batch);
      jobs.value.push(...batch);
      feedback.value = `已加入 ${selected.length} 款商品的图片任务。`;
    } catch (cause) { error.value = message(cause); }
    finally { preparing.value = false; }
    if (!error.value) void runQueue();
  }
  async function persistResult(record: StudioRecord) {
    try { await saveRecord(clone(record)); }
    catch { storageError.value = "结果标记未能保存，请保留当前页面并及时下载。"; }
  }
  async function review(record: StudioRecord, index: number) {
    return withAi("检查款式", async signal => {
      await checkImage(record, index, signal);
    });
  }
  async function checkImage(record: StudioRecord, index: number, signal: AbortSignal) {
    const input = await aiInput(record, index);
    if (signal.aborted) return;
    const result = await requestFashionAi("review", input, studio.sessions.image.key, signal);
    if (signal.aborted) return;
    record.fashionReviews ??= {};
    record.fashionReviews[index] = result;
    await persistResult(record);
  }
  watch(() => {
    if (busy.value || aiAvailable.value !== true || !isConnected.value) return;
    return jobs.value.find(job => job.autoReview && job.state === "completed");
  }, job => {
    if (!job) return;
    const record = studio.history.value.find(item => item.id === job.recordId);
    if (!record?.media.length) return;
    void withAi("自动检查款式", async signal => {
      const claimed = await claimFashionReview(job.id);
      job.autoReview = false;
      if (claimed && !signal.aborted && !record.fashionReviews?.[0]) await checkImage(record, 0, signal);
    });
  });
  async function toggleAccepted(record: StudioRecord, index: number) {
    const accepted = record.fashionAccepted ?? [];
    record.fashionAccepted = accepted.includes(index) ? accepted.filter(value => value !== index) : [...accepted, index];
    await persistResult(record);
  }
  async function prepareVlog(record: StudioRecord, index: number): Promise<FashionVlogDraft | undefined> {
    if (busy.value || !record.fashion || record.state !== "completed") return;
    preparing.value = true;
    error.value = "";
    try {
      const source = record.fashion;
      const originals = originalPhotos(record).map(({ file, role }) => ({ file: toRaw(file), role }));
      if (!originals.length) throw new Error("请先载入这款商品的实物照片。");
      const plan = source.plan;
      const openingFirst = (candidate: StudioRecord) => candidate.fashion?.shot?.videoAsset === "开场参考" ? 0 : 1;
      const candidates = plan?.video && source.packageRunId
        ? productRecords.value.filter(item => item.id !== record.id && item.state === "completed" &&
          item.fashion?.packageRunId === source.packageRunId && item.fashion?.shot?.videoAsset && item.fashionAccepted?.length)
          .sort((a, b) => openingFirst(a) - openingFirst(b))
        : [];
      const selected = [{ record, index }];
      const shotIds = new Set([source.shot?.id]);
      for (const candidate of candidates) {
        const id = candidate.fashion?.shot?.id;
        if (shotIds.has(id)) continue;
        shotIds.add(id);
        selected.push({ record: candidate, index: candidate.fashionAccepted![0]! });
      }
      selected.sort((a, b) => openingFirst(a.record) - openingFirst(b.record));
      const references = await Promise.all(selected.map(async ({ record: item, index: mediaIndex }) => {
        const media = item.media[mediaIndex];
        const blob = media?.blob ?? (media ? await cacheMedia(media.url) : undefined);
        if (!blob || !["image/png", "image/jpeg", "image/webp"].includes(blob.type)) {
          throw new Error("有图片无法载入，请确认成果图可打开后再发送。");
        }
        const file = new File([toRaw(blob)], `fashion-${item.id}.${blob.type.split("/")[1]}`, { type: blob.type });
        const issue = referenceImageError(file);
        if (issue) throw new Error(issue);
        return { file, role: `生成·${item.fashion?.shot?.videoAsset || "构图参考"}` };
      }));
      if (disposed) return;
      const job = jobs.value.find(item => item.recordId === record.id);
      const savedModel = products.value.find(product => product.id === source.productId)?.modelPhoto;
      const modelReference = job ? (job.hasModel ? job.references[0] : undefined) : savedModel;
      return {
        productName: source.productName,
        facts: [source.productFacts, ...(source.lockedFeatures ?? [])].filter(Boolean).join("。"),
        context: [
          source.modelMarket && `目标市场：${source.modelMarket}`,
          source.audience && `主要客群：${source.audience}`,
          plan?.direction?.photography,
          plan?.direction?.styling,
        ].filter(Boolean).join("\n"),
        originals, references, modelPhoto: modelReference && toRaw(modelReference), video: plan?.video && clone(plan.video),
      };
    } catch (cause) { error.value = message(cause); }
    finally { preparing.value = false; }
  }
  function beginEdit(record: StudioRecord, index: number) {
    editTarget.value = { record, index };
    editInstruction.value = record.fashionReviews?.[index]?.suggestedEdit ?? "";
  }
  async function refine() {
    const target = editTarget.value;
    if (!target || !editInstruction.value.trim()) { error.value = "请填写需要修改的内容。"; return; }
    let editedPrompt = "";
    await withAi("整理修改要求", async signal => {
      const result = await requestFashionAi("refine", { ...await aiInput(target.record, target.index), instruction: editInstruction.value }, studio.sessions.image.key, signal);
      if (!signal.aborted) editedPrompt = result.prompt;
    });
    if (!editedPrompt || disposed) return;
    try {
      const originals = originalPhotos(target.record);
      if (!originals.length) throw new Error("请先载入原始商品照片，再修改图片。");
      const item = target.record.media[target.index]!;
      const blob = item.blob ?? await cacheMedia(item.url);
      if (!blob) throw new Error("当前成果图无法读取，请重新打开后重试。");
      const references = originals.slice(0, 7);
      const nextBrief = clone(target.record.fashion!);
      nextBrief.revision = { parentRecordId: target.record.id, mediaIndex: target.index, instruction: editInstruction.value.trim() };
      const prompt = [buildFashionPrompt(nextBrief, references.map(photo => photo.role)),
        `最后一张（第 ${references.length + 1} 张）为当前成果图，需要在这张图上修改。`, editedPrompt,
      ].join("\n");
      const originalModel = imageModels.value.find(model => model.id === target.record.model);
      await studio.generate({ kind: "image", prompt, fashion: nextBrief, modelId: originalModel?.id,
        referenceImages: [...references.map(photo => toRaw(photo.file)), new File([toRaw(blob)], "current-result.png", { type: blob.type })],
        stream: false, count: 1, outputFormat: "png", geminiOutput: "image",
        size: target.record.settings.size, ratio: target.record.settings.ratio, quality: target.record.settings.quality,
      });
      editTarget.value = undefined;
      showVersions.value = true;
    } catch (cause) { error.value = message(cause); }
  }
  async function openRecord(record: StudioRecord, edit = false) {
    await ready;
    const saved = products.value.find(product => product.id === record.fashion?.productId);
    if (saved) loadProduct(saved);
    else {
      releasePhotos();
      restoreBrief(record.fashion ?? {});
      analysis.value = record.fashion?.analysis;
      plans.value = record.fashion?.plan ? [clone(record.fashion.plan)] : [];
      feedback.value = "已恢复图片资料，原始商品照片请重新上传并保存。";
      if (!record.fashion?.productId) viewedLegacyId.value = record.id;
    }
    studio.selectRecord(record);
    if (edit) studio.reuse(record);
  }
  function downloadManifest() {
    const entries = productRecords.value.map(record => ({
      id: record.id, productName: record.fashion?.productName, shot: record.fashion?.shot?.title ?? record.fashion?.target,
      state: record.state, accepted: record.fashionAccepted ?? [], parent: record.fashion?.revision?.parentRecordId,
    }));
    const blob = new Blob([JSON.stringify({ product: brief.value.productName, images: entries }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "服装视觉-成果清单.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  let resolveReady!: () => void;
  const ready = new Promise<void>(resolve => { resolveReady = resolve; });
  onMounted(async () => {
    try {
      restorePreferences();
      const draft = JSON.parse(localStorage.getItem("studio.fashion.draft.v1") ?? "null");
      if (draft && typeof draft === "object") restoreBrief(draft);
      brief.value.productId ||= crypto.randomUUID();
      const results = await Promise.allSettled([readFashionProducts(), readFashionJobs(), studio.loadHistory()]);
      if (results[0].status === "fulfilled") products.value = results[0].value.sort((first, second) => second.updatedAt - first.updatedAt);
      else storageError.value = "本地商品库不可用，请检查浏览器存储权限。";
      if (results[1].status === "fulfilled") {
        jobs.value = results[1].value;
        jobs.value.forEach(job => {
          syncJob(job);
          if (job.state === "running" && !studio.history.value.some(record => record.id === job.recordId)) job.state = "uncertain";
        });
      }
      const current = products.value.find(product => product.id === brief.value.productId);
      if (current) {
        const textDraft = clone(brief.value);
        loadProduct(current);
        brief.value = textDraft;
      }
    } catch { storageError.value = "部分本地资料无法恢复，请检查浏览器存储权限。"; }
    finally { loading.value = false; initialized.value = true; resolveReady(); }
    aiAvailable.value = await fashionAiStatus(statusController.signal);
  });
  watch(brief, value => {
    if (!initialized.value) return;
    try { localStorage.setItem("studio.fashion.draft.v1", JSON.stringify(value)); }
    catch { storageError.value = "商品文字草稿未能保存。"; }
  }, { deep: true });
  watch(() => studio.history.value.map(record => `${record.id}:${record.state}:${record.error ?? ""}`).join("|"), () => {
    for (const job of jobs.value) {
      const previous = `${job.state}:${job.error}`;
      syncJob(job);
      if (previous !== `${job.state}:${job.error}`) void saveFashionJob(clone(job)).catch(() => { storageError.value = "任务状态未能保存，请及时下载成果。"; });
    }
  });
  onBeforeUnmount(() => { disposed = true; paused.value = true; cancelAi(); statusController.abort(); releasePhotos(); });

  return { brief, photos, modelPhoto, analysis, plans, selectedPlanId, selectedShotIds, selectedPlan, chosenShots,
    selectedFeatureCount, allFeaturesSelected, someFeaturesSelected, studioMode, autoReview, directorReady, directorStale,
    products, selectedProductIds, jobs, aiAvailable, aiBusy, feedback, error, storageError, loading, running, paused,
    planMode, editTarget, editInstruction, comparison, showVersions, busy, isConnected, imageModels,
    currentRecord, visibleRecords, productRecords, previousVersion, comparisonOriginals, generatedPrompt, queuedCount, photoRoles,
    pickPhotos, addPhotos, removePhoto, pickModel, removeModel, analyze, plan, direct, choosePlan, toggleShot, switchStudioMode,
    lockFeature, toggleAllFeatures, updateAttribute, saveProductClick, loadProduct, newProduct, removeProduct, savePreferences,
    generate, runQueue, pauseQueue, removeJob, batchGenerate, review, toggleAccepted, beginEdit, refine, cancelAi,
    openRecord, downloadManifest, prepareVlog,
  };
}
