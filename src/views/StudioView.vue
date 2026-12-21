<script setup lang="ts">
import { useHead } from "@unhead/vue";
import {
  Image,
  Video,
  Sparkles,
  ArrowUpRight,
  LayoutDashboard,
  MessageCircle,
  KeyRound,
  X,
  Eye,
  EyeOff,
  Upload,
  Download,
  RotateCcw,
  Trash2,
  Clock3,
  LoaderCircle,
  Check,
  CircleAlert,
  ArrowRight,
  ShieldCheck,
  Pause,
} from "@lucide/vue";
import { referenceImageError, useStudio } from "@/composables/useStudio";
import { fashionAnalysisImage } from "@/lib/studio-fashion-ai";
import VlogTemplateGallery from "@/components/VlogTemplateGallery.vue";
import VlogPublication from "@/components/VlogPublication.vue";
import VlogAiAssistant from "@/components/VlogAiAssistant.vue";
import { vlogTemplates, type VlogTemplate } from "@/data/studio-vlog-templates";
import { buildFashionVlogDirection, buildVlogPrompt, vlogFocusOptions, type VlogBrief, type VlogPlatform, type VlogShopContext } from "@/lib/studio-vlog";
import { requestVlogDirector, verifyVlogAiKey, type VlogAiModel, type VlogDirectorPlan } from "@/lib/studio-vlog-ai";
import FashionStudio from "@/components/FashionStudio.vue";
import type { StudioRecord } from "@/lib/studio-history";
import { videoReferenceLimit } from "@/lib/studio-api";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

useHead({
  title: "AIGOKEY Studio · 生图与生视频",
  meta: [
    {
      name: "description",
      content:
        "用一句话创作图片与视频。连接你的 AIGOKEY API Key，自由选择模型、上传参考图，保存每一次灵感。",
    },
  ],
});
const studio = useStudio();
const fashionStudio = ref<InstanceType<typeof FashionStudio>>();
const {
  API_BASE,
  CONSOLE_ORIGIN,
  mode,
  form,
  models,
  vlogModels,
  unsupportedIds,
  modelCatalogTotal,
  model,
  connected,
  isGpt,
  isGemini,
  isMuse,
  isGrokImage,
  supportsReference,
  durationOptions,
  resolutionOptions,
  ratioOptions,
  examples,
  keyDialog,
  clearDialog,
  keyDrafts,
  hasKeyInput,
  connecting,
  error,
  notice,
  storageWarning,
  preview,
  history,
  historyLoaded,
  historyLoading,
  historyError,
  loadHistory,
  selected,
  historyFilter,
  filteredHistory,
  submitting,
  polling,
  hydrating,
  playbackErrors,
  sessions,
  mediaSource,
  isPdf,
  openKeyDialog,
  closeKeyDialog,
  connectKeys,
  disconnect,
  setExample,
  removeReference,
  pickFile,
  pickAudioFile,
  dropFile,
  generate,
  resume,
  pause,
  selectRecord,
  ensureVideoPlayable,
  mediaKey,
  reuse,
  download,
  clearWorks,
  stateLabel,
  formatDate,
} = studio;
const route = useRoute();
const router = useRouter();
type StudioPanel = "vlog" | "fashion" | "image" | "video" | "history";
const activePanel = ref<StudioPanel>(route.path.startsWith("/studio/fashion") ? "fashion" : "vlog");
watch(() => [route.path, route.query.panel], () => {
  activePanel.value = route.path.startsWith("/studio/fashion") ? "fashion"
    : ["image", "video", "history"].includes(String(route.query.panel)) ? route.query.panel as StudioPanel : "vlog";
  mode.value = activePanel.value === "vlog" || activePanel.value === "video" ? "video" : "image";
  if (activePanel.value === "history" && typeof window !== "undefined") void loadHistory();
}, { immediate: true });
function navigatePanel(panel: StudioPanel) {
  activePanel.value = panel;
  if (panel !== "history") mode.value = panel === "vlog" || panel === "video" ? "video" : "image";
  void router.push(panel === "fashion" ? "/studio/fashion/" : panel === "vlog" ? "/studio/" : { path: "/studio/", query: { panel } });
}
useHead(() => ({ title: activePanel.value === "fashion" ? "服装视觉 · AIGOKEY Studio" : "AIGOKEY Studio · 生图与生视频" }));
const historyHeading = ref<HTMLHeadingElement>();
const supportDialog = ref<HTMLDialogElement>();
const selectedVlogTemplate = ref<VlogTemplate>();
const vlogProductName = ref("");
const vlogSellingPoint = ref("");
const vlogFocus = ref<VlogBrief["focus"]>("outfit");
const vlogPrompt = ref("");
const vlogDuration = ref(6);
const vlogRatio = ref("9:16");
const vlogSettingsHeading = ref<HTMLHeadingElement>();
const unavailableVlogVideos = ref(new Set<string>());
const vlogModelPhoto = ref<{ file: File; url: string }>();
const vlogModelPhotoError = ref("");
const vlogPhotoRoles = ["整体", "正面", "背面", "细节", "搭配", "补充"];
const vlogPhotos = ref<{ file: File; url: string; role: string }[]>([]);
const vlogPhotoError = ref("");
const vlogPhotoLimit = computed(() => model.value ? videoReferenceLimit(model.value) || 9 : 9);
const vlogReferenceCount = computed(() => vlogPhotos.value.length + (vlogModelPhoto.value ? 1 : 0));
const vlogPhotosExceedLimit = computed(() => vlogReferenceCount.value > vlogPhotoLimit.value);
const vlogRecord = computed(() => selected.value?.kind === "video" && selected.value.vlog ? selected.value : undefined);
const vlogBrief = computed<VlogBrief>(() => ({
  productName: vlogProductName.value.trim(),
  sellingPoint: vlogSellingPoint.value.trim(),
  focus: vlogFocus.value,
  templateId: selectedVlogTemplate.value?.id,
  customPrompt: vlogPrompt.value,
}));
const vlogGeneratedPrompt = computed(() => buildVlogPrompt(vlogBrief.value, {
  templatePrompt: selectedVlogTemplate.value?.prompt,
  photoRoles: vlogPhotos.value.map(photo => photo.role),
  hasModel: !!vlogModelPhoto.value,
  duration: vlogDuration.value,
  ratio: vlogRatio.value,
}));
const vlogAiError = ref("");
const vlogAiApplied = ref(false);
const vlogAiPublication = ref<VlogDirectorPlan>();
const vlogAiPlanDraft = ref<VlogDirectorPlan>();
const vlogAiAppliedPlan = ref<VlogDirectorPlan>();
const vlogShopAudience = ref("");
const vlogShopPositioning = ref("");
const vlogShopStyle = ref("");
const vlogAiAnalysis = ref<string[]>([]);
const vlogAiDirectorBusy = ref(false);
const vlogAiDirectorError = ref("");
const vlogAiMissing = ref<string[]>([]);
const vlogAiTemplateId = ref("");
const vlogAiPlatform = ref<VlogPlatform>("小红书");
const vlogDraftReady = ref(false);
const vlogDraftFeedback = ref("");
const vlogCoverFeedback = ref("");
const vlogCoverBusy = ref(false);
const vlogVideoReady = ref(false);
const vlogDraftKey = "studio.vlog.draft.v1";
const vlogLlmStorageKey = "aigokey-studio-key-llm";
const vlogLlmKey = ref("");
const vlogLlmKeyInput = ref("");
const vlogLlmRemember = ref(false);
const vlogLlmShowKey = ref(false);
const vlogLlmKeyBusy = ref(false);
const vlogLlmKeyError = ref("");
const vlogLlmModels = ref<VlogAiModel[]>([]);
const vlogLlmModelId = ref("");
const vlogAiReferenceIndexes = ref<number[]>([]);
const vlogAiPlanSignature = ref("");
const vlogLlmKeyController = ref<AbortController>();
const vlogShopPreferencesKey = "studio.fashion.preferences.v1";
function currentVlogPlanSignature() {
  return JSON.stringify({
    brief: vlogBrief.value,
    roles: vlogPhotos.value.map(photo => photo.role),
    duration: vlogDuration.value,
    ratio: vlogRatio.value,
    hasModel: !!vlogModelPhoto.value,
    audience: vlogShopAudience.value,
    positioning: vlogShopPositioning.value,
    brandStyle: vlogShopStyle.value,
  });
}
const vlogAiPlanCurrent = computed(() => !!vlogAiPlanSignature.value && vlogAiPlanSignature.value === currentVlogPlanSignature());
function saveVlogShopPreferences() {
  try {
    localStorage.setItem(vlogShopPreferencesKey, JSON.stringify({
      audience: vlogShopAudience.value,
      positioning: vlogShopPositioning.value,
      brandStyle: vlogShopStyle.value,
    }));
    vlogDraftFeedback.value = "店铺偏好已保存，后续 AI 策划会自动参考。";
  } catch { vlogDraftFeedback.value = "店铺偏好未能保存，请检查浏览器存储权限。"; }
}
async function connectVlogLlmKey(key = vlogLlmKeyInput.value.trim()) {
  if (vlogLlmKeyBusy.value) return;
  if (!key) { vlogLlmKeyError.value = "请输入大语言模型 API Key。"; return; }
  if (/\s/.test(key)) { vlogLlmKeyError.value = "请输入完整的 API Key，不要包含空格。"; return; }
  vlogLlmKeyBusy.value = true;
  vlogLlmKeyError.value = "";
  vlogLlmKeyController.value?.abort();
  const controller = new AbortController();
  vlogLlmKeyController.value = controller;
  try {
    const availableModels = await verifyVlogAiKey(key, controller.signal);
    vlogLlmModels.value = availableModels;
    vlogLlmModelId.value = availableModels.find(item => item.id === "gpt-6.2-sol")?.id ?? availableModels[0].id;
    vlogLlmKey.value = key;
    vlogLlmKeyInput.value = "";
    vlogLlmShowKey.value = false;
    try {
      if (vlogLlmRemember.value) localStorage.setItem(vlogLlmStorageKey, key);
      else localStorage.removeItem(vlogLlmStorageKey);
    } catch { storageWarning.value = "浏览器无法保存 API Key，本次仍可连接使用。"; }
    notice.value = "大语言模型 Key 已连接，服装识别和策划会直接从网页调用。";
  } catch (cause) {
    if (!controller.signal.aborted) vlogLlmKeyError.value = cause instanceof Error ? cause.message : "大语言模型 Key 连接失败，请重试。";
  } finally {
    if (vlogLlmKeyController.value === controller) vlogLlmKeyController.value = undefined;
    vlogLlmKeyBusy.value = false;
  }
}
function disconnectVlogLlmKey() {
  if (vlogLlmKeyBusy.value) return;
  vlogLlmKeyController.value?.abort();
  vlogLlmKey.value = "";
  vlogLlmKeyInput.value = "";
  vlogLlmKeyError.value = "";
  vlogLlmModels.value = [];
  vlogLlmModelId.value = "";
  vlogAiPlanDraft.value = undefined;
  vlogAiPublication.value = undefined;
  vlogAiAppliedPlan.value = undefined;
  vlogAiPlanSignature.value = "";
  vlogAiReferenceIndexes.value = [];
  try { localStorage.removeItem(vlogLlmStorageKey); } catch { /* Key can disconnect in memory. */ }
}
onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(vlogDraftKey) ?? "null");
    if (saved && typeof saved === "object") {
      vlogProductName.value = typeof saved.productName === "string" ? saved.productName.slice(0, 60) : "";
      vlogSellingPoint.value = typeof saved.sellingPoint === "string" ? saved.sellingPoint.slice(0, 180) : "";
      vlogPrompt.value = typeof saved.customPrompt === "string" ? saved.customPrompt.slice(0, 8000) : "";
      if (typeof saved.duration === "number" && Number.isFinite(saved.duration))
        vlogDuration.value = closestVlogDuration(saved.duration);
      if (ratioOptions.value.includes(saved.ratio)) vlogRatio.value = saved.ratio;
      if (vlogFocusOptions.some(item => item.id === saved.focus)) vlogFocus.value = saved.focus;
      selectedVlogTemplate.value = vlogTemplates.find(item => item.id === saved.templateId);
      if (selectedVlogTemplate.value && typeof saved.duration !== "number")
        vlogDuration.value = closestVlogDuration(selectedVlogTemplate.value.duration);
      vlogDraftFeedback.value = "已恢复上次填写的信息，照片请重新上传。";
    }
  } catch { /* The form also works without local storage. */ }
  vlogDraftReady.value = true;
  try {
    const prefs = JSON.parse(localStorage.getItem(vlogShopPreferencesKey) ?? "null");
    vlogShopAudience.value = typeof prefs?.audience === "string" ? prefs.audience.slice(0, 180) : "";
    vlogShopPositioning.value = typeof prefs?.positioning === "string" ? prefs.positioning.slice(0, 180) : "";
    vlogShopStyle.value = typeof prefs?.brandStyle === "string" ? prefs.brandStyle.slice(0, 180) : "";
    const key = localStorage.getItem(vlogLlmStorageKey);
    if (key) {
      vlogLlmRemember.value = true;
      vlogLlmKeyInput.value = key;
      void connectVlogLlmKey(key);
    }
  } catch { /* Browser preferences and the 大语言模型 key are optional. */ }
});
watch([vlogBrief, vlogDuration, vlogRatio], ([brief]) => {
  if (!vlogDraftReady.value) return;
  try {
    localStorage.setItem(vlogDraftKey, JSON.stringify({ ...brief, duration: vlogDuration.value, ratio: vlogRatio.value }));
    vlogDraftFeedback.value = "文字和模板已自动保存在此浏览器。";
  } catch {
    vlogDraftFeedback.value = "浏览器未能保存草稿，离开前请保留已填写的信息。";
  }
}, { flush: "post" });
async function runVlogDirector(platform: VlogPlatform) {
  if (vlogAiDirectorBusy.value || submitting.value) return;
  if (!vlogLlmKey.value) { await openKeyDialog("video"); return; }
  if (!vlogPhotos.value.length) { vlogAiDirectorError.value = "请先上传一张服装照片。"; return; }
  vlogAiDirectorBusy.value = true;
  vlogAiDirectorError.value = "";
  const controller = new AbortController();
  vlogLlmKeyController.value = controller;
  try {
    const photos = await Promise.all(vlogPhotos.value.map(async photo => ({
      role: photo.role,
      dataUrl: await fashionAnalysisImage(photo.file),
    })));
    const plan = await requestVlogDirector({
      brief: vlogBrief.value,
      shop: { audience: vlogShopAudience.value, positioning: vlogShopPositioning.value, brandStyle: vlogShopStyle.value },
      photos, hasModel: !!vlogModelPhoto.value, duration: vlogDuration.value, ratio: vlogRatio.value, platform,
      templates: vlogTemplates.map(template => ({ id: template.id, title: template.title, description: template.description, duration: template.duration, ratio: template.ratio, styles: template.styles })),
    }, vlogLlmKey.value, vlogLlmModelId.value, controller.signal);
    if (!controller.signal.aborted) {
      vlogAiPlanDraft.value = plan;
      vlogLlmModelId.value = plan.modelId;
      vlogAiAnalysis.value = plan.analysis.attributes.slice(0, 5).map(item => item.name + "：" + item.value);
      vlogAiMissing.value = [...new Set([...plan.analysis.issues, ...(plan.plan.direction?.missing ?? [])])].slice(0, 4);
      vlogAiTemplateId.value = plan.plan.templateId ?? "";
    }
  } catch (cause) {
    if (!controller.signal.aborted) vlogAiDirectorError.value = cause instanceof Error ? cause.message : "大语言模型暂时无法策划，请稍后重试。";
  } finally {
    if (vlogLlmKeyController.value === controller) vlogLlmKeyController.value = undefined;
    vlogAiDirectorBusy.value = false;
  }
}
async function applyVlogAiPlan(plan: VlogDirectorPlan) {
  selectedVlogTemplate.value = vlogTemplates.find(item => item.id === plan.plan.templateId);
  const duration = plan.plan.video?.duration ?? vlogDuration.value;
  vlogDuration.value = closestVlogDuration(duration);
  const ratio = plan.plan.video?.ratio ?? "9:16";
  vlogRatio.value = ratioOptions.value.includes(ratio) ? ratio : "9:16";
  vlogPrompt.value = [buildFashionVlogDirection(plan.plan.video), plan.plan.direction?.photography, plan.plan.direction?.styling]
    .filter(Boolean).join("\n\n");
  for (const role of plan.analysis.photoRoles) {
    const photo = vlogPhotos.value[role.photoIndex - 1];
    if (photo) photo.role = role.role;
  }
  vlogAiReferenceIndexes.value = [...plan.videoReferenceIndexes];
  vlogAiAppliedPlan.value = plan;
  vlogAiPublication.value = plan;
  vlogAiPlatform.value = plan.platform;
  await nextTick();
  vlogAiPlanSignature.value = currentVlogPlanSignature();
  vlogAiApplied.value = true;
  vlogAiError.value = "AI 服装识别和镜头方案已应用，可以生成视频。";
}
const vlogPlayer = ref<HTMLVideoElement>();
const vlogSources = computed(() =>
  (vlogRecord.value?.media ?? [])
    .map((item, index) => ({ url: mediaSource(item), index, cached: !!item.blob }))
    .sort((first, second) => Number(second.cached) - Number(first.cached)),
);
watch(() => vlogSources.value[0]?.url, () => {
  vlogVideoReady.value = false;
  vlogCoverFeedback.value = "";
});
const vlogGenerating = computed(() =>
  vlogRecord.value &&
  (vlogRecord.value.state === "submitting" || polling.has(vlogRecord.value.id)),
);
const vlogDurationOptions = computed(() => {
  if (vlogModels.value.some((item) => item.id === form.value.model))
    return durationOptions.value;
  return [5, 6, 7, 10, 15];
});
const inspirationCategories = ["全部", "电商", "时尚", "家居", "美食", "数码", "品牌"];
const selectedInspirationCategory = ref("全部");
const inspirationItems = [
  {
    title: "光感精华",
    category: "电商",
    description: "清透护肤产品视觉",
    image: "/assets/studio/inspiration/skincare.webp",
    prompt: "高端护肤品广告摄影，琥珀玻璃精华瓶与面霜置于浅色石材上，柚子切片和水面倒影，青柠绿与柔和水蓝色背景，清爽自然光，细腻材质与商业静物构图。",
  },
  {
    title: "赤红针织",
    category: "时尚",
    description: "高对比时装大片",
    image: "/assets/studio/inspiration/fashion.webp",
    prompt: "时尚杂志大片，成年东亚女性身穿立体象牙白针织衫与朱红色长裙，钴蓝色建筑感背景，银色雕塑点缀，姿态松弛自信，柔和侧光，独立时装杂志的高级色彩构图。",
  },
  {
    title: "午后客厅",
    category: "家居",
    description: "阳光里的空间灵感",
    image: "/assets/studio/inspiration/interior.webp",
    prompt: "阳光充足的现代客厅，奶油色中世纪沙发、暖橡木边桌、枝叶绿植与墙面抽象珊瑚色和钴蓝色画作，午后光影投在天然亚麻上，温暖克制的家居编辑摄影。",
  },
  {
    title: "柚香抹茶",
    category: "美食",
    description: "清新夏日饮品广告",
    image: "/assets/studio/inspiration/cafe.webp",
    prompt: "清爽夏日饮品广告摄影，一杯加冰抹茶柚子饮带有细密水珠，柚子切片与抹茶粉摆放在薄荷绿和暖粉色几何台面上，明亮日光和利落阴影，精致商业静物摄影。",
  },
  {
    title: "蓝色声场",
    category: "数码",
    description: "几何科技产品视觉",
    image: "/assets/studio/inspiration/audio.webp",
    prompt: "高端耳机产品广告，缎面黑与拉丝铝材质的头戴式耳机置于钴蓝和珊瑚红几何造型之间，清晰轮廓光，细腻胶片颗粒，现代科技杂志视觉，干净有张力的构图。",
  },
  {
    title: "玫瑰与琥珀",
    category: "品牌",
    description: "细腻香氛静物大片",
    image: "/assets/studio/inspiration/fragrance.webp",
    prompt: "奢华香水编辑静物摄影，透明香水瓶与浅琥珀色液体置于银色镜面托盘，白色牡丹花瓣和酒红缎带点缀，柔粉与勃艮第红背景，窗边方向光与精致反射。",
  },
];
const visibleInspirationItems = computed(() =>
  selectedInspirationCategory.value === "全部"
    ? inspirationItems
    : inspirationItems.filter(
        (item) => item.category === selectedInspirationCategory.value,
      ),
);
function selectCreativeMode(nextMode: "image" | "video") {
  navigatePanel(nextMode);
}
function openVlog() {
  navigatePanel("vlog");
}
function openFashionVisual() {
  navigatePanel("fashion");
  error.value = "";
}
watch([activePanel, vlogModels, model], ([active, available, current]) => {
  if (active === "vlog" && available.length && !available.some((item) => item.id === current?.id))
    form.value.model = available[0].id;
});
function closestVlogDuration(duration: number) {
  return vlogDurationOptions.value.reduce(
    (closest, option) => Math.abs(option - duration) < Math.abs(closest - duration) ? option : closest,
    vlogDurationOptions.value[0] ?? duration,
  );
}
watch(vlogDurationOptions, (options) => {
  if (!options.includes(vlogDuration.value))
    vlogDuration.value = closestVlogDuration(selectedVlogTemplate.value?.duration ?? vlogDuration.value);
});
watch(ratioOptions, (options) => {
  if (activePanel.value === "vlog" && !options.includes(vlogRatio.value))
    vlogRatio.value = options.includes("9:16") ? "9:16" : options[0] ?? "9:16";
});
async function selectVlogTemplate(template: VlogTemplate) {
  if (selectedVlogTemplate.value?.id !== template.id) {
    selectedVlogTemplate.value = template;
    vlogDuration.value = closestVlogDuration(template.duration);
    error.value = "";
  }
  await nextTick();
  vlogSettingsHeading.value?.focus();
}
function addVlogModelPhoto(files?: FileList | null) {
  if (!files?.length || submitting.value) return;
  vlogModelPhotoError.value = "";
  if (files.length > 1) {
    vlogModelPhotoError.value = "模特照片最多上传一张。";
    return;
  }
  const file = files[0];
  const issue = referenceImageError(file);
  if (issue) {
    vlogModelPhotoError.value = issue;
    return;
  }
  if (vlogReferenceCount.value >= vlogPhotoLimit.value && !vlogModelPhoto.value) {
    vlogModelPhotoError.value = `当前模型最多支持 ${vlogPhotoLimit.value} 张参考图片。请先移除一张服装照片。`;
    return;
  }
  if (vlogModelPhoto.value) URL.revokeObjectURL(vlogModelPhoto.value.url);
  vlogModelPhoto.value = { file, url: URL.createObjectURL(file) };
}
function pickVlogModelPhoto(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  addVlogModelPhoto(input.files);
  input.value = "";
}
function removeVlogModelPhoto() {
  if (vlogModelPhoto.value) URL.revokeObjectURL(vlogModelPhoto.value.url);
  vlogModelPhoto.value = undefined;
  vlogModelPhotoError.value = "";
}
function addVlogPhotos(files?: FileList | null) {
  if (!files?.length || submitting.value) return;
  vlogPhotoError.value = "";
  for (const file of files) {
    const issue = referenceImageError(file);
    if (issue) {
      vlogPhotoError.value = issue;
      continue;
    }
    if (vlogReferenceCount.value >= vlogPhotoLimit.value) {
      vlogPhotoError.value = `当前模型最多支持 ${vlogPhotoLimit.value} 张参考图片。`;
      break;
    }
    vlogPhotos.value.push({
      file,
      url: URL.createObjectURL(file),
      role: vlogPhotoRoles[vlogPhotos.value.length] ?? "补充",
    });
  }
}
function pickVlogPhotos(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  addVlogPhotos(input.files);
  input.value = "";
}
function removeVlogPhoto(index: number) {
  const [photo] = vlogPhotos.value.splice(index, 1);
  URL.revokeObjectURL(photo.url);
  vlogPhotoError.value = "";
  vlogModelPhotoError.value = "";
}
onBeforeUnmount(() => {
  if (vlogModelPhoto.value) URL.revokeObjectURL(vlogModelPhoto.value.url);
  vlogPhotos.value.forEach((photo) => URL.revokeObjectURL(photo.url));
});
function generateVlog() {
  if (connected.value && !vlogModels.value.some((item) => item.id === form.value.model))
    return;
  if (vlogPhotosExceedLimit.value) return;
  const modelPhoto = vlogModelPhoto.value;
  return generate({
    prompt: vlogGeneratedPrompt.value,
    vlog: { ...vlogBrief.value },
    duration: vlogDuration.value,
    ratio: vlogRatio.value,
    sourceVideoUrl: "",
    cameraMotion: "",
    audioReference: undefined,
    referenceImages: [
      ...(modelPhoto ? [modelPhoto.file] : []),
      ...vlogPhotos.value.map((photo) => photo.file),
    ],
  });
}
function openVlogRecord(record: StudioRecord, edit = false) {
  selectRecord(record);
  if (record.fashion) {
    openFashionVisual();
    void nextTick(() => fashionStudio.value?.openRecord(record, edit));
    return;
  }
  if (!record.vlog) {
    selectCreativeMode(record.kind);
    if (edit) reuse(record);
    return;
  }
  openVlog();
  vlogProductName.value = record.vlog.productName;
  vlogSellingPoint.value = record.vlog.sellingPoint;
  vlogFocus.value = record.vlog.focus;
  vlogPrompt.value = record.vlog.customPrompt;
  selectedVlogTemplate.value = vlogTemplates.find(item => item.id === record.vlog?.templateId);
  if (vlogModels.value.some(item => item.id === record.model)) form.value.model = record.model;
  vlogDuration.value = closestVlogDuration(record.settings.duration);
  vlogRatio.value = ratioOptions.value.includes(record.settings.ratio) ? record.settings.ratio : ratioOptions.value[0] ?? "9:16";
  if (edit) notice.value = "已恢复款式信息和设置，生成前请确认当前上传的照片。";
  window.scrollTo({ top: 0, behavior: "smooth" });
}
async function downloadVlogCover() {
  const player = vlogPlayer.value;
  if (!player || !vlogVideoReady.value || vlogCoverBusy.value) return;
  vlogCoverBusy.value = true;
  vlogCoverFeedback.value = "";
  const frameTime = player.currentTime;
  player.pause();
  try {
    const canvas = document.createElement("canvas");
    canvas.width = player.videoWidth;
    canvas.height = player.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器无法截取封面，请下载视频后截取。");
    context.drawImage(player, 0, 0);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.94));
    if (!blob) throw new Error("封面导出失败，请下载视频后截取。");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `服装vlog-封面-${frameTime.toFixed(1)}s.jpg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    vlogCoverFeedback.value = "当前画面已保存为封面。";
  } catch {
    vlogCoverFeedback.value = "当前视频暂时无法截取封面，请先下载视频后截取。";
  } finally {
    vlogCoverBusy.value = false;
  }
}
function downloadVlog() {
  const record = vlogRecord.value;
  const source = vlogSources.value.find((item) => item.url === vlogPlayer.value?.currentSrc)
    ?? vlogSources.value[0];
  if (record && source) return download(record, source.index);
}
async function applyInspiration(item: (typeof inspirationItems)[number]) {
  selectCreativeMode("image");
  form.value.prompt = item.prompt;
  error.value = "";
  await nextTick();
  document.querySelector<HTMLTextAreaElement>(".studio-prompt textarea")?.focus();
  document
      .getElementById("image-panel")
    ?.scrollIntoView({ behavior: "smooth", block: "center" });
}
async function openHistory() {
  navigatePanel("history");
  void loadHistory();
  await nextTick();
  historyHeading.value?.focus();
  window.scrollTo({ top: 0 });
}
</script>

<template>
  <div class="studio-page">
    <aside class="studio-sidebar" aria-label="Studio 工作区导航">
      <a class="studio-sidebar-brand" href="/studio/" aria-label="AIGOKEY Studio 首页">
        <span class="studio-mark" aria-hidden="true"><span /></span>
        <span class="studio-wordmark">AIGOKEY <span>STUDIO</span></span>
      </a>
      <nav class="studio-sidebar-nav" role="tablist" aria-label="创作模式">
        <button
          id="vlog-tab"
          class="studio-sidebar-item"
          type="button"
          role="tab"
          :aria-selected="activePanel === 'vlog'"
          aria-controls="vlog-panel"
          :class="{ active: activePanel === 'vlog' }"
          @click="openVlog"
        >
          <Sparkles :size="17" aria-hidden="true" />
          <span>服装vlog</span>
        </button>
        <button
          id="fashion-tab"
          class="studio-sidebar-item"
          type="button"
          role="tab"
          :aria-selected="activePanel === 'fashion'"
          aria-controls="fashion-panel"
          :class="{ active: activePanel === 'fashion' }"
          @click="openFashionVisual"
        >
          <Image :size="17" aria-hidden="true" />
          <span>服装视觉</span>
        </button>
        <button
          id="image-tab"
          class="studio-sidebar-item"
          type="button"
          role="tab"
          :aria-selected="activePanel === 'image'"
          aria-controls="image-panel"
          :class="{ active: activePanel === 'image' }"
          @click="selectCreativeMode('image')"
        >
          <Image :size="17" aria-hidden="true" />
          <span>图片创作</span>
        </button>
        <button
          id="video-tab"
          class="studio-sidebar-item"
          type="button"
          role="tab"
          :aria-selected="activePanel === 'video'"
          aria-controls="video-panel"
          :class="{ active: activePanel === 'video' }"
          @click="selectCreativeMode('video')"
        >
          <Video :size="17" aria-hidden="true" />
          <span>视频创作</span>
        </button>
      </nav>
      <div class="studio-sidebar-divider" />
      <button
        class="studio-sidebar-item studio-sidebar-history"
        :class="{ active: activePanel === 'history' }"
        type="button"
        aria-label="创作历史"
        aria-controls="studio-history"
        :aria-pressed="activePanel === 'history'"
        @click="openHistory"
      >
        <Clock3 :size="17" aria-hidden="true" />
        <span>创作历史</span>
        <span v-if="historyLoaded || history.length" class="studio-sidebar-count">{{ history.length }}</span>
      </button>
      <div class="studio-sidebar-bottom">
        <button
          type="button"
          class="studio-sidebar-item"
          aria-haspopup="dialog"
          @click="supportDialog?.showModal()"
        >
          <MessageCircle :size="17" aria-hidden="true" />
          <span>联系客服</span>
        </button>
        <a
          class="studio-sidebar-item"
          :href="`${CONSOLE_ORIGIN}/keys`"
          target="_blank"
          rel="noopener noreferrer"
        >
          <LayoutDashboard :size="17" aria-hidden="true" />
          <span>控制台</span>
          <ArrowUpRight :size="10" class="studio-sidebar-indicator" aria-hidden="true" />
        </a>
        <button
          type="button"
          class="studio-sidebar-item"
          :disabled="!!submitting"
          @click="openKeyDialog(activePanel === 'vlog' || activePanel === 'video' ? 'video' : 'image')"
        >
          <KeyRound :size="17" aria-hidden="true" />
          <span>{{ connected ? "已连接" : "连接 Key" }}</span>
          <span class="studio-sidebar-indicator studio-status-dot" :class="{ connected }" aria-hidden="true" />
        </button>
      </div>
    </aside>
    <header class="studio-header">
      <div class="studio-header-title-group">
        <h1>{{ { vlog: "服装vlog", fashion: "服装视觉", image: "图片创作", video: "视频创作", history: "创作历史" }[activePanel] }}</h1>
        <button
          class="studio-key-button"
          :class="{ connected }"
          :disabled="!!submitting"
          @click="openKeyDialog(activePanel === 'vlog' || activePanel === 'video' ? 'video' : 'image')"
        >
          <span v-if="connected" class="studio-status-dot" /><KeyRound
            v-else
            :size="14"
          />
          {{ connected ? "已连接 · 管理 Key" : "连接 API Key" }}
        </button>
      </div>
      <button
        type="button"
        class="studio-mobile-support"
        aria-label="联系客服"
        aria-haspopup="dialog"
        @click="supportDialog?.showModal()"
      ><MessageCircle :size="18" aria-hidden="true" /></button>
    </header>

    <main class="studio-main" :class="{ 'studio-main-fashion': activePanel === 'fashion' }">
      <section v-if="activePanel === 'image' || activePanel === 'video'" class="studio-welcome">
        <div>
          <span class="studio-welcome-eyebrow">AIGOKEY STUDIO / VISUAL CREATION</span>
          <h2>让灵感，成为你的下一件作品</h2>
          <p>写下画面、镜头或风格，马上开始创作。</p>
        </div>
        <div class="studio-welcome-note"><ShieldCheck :size="15" /> 图片与视频使用独立 Key 计费</div>
      </section>

      <div v-if="storageWarning" class="studio-banner" role="status">
        <CircleAlert :size="16" /> {{ storageWarning }}
      </div>
      <div v-if="notice" class="studio-banner info" role="status">
        <Check :size="16" /> {{ notice
        }}<button aria-label="关闭提示" @click="notice = ''">
          <X :size="14" />
        </button>
      </div>

      <section
        v-if="activePanel === 'vlog'"
        id="vlog-panel"
        class="vlog-workspace"
        role="tabpanel"
        aria-labelledby="vlog-tab"
      >
        <div class="vlog-grid">
          <VlogTemplateGallery
            :selected-id="selectedVlogTemplate?.id"
            :submitting="!!submitting"
            :unavailable-videos="unavailableVlogVideos"
            @video-error="unavailableVlogVideos.add($event)"
            @select="selectVlogTemplate"
          />
          <section class="vlog-card vlog-settings" aria-labelledby="vlog-settings-title">
            <div class="vlog-card-heading">
              <h2 id="vlog-settings-title" ref="vlogSettingsHeading" tabindex="-1">制作 Vlog</h2>
              <p>上传衣服，选个重点，就能开始。</p>
            </div>
            <div class="studio-field" @dragover.prevent @drop.prevent="addVlogPhotos($event.dataTransfer?.files)">
              <span class="vlog-photo-label">
                服装照片 <span class="studio-field-hint">可选</span>
              </span>
              <ul v-if="vlogPhotos.length" class="vlog-photo-list">
                <li v-for="(photo, index) in vlogPhotos" :key="photo.url" class="vlog-photo-preview">
                  <img :src="photo.url" :alt="photo.file.name" />
                  <select v-model="photo.role" :aria-label="`第 ${index + 1} 张照片用途`" :disabled="!!submitting">
                    <option v-for="role in vlogPhotoRoles" :key="role" :value="role">{{ role }}</option>
                  </select>
                  <button
                    type="button"
                    :aria-label="`移除第 ${index + 1} 张服装照片`"
                    :disabled="!!submitting"
                    @click="removeVlogPhoto(index)"
                  ><X :size="14" aria-hidden="true" /></button>
                </li>
              </ul>
              <label v-if="vlogReferenceCount < vlogPhotoLimit" class="vlog-upload">
                <Upload :size="20" aria-hidden="true" />
                <strong>{{ vlogPhotos.length ? "添加服装照片" : "点击上传或拖入服装照片" }}</strong>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label="上传服装照片"
                  aria-describedby="vlog-photo-hint vlog-photo-limit"
                  multiple
                  :disabled="!!submitting"
                  @change="pickVlogPhotos"
                />
              </label>
              <small id="vlog-photo-hint" class="vlog-photo-limit">先传一张清晰的整体照，有背面或细节照可一起添加并标记用途。</small>
              <small id="vlog-photo-limit" class="vlog-photo-limit">
                参考图（含模特照片）{{ vlogReferenceCount }} / {{ vlogPhotoLimit }} 张 · JPG、PNG、WebP · 单张最大 20 MB
              </small>
              <div v-if="vlogPhotosExceedLimit || vlogPhotoError" class="studio-error" role="alert">
                <CircleAlert :size="15" aria-hidden="true" />
                <span>{{ vlogPhotosExceedLimit ? `当前模型最多支持 ${vlogPhotoLimit} 张参考图片。请移除多余照片，或更换模型。` : vlogPhotoError }}</span>
              </div>
            </div>
            <details class="vlog-options vlog-model-options">
              <summary>指定出镜模特 <span>{{ vlogModelPhoto ? "已添加" : "可选" }}</span></summary>
              <div class="studio-field">
                <span>模特照片 <span class="studio-field-hint">可选</span></span>
                <div v-if="vlogModelPhoto" class="vlog-photo-preview vlog-model-photo-selected">
                  <img :src="vlogModelPhoto.url" :alt="vlogModelPhoto.file.name" />
                  <button
                    type="button"
                    aria-label="移除模特照片"
                    :disabled="!!submitting"
                    @click="removeVlogModelPhoto"
                  ><X :size="14" aria-hidden="true" /></button>
                </div>
                <label v-else class="vlog-upload" @dragover.prevent @drop.prevent="addVlogModelPhoto($event.dataTransfer?.files)">
                  <Upload :size="20" aria-hidden="true" />
                  <strong>点击上传或拖入模特照片</strong>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-label="上传模特照片，可选"
                    aria-describedby="vlog-model-photo-hint"
                    :disabled="!!submitting"
                    @change="pickVlogModelPhoto"
                  />
                </label>
                <small id="vlog-model-photo-hint" class="vlog-photo-limit">上传后作为出镜人物参考 · JPG、PNG、WebP · 单张最大 20 MB</small>
                <div v-if="vlogModelPhotoError" class="studio-error" role="alert">
                  <CircleAlert :size="15" aria-hidden="true" /><span>{{ vlogModelPhotoError }}</span>
                </div>
              </div>
            </details>
            <div class="studio-field">
              <span>视频风格 <span class="studio-field-hint">可选</span></span>
              <div v-if="selectedVlogTemplate" class="vlog-reference">
                <details :key="selectedVlogTemplate.id">
                  <summary>{{ selectedVlogTemplate.title }}</summary>
                  <video
                    v-if="!unavailableVlogVideos.has(selectedVlogTemplate.id)"
                    :src="selectedVlogTemplate.videoUrl"
                    :aria-label="`参考视频：${selectedVlogTemplate.title}`"
                    controls
                    playsinline
                    preload="none"
                  />
                  <a v-else :href="selectedVlogTemplate.videoUrl" target="_blank" rel="noopener noreferrer">打开原视频 <ArrowUpRight :size="14" aria-hidden="true" /></a>
                </details>
                <button type="button" :disabled="!!submitting" @click="selectedVlogTemplate = undefined">使用默认风格</button>
              </div>
              <a v-else class="vlog-reference-link" href="#vlog-templates-title">自然展示 · 可选模板换风格 <ArrowRight :size="13" aria-hidden="true" /></a>
            </div>
            <label class="studio-field">
              <span>款式名称 <span class="studio-field-hint">可选</span></span>
              <input v-model="vlogProductName" placeholder="例如：米白针织开衫 / 款号 2301" maxlength="60" :disabled="!!submitting" />
            </label>
            <label class="studio-field">
              <span>一句卖点 <span class="studio-field-hint">可选</span></span>
              <input v-model="vlogSellingPoint" placeholder="填写实物特点，例如：落肩剪裁、珍珠纽扣" maxlength="180" :disabled="!!submitting" />
            </label>
            <div class="studio-field">
              <span>重点展示</span>
              <div class="vlog-choices" role="group" aria-label="重点展示">
                <button v-for="item in vlogFocusOptions" :key="item.id" type="button" :aria-pressed="vlogFocus === item.id" :disabled="!!submitting" @click="vlogFocus = item.id">{{ item.label }}</button>
              </div>
            </div>
            <details class="vlog-options vlog-advanced">
              <summary>更多设置 <span>{{ vlogDuration }} 秒 · {{ vlogRatio }}{{ selectedVlogTemplate ? ' · 已选模板' : '' }}</span></summary>
              <label class="studio-field">
                <span>视频模型</span>
                <select v-model="form.model" :disabled="!vlogModels.length || !!submitting">
                  <option v-if="!vlogModels.length" value="">{{ connected ? "当前 Key 没有可用的图生视频模型" : "连接视频 API Key 后选择" }}</option>
                  <option v-for="item in vlogModels" :key="item.id" :value="item.id">{{ item.label }}</option>
                </select>
              </label>
              <div class="studio-field-row">
                <label class="studio-field">
                  <span>时长</span>
                  <select v-model="vlogDuration" :disabled="!!submitting">
                    <option v-for="duration in vlogDurationOptions" :key="duration" :value="duration">{{ duration }} 秒</option>
                  </select>
                </label>
                <label class="studio-field">
                  <span>画面比例</span>
                  <select v-model="vlogRatio" :disabled="!!submitting">
                    <option v-for="ratio in ratioOptions" :key="ratio" :value="ratio">{{ ratio }}</option>
                  </select>
                </label>
              </div>
              <label class="studio-field vlog-prompt">
                <span>自定义镜头 <span class="studio-field-hint">可选</span></span>
                <textarea v-model="vlogPrompt" placeholder="留空使用自动方案，也可填写自己的镜头安排。" maxlength="8000" :disabled="!!submitting" />
              </label>
              <details class="vlog-plan">
                <summary>查看自动整理的镜头方案</summary>
                <p>{{ vlogGeneratedPrompt }}</p>
              </details>
            </details>
            <p v-if="connected && !vlogModels.length" class="vlog-feedback" role="status">当前视频 Key 暂无可用的图生视频模型，请连接具有相应模型权限的 Key。</p>
            <VlogAiAssistant
              :has-llm-key="!!vlogLlmKey"
              :model-id="vlogLlmModelId"
              :plan="vlogAiPlanDraft"
              :busy="vlogAiDirectorBusy"
              :error="vlogAiDirectorError"
              :submitting="!!submitting"
              @connect="openKeyDialog('video')"
              @run="runVlogDirector"
              @apply="applyVlogAiPlan"
            />
            <div v-if="error" class="studio-error" role="alert"><CircleAlert :size="15" /><span>{{ error }}</span></div>
            <button
              type="button"
              class="studio-generate vlog-generate"
              :disabled="!!submitting || vlogPhotosExceedLimit || (connected && !vlogModels.length)"
              @click="generateVlog"
            >
              <LoaderCircle v-if="submitting" class="studio-spin" :size="17" aria-hidden="true" />
              <Sparkles v-else :size="17" />
              {{ submitting ? "正在提交…" : connected ? "生成 Vlog" : "连接视频 API Key" }}
              <ArrowRight v-if="!submitting" :size="17" />
            </button>
            <p v-if="vlogDraftFeedback" class="vlog-feedback" role="status">{{ vlogDraftFeedback }}</p>
          </section>
          <section class="vlog-card vlog-output" aria-labelledby="vlog-output-title">
            <div class="vlog-card-heading">
              <h2 id="vlog-output-title">成片与发布</h2>
              <p v-if="vlogRecord?.vlog?.productName">{{ vlogRecord.vlog.productName }}</p>
            </div>
            <div v-if="vlogSources.length" class="vlog-output-result">
              <video :key="vlogSources[0].url" ref="vlogPlayer" controls playsinline preload="metadata" @loadeddata="vlogVideoReady = true" @error="vlogVideoReady = false">
                <source v-for="source in vlogSources" :key="source.index" :src="source.url" />
              </video>
              <button type="button" class="studio-generate vlog-generate" @click="downloadVlog">
                <Download :size="17" aria-hidden="true" /> 下载视频
                <ArrowRight :size="17" aria-hidden="true" />
              </button>
              <button type="button" class="studio-secondary" :disabled="!vlogVideoReady || vlogCoverBusy" @click="downloadVlogCover"><Image :size="14" aria-hidden="true" />保存当前画面作封面</button>
              <p class="vlog-feedback">播放到喜欢的画面，即可保存封面。</p>
              <p v-if="vlogCoverFeedback" class="vlog-feedback" role="status">{{ vlogCoverFeedback }}</p>
            </div>
            <div v-else-if="vlogRecord" class="vlog-output-status" role="status">
              <LoaderCircle v-if="vlogGenerating" class="studio-spin" :size="26" aria-hidden="true" />
              <strong>{{ stateLabel(vlogRecord) }}</strong>
              <p v-if="vlogRecord.error">{{ vlogRecord.error }}</p>
              <button v-if="polling.has(vlogRecord.id)" type="button" class="studio-secondary" @click="pause(vlogRecord)"><Pause :size="14" aria-hidden="true" />暂停查询</button>
              <button v-else-if="vlogRecord.taskId && ['processing', 'uncertain'].includes(vlogRecord.state)" type="button" class="studio-secondary" @click="resume(vlogRecord)"><RotateCcw :size="14" aria-hidden="true" />继续查询</button>
            </div>
            <div v-else class="vlog-output-status">
              <Video :size="26" :stroke-width="1.5" aria-hidden="true" />
              <p>成片会显示在这里，可下载视频和封面。</p>
            </div>
            <VlogPublication :key="vlogRecord?.id ?? 'draft'" :draft-id="vlogRecord?.id ?? 'draft'" :brief="vlogRecord?.vlog ?? vlogBrief" :ai-publication="vlogAiPublication" />
          </section>
        </div>
      </section>

      <FashionStudio v-show="activePanel === 'fashion'" ref="fashionStudio" :studio="studio" />

      <div v-if="activePanel === 'image' || activePanel === 'video'" :key="activePanel" :id="`${activePanel}-panel`" class="studio-workspace" role="tabpanel" :aria-labelledby="`${activePanel}-tab`">
        <section
          class="studio-controls"
        >
          <form @submit.prevent="generate()">
            <div class="studio-panel-heading">
              <h2>创作设置</h2>
              <span>{{ mode === "image" ? "IMAGE" : "VIDEO" }}</span>
            </div>
            <label class="studio-field"
              ><span
                >模型
                <span v-if="connected" class="studio-field-hint"
                  >{{ models.length }} 个可用</span
                ></span
              >
              <select
                v-model="form.model"
                :disabled="!models.length || !!submitting"
                aria-label="模型"
              >
                <option v-if="!models.length" value="">
                  {{
                    connected
                      ? "当前 Key 没有可用模型"
                      : "连接 API Key 后选择模型"
                  }}
                </option>
                <option v-for="item in models" :key="item.id" :value="item.id">
                  {{ item.label }}
                </option>
              </select>
              <span
                v-if="connected && models.length === 0"
                class="studio-model-diagnostic"
              >
                <template v-if="modelCatalogTotal === 0">
                  网关返回的模型列表为空，请检查此 Key 的模型分组。
                </template>
                <template v-else-if="unsupportedIds.length">
                  已收到 {{ modelCatalogTotal }} 个模型，但名称暂未识别：
                  <code v-for="id in unsupportedIds.slice(0, 6)" :key="id">{{
                    id
                  }}</code>
                  <span v-if="unsupportedIds.length > 6"
                    >等 {{ unsupportedIds.length }} 个</span
                  >
                </template>
                <template v-else>
                  模型列表中没有识别到可用的{{
                    mode === "image" ? "图片" : "视频"
                  }}模型。
                </template>
              </span>
            </label>
            <label class="studio-field studio-prompt"
              ><span
                >提示词
                <span class="studio-field-hint">把想象写下来</span></span
              >
              <textarea
                v-model="form.prompt"
                :placeholder="
                  mode === 'image'
                    ? '描述你想要的画面，试试加入主体、风格和光线…'
                    : '描述画面、动作和镜头，让你的灵感动起来…'
                "
                maxlength="12000"
                :disabled="!!submitting"
                @keydown.ctrl.enter.prevent="generate()"
                @keydown.meta.enter.prevent="generate()"
              />
              <span class="studio-prompt-count"
                >{{ form.prompt.length }} / 12000</span
              >
            </label>

            <template v-if="!connected || models.length">
              <template v-if="mode === 'image'">
                <label v-if="isGemini" class="studio-field"
                  ><span>画面比例</span
                  ><select v-model="form.ratio" aria-label="画面比例" :disabled="!!submitting">
                    <option v-for="ratio in ratioOptions" :key="ratio" :value="ratio">{{ ratio }}</option>
                  </select></label
                >
                <label v-if="isGemini" class="studio-field"><span>结果交付</span><select v-model="form.geminiOutput" aria-label="结果交付" :disabled="!!submitting"><option value="image">图片 Base64</option><option value="url">图片 URL（AIGOKEY 扩展）</option></select></label>
                <label v-else-if="isGpt" class="studio-field"
                  ><span>尺寸</span
                  ><select
                    v-model="form.size"
                    aria-label="尺寸"
                    :disabled="!!submitting"
                  >
                    <option value="1024x1024">1:1 · 1024 × 1024</option>
                    <option value="1536x1024">3:2 · 1536 × 1024</option>
                    <option value="1024x1536">2:3 · 1024 × 1536</option>
                  </select></label
                >
                <label v-else-if="isGrokImage" class="studio-field"
                  ><span>返回格式</span
                  ><select v-model="form.outputFormat" aria-label="返回格式" :disabled="!!submitting">
                    <option value="png">PNG</option>
                  </select></label
                >
                <div v-if="isGemini" class="studio-field-row">
                  <label class="studio-field"
                    ><span>图片规格</span
                    ><select
                      v-model="form.quality"
                      aria-label="图片规格"
                      :disabled="!!submitting"
                    >
                      <option value="auto">1K</option>
                      <option value="high">2K</option>
                    </select></label
                  >
                  <label class="studio-field"
                    ><span>数量</span
                    ><select
                      v-model="form.count"
                      aria-label="数量"
                      :disabled="!!submitting"
                    >
                      <option :value="1">1 张</option>
                    </select></label
                  >
                </div>
                <div v-else-if="isGpt" class="studio-field-row">
                  <label class="studio-field"><span>质量</span><select v-model="form.quality" aria-label="质量" :disabled="!!submitting"><option value="auto">自动</option><option value="low">低</option><option value="medium">中</option><option value="high">高</option></select></label>
                  <label class="studio-field"><span>格式</span><select v-model="form.outputFormat" aria-label="输出格式" :disabled="!!submitting"><option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option><option value="gif">GIF</option><option value="svg">SVG</option><option value="pdf">PDF</option></select></label>
                </div>
                <div v-if="isGpt && form.outputFormat === 'gif'" class="studio-field-row">
                  <label class="studio-field"><span>帧数</span><select v-model="form.frameCount" aria-label="GIF 帧数" :disabled="!!submitting"><option v-for="frameIndex in 15" :key="frameIndex + 1" :value="frameIndex + 1">{{ frameIndex + 1 }} 帧</option></select></label>
                  <label class="studio-field"><span>帧时长</span><select v-model="form.frameDurationMs" aria-label="GIF 帧时长" :disabled="!!submitting"><option :value="100">100 毫秒</option><option :value="180">180 毫秒</option><option :value="250">250 毫秒</option><option :value="500">500 毫秒</option></select></label>
                </div>
                <label v-if="isGpt" class="studio-field"><span>数量</span><select v-model="form.count" aria-label="数量" :disabled="!!submitting || form.stream"><option :value="1">1 张</option><option :value="2">2 张</option><option :value="3">3 张</option><option :value="4">4 张</option></select></label>
              </template>
              <template v-else>
                <div class="studio-field-row">
                  <label v-if="resolutionOptions.length" class="studio-field"
                    ><span>分辨率</span
                    ><select
                      v-model="form.resolution"
                      aria-label="分辨率"
                      :disabled="!!submitting"
                    >
                      <option v-for="resolution in resolutionOptions" :key="resolution" :value="resolution">{{ resolution }}</option>
                    </select></label
                  >
                  <label class="studio-field"
                    ><span>时长</span
                    ><select
                      v-model="form.duration"
                      aria-label="时长"
                      :disabled="!!submitting"
                    >
                      <option v-for="duration in durationOptions" :key="duration" :value="duration">{{ duration }} 秒</option>
                    </select></label
                  >
                </div>
                <label class="studio-field"
                  ><span>画面比例</span
                  ><select
                    v-model="form.ratio"
                    aria-label="画面比例"
                    :disabled="!!submitting"
                  >
                    <option v-for="ratio in ratioOptions" :key="ratio" :value="ratio">{{ ratio }}</option>
                  </select></label
                >
              </template>

              <label v-if="mode === 'video' && isMuse" class="studio-field"><span>镜头运动</span><select v-model="form.cameraMotion" aria-label="镜头运动" :disabled="!!submitting"><option value="zoom_in">缓慢推进</option><option value="pan_left">向左摇镜</option><option value="orbit">环绕</option><option value="tracking_shot">跟拍</option><option value="static">固定镜头</option></select></label>

              <div v-if="supportsReference" class="studio-field">
                <span
                  >{{ mode === "image" ? "参考图" : "首帧图" }}
                  <span class="studio-optional"
                    >可选 ·
                    {{ mode === "image" ? "图生图 / 编辑" : "图生视频" }}</span
                  ></span
                >
                <label
                  v-if="!form.reference"
                  class="studio-upload"
                  @dragover.prevent
                  @drop.prevent="dropFile"
                  ><Upload :size="17" /><span
                    >点击上传或拖入图片<small
                      >JPG、PNG、WebP · 最大 20 MB{{ mode === 'video' && model?.protocol === 'seedance' ? ' · 服务端素材上传' : '' }}</small
                    ></span
                  ><input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    :disabled="!!submitting"
                    aria-label="上传参考图"
                    @change="pickFile"
                /></label>
                <div v-else class="studio-reference">
                  <img :src="form.referenceUrl" alt="参考图预览" /><span
                    >{{ form.reference.name
                    }}<small
                      >{{
                        (form.reference.size / 1024 / 1024).toFixed(1)
                      }}
                      MB</small
                    ></span
                  ><button
                    type="button"
                    aria-label="移除参考图"
                    :disabled="!!submitting"
                    @click="removeReference"
                  >
                    <X :size="15" />
                  </button>
                </div>
              </div>
              <p v-else-if="mode === 'video' && connected" class="studio-microcopy">
                当前模型使用文生视频接口；需要参考图时，请切换到支持图生视频的模型。
              </p>
              <label v-if="mode === 'video' && model?.protocol === 'seedance' && model.id.toLowerCase().includes('coke')" class="studio-field">
                <span>参考音频 <span class="studio-optional">可选 · 上传至 AIGOKEY</span></span>
                <span class="studio-upload studio-audio-upload"><Upload :size="16" /><span>{{ form.audioReference?.name || '选择参考音频' }}<small>音频文件 · 最大 50 MB</small></span><input type="file" accept="audio/*" :disabled="!!submitting" aria-label="上传参考音频" @change="pickAudioFile" /></span>
              </label>
              <label v-if="mode === 'video' && isMuse" class="studio-field">
                <span>续写源视频 <span class="studio-optional">可选 · Muse 长视频型号</span></span>
                <input v-model="form.sourceVideoUrl" type="url" placeholder="https://example.com/source-video.mp4" :disabled="!!submitting" />
              </label>
              <label
                v-if="mode === 'image' && (!connected || isGpt)"
                class="studio-checkbox"
                ><input
                  v-model="form.stream"
                  type="checkbox"
                  :disabled="!!submitting"
                /><span
                  >流式预览 <small>先出预览，再出成品 · 单张</small></span
                ></label
              >
              <p v-if="mode === 'video'" class="studio-microcopy">
                提交后可离开页面，重新连接同一 Key 后继续查询。
              </p>
            </template>

            <div class="studio-cost">
              <span>预计消耗</span
              ><span
                >以实际计费为准 <span class="studio-cost-dash">—</span></span
              >
            </div>
            <div v-if="error" class="studio-error" role="alert">
              <CircleAlert :size="15" /><span>{{ error }}</span>
            </div>
            <button
              class="studio-generate"
              type="submit"
              :disabled="!!submitting || (connected && !models.length)"
            >
              <LoaderCircle
                v-if="submitting"
                class="studio-spin"
                :size="17"
              /><Sparkles v-else :size="17" />
              {{
                submitting
                  ? "正在提交创作…"
                  : !connected
                    ? "连接 Key，开始创作"
                    : mode === "image"
                      ? "生成图片"
                      : "生成视频"
              }}
              <ArrowRight v-if="!submitting" :size="17" />
            </button>
            <p v-if="connected && !models.length" class="studio-form-note">
              当前 Key 所在分组没有可用的{{
                mode === "image" ? "图片" : "视频"
              }}模型。<a
                :href="`${CONSOLE_ORIGIN}/keys`"
                target="_blank"
                rel="noopener noreferrer"
                >前往控制台 <ArrowUpRight :size="12" /></a
              >创建对应分组的 Key。
            </p>
            <p v-else class="studio-form-note">
              {{
                connected
                  ? "费用由 Key 所属分组决定，最终以账单为准。"
                  : "使用你的 AIGOKEY API Key 即可开始。"
              }}
            </p>
          </form>
        </section>

        <section
          class="studio-canvas"
          aria-label="作品预览"
          :aria-busy="
            selected?.state === 'submitting' ||
            (selected && polling.has(selected.id))
          "
        >
          <div class="studio-canvas-heading">
            <span>{{ selected ? "作品预览" : "灵感画布" }}</span
            ><span
              ><span class="studio-tiny-dot" />
              {{
                mode === "image" ? "IMAGE GENERATION" : "VIDEO GENERATION"
              }}</span
            >
          </div>
          <div v-if="!selected" class="studio-empty">
            <div class="studio-empty-icon" aria-hidden="true">
              <span /><Sparkles :size="26" :stroke-width="1.3" />
            </div>
            <h2>让灵感，变成{{ mode === "image" ? "画面" : "动态" }}</h2>
            <p>写一句提示词，或从下面的灵感开始。</p>
            <div class="studio-examples">
              <button
                v-for="example in examples"
                :key="example.label"
                :disabled="!!submitting"
                @click="setExample(example)"
              >
                {{ example.label }}<ArrowUpRight :size="12" />
              </button>
            </div>
          </div>
          <template v-else>
            <div
              v-if="selected.media.length"
              class="studio-results"
              :class="{ multiple: selected.media.length > 1 }"
            >
              <div
                v-for="(item, index) in selected.media"
                :key="index"
                class="studio-result"
              >
                <object
                  v-if="selected.kind === 'image' && isPdf(item)"
                  :data="mediaSource(item)"
                  type="application/pdf"
                  class="studio-pdf-preview"
                  aria-label="PDF 图片生成结果"
                />
                <img
                  v-else-if="selected.kind === 'image'"
                  :src="mediaSource(item)"
                  :alt="selected.prompt"
                  referrerpolicy="no-referrer"
                />
                <video
                  v-else
                  :key="mediaSource(item)"
                  :src="mediaSource(item)"
                  controls
                  playsinline
                  preload="metadata"
                />
                <div class="studio-result-actions">
                  <a
                    :href="mediaSource(item)"
                    target="_blank"
                    rel="noopener noreferrer"
                    >打开原文件 <ArrowUpRight :size="13" /></a
                  ><button @click="download(selected, index)">
                    <Download :size="14" /> 下载{{
                      selected.kind === "image" ? "图片" : "视频"
                    }}
                  </button>
                </div>
                <div
                  v-if="selected.kind === 'video' && !item.blob"
                  class="studio-video-playback-status"
                >
                  <span
                    :class="{
                      error: playbackErrors.has(mediaKey(selected, index)),
                    }"
                  >
                    {{
                      hydrating.has(mediaKey(selected, index))
                        ? "正在加载可播放视频…"
                        : playbackErrors.get(mediaKey(selected, index)) ||
                          "正在准备本地播放文件。"
                    }}
                  </span>
                  <button
                    v-if="!hydrating.has(mediaKey(selected, index))"
                    type="button"
                    @click="ensureVideoPlayable(selected, index)"
                  >
                    <RotateCcw :size="12" />重试播放
                  </button>
                </div>
                <p v-else-if="!item.blob" class="studio-cache-note">
                  图片暂未缓存到本机，远程地址可能过期，请及时下载。
                </p>
              </div>
            </div>
            <div v-else class="studio-empty studio-task-state">
              <img
                v-if="preview && submitting === mode"
                :src="preview"
                class="studio-stream-preview"
                alt="正在生成的预览，非最终成品"
              />
              <div v-else class="studio-empty-icon" aria-hidden="true">
                <LoaderCircle
                  v-if="
                    selected.state === 'submitting' || polling.has(selected.id)
                  "
                  class="studio-spin"
                  :size="25"
                /><CircleAlert v-else :size="25" />
              </div>
              <h2>{{ stateLabel(selected) }}</h2>
              <p v-if="selected.error" class="studio-task-error">
                {{ selected.error }}
              </p>
              <p v-else>
                {{
                  preview
                    ? "预览已就绪，正在细化最终画面…"
                    : "好作品值得等待，你的灵感正在成形。"
                }}
              </p>
              <code v-if="selected.taskId" class="studio-task-id">{{
                selected.taskId
              }}</code>
              <button
                v-if="selected.taskId && selected.state !== 'failed'"
                class="studio-secondary"
                @click="
                  polling.has(selected.id) ? pause(selected) : resume(selected)
                "
              >
                <Pause v-if="polling.has(selected.id)" :size="14" /><RotateCcw
                  v-else
                  :size="14"
                />{{ polling.has(selected.id) ? "暂停查询" : "继续查询" }}
              </button>
              <a
                v-if="selected.state === 'uncertain'"
                :href="`${CONSOLE_ORIGIN}/usage`"
                target="_blank"
                rel="noopener noreferrer"
                class="studio-secondary"
                >前往控制台确认 <ArrowUpRight :size="14"
              /></a>
            </div>
            <div class="studio-work-caption">
              <div>
                <span
                  >{{ selected.model }} ·
                  {{ formatDate(selected.createdAt) }}</span
                >
                <p>{{ selected.prompt }}</p>
              </div>
              <button
                title="复用提示词和参数"
                aria-label="复用提示词和参数"
                :disabled="!!submitting"
                @click="reuse(selected)"
              >
                <RotateCcw :size="16" />
              </button>
            </div>
          </template>
          <div v-if="!selected" class="studio-canvas-footer">
            <span /> 你的下一件作品，从一个想法开始 <span />
          </div>
        </section>
      </div>

      <section v-if="activePanel === 'image'" class="studio-discover" aria-labelledby="studio-discover-title">
        <div class="studio-discover-heading">
          <div>
            <span class="studio-discover-eyebrow">MADE TO SPARK AN IDEA</span>
            <h2 id="studio-discover-title">灵感，从这里开始</h2>
          </div>
          <span class="studio-discover-count">{{ visibleInspirationItems.length }} 个精选画面</span>
        </div>
        <div class="studio-discover-filters" role="group" aria-label="筛选灵感素材">
          <button
            v-for="category in inspirationCategories"
            :key="category"
            type="button"
            :class="{ active: selectedInspirationCategory === category }"
            @click="selectedInspirationCategory = category"
          >{{ category }}</button>
        </div>
        <div class="studio-inspiration-grid">
          <button
            v-for="item in visibleInspirationItems"
            :key="item.title"
            type="button"
            class="studio-inspiration-card"
            :aria-label="`使用灵感：${item.title}`"
            @click="applyInspiration(item)"
          >
            <img :src="item.image" :alt="item.description" loading="lazy" />
            <span class="studio-inspiration-scrim" />
            <span class="studio-inspiration-category">{{ item.category }}</span>
            <span class="studio-inspiration-copy">
              <strong>{{ item.title }}</strong>
              <small>{{ item.description }}</small>
            </span>
            <span class="studio-inspiration-action"><Sparkles :size="14" /> 套用灵感 <ArrowUpRight :size="13" /></span>
          </button>
        </div>
      </section>

      <section v-if="activePanel === 'history'" id="studio-history" class="studio-history" aria-labelledby="studio-history-title" :aria-busy="historyLoading">
        <div class="studio-history-heading">
          <div class="studio-history-title">
            <Clock3 :size="16" />
            <h2 id="studio-history-title" ref="historyHeading" tabindex="-1">创作历史</h2>
            <span v-if="historyLoaded" class="studio-history-count">{{ history.length }}</span>
            <p>仅保存在此浏览器</p>
          </div>
          <button
            class="studio-clear"
            :disabled="!historyLoaded || historyLoading || !history.length || !!submitting || !!polling.size"
            @click="clearDialog?.showModal()"
          >
            <Trash2 :size="13" /> 清空
          </button>
        </div>
        <div
          v-if="historyLoaded && history.length"
          class="studio-history-filters"
          aria-label="历史筛选"
        >
          <button
            v-for="filter in ['all', 'image', 'video'] as const"
            :key="filter"
            :class="{ active: historyFilter === filter }"
            @click="historyFilter = filter"
          >
            {{
              filter === "all" ? "全部" : filter === "image" ? "图片" : "视频"
            }}
          </button>
        </div>
        <div v-if="historyLoading" class="studio-history-empty" role="status">
          <LoaderCircle class="studio-spin" :size="24" aria-hidden="true" />
          <p>正在加载创作历史…</p>
        </div>
        <div v-else-if="historyError" class="studio-history-empty" role="alert">
          <CircleAlert :size="24" aria-hidden="true" />
          <p>{{ historyError }}</p>
          <button type="button" class="studio-secondary" @click="loadHistory">重新加载</button>
        </div>
        <div v-else-if="!filteredHistory.length" class="studio-history-empty">
          <span class="studio-history-empty-icon"
            ><Image :size="18" :stroke-width="1.4"
          /></span>
          <p>
            {{
              history.length
                ? "此分类还没有作品"
                : "还没有作品，第一份灵感正在路上。"
            }}<span>生成的图片与视频会出现在这里</span>
          </p>
        </div>
        <div v-else class="studio-history-grid">
          <article
            v-for="item in filteredHistory"
            :key="item.id"
            class="studio-history-card"
            :class="{ selected: selected?.id === item.id }"
          >
            <button
              class="studio-history-preview"
              :aria-label="`查看作品：${item.prompt}`"
              @click="openVlogRecord(item)"
            >
              <span
                v-if="item.kind === 'image' && item.media[0] && isPdf(item.media[0])"
                class="studio-history-file"
                aria-label="PDF 文件"
              >PDF</span>
              <img
                v-else-if="item.kind === 'image' && item.media[0]"
                :src="mediaSource(item.media[0])"
                alt=""
                loading="lazy"
                referrerpolicy="no-referrer"
              /><Video
                v-else-if="item.kind === 'video'"
                :size="28"
                :stroke-width="1.3"
              /><Image v-else :size="28" :stroke-width="1.3" /><span
                class="studio-history-badge"
                :class="item.state"
                >{{ stateLabel(item) }}</span
              >
            </button>
            <div class="studio-history-card-body">
              <p>{{ item.fashion ? `${item.fashion.productName || '未命名商品'} · ${item.fashion.target}` : item.prompt }}</p>
              <div>
                <span>{{ formatDate(item.createdAt) }}</span
                ><button
                  title="复用提示词"
                  aria-label="复用提示词"
                  :disabled="!!submitting"
                  @click="openVlogRecord(item, true)"
                >
                  <RotateCcw :size="14" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>
      <footer class="studio-footer">
        <span>AIGOKEY <span>STUDIO</span></span
        ><span>给想象，一个看得见的形状。</span>
      </footer>
    </main>

    <dialog
      ref="supportDialog"
      class="studio-dialog studio-support-dialog"
      aria-labelledby="studio-support-title"
      @click.self="supportDialog?.close()"
    >
      <div class="studio-dialog-top">
        <h2 id="studio-support-title">联系客服</h2>
        <button type="button" aria-label="关闭客服弹窗" autofocus @click="supportDialog?.close()">
          <X :size="19" aria-hidden="true" />
        </button>
      </div>
      <img src="/assets/customer-service-qr.png" alt="AIGOKEY 微信客服二维码" width="396" height="396" loading="lazy" />
      <p>用微信扫一扫，添加 AIGOKEY 客服。</p>
    </dialog>

    <dialog
      ref="keyDialog"
      class="studio-dialog"
      aria-labelledby="studio-key-dialog-title"
      @cancel="connecting && $event.preventDefault()"
      @click="!connecting && $event.target === keyDialog && closeKeyDialog()"
    >
      <form :aria-busy="connecting" @submit.prevent="connectKeys">
        <div class="studio-dialog-top">
          <span class="studio-dialog-icon"><KeyRound :size="20" /></span>
          <button
            type="button"
            aria-label="关闭连接窗口"
            :disabled="connecting"
            @click="closeKeyDialog"
          >
            <X :size="19" />
          </button>
        </div>
        <h2 id="studio-key-dialog-title">连接你的创作空间</h2>
        <p class="studio-dialog-intro">图片与视频分别使用各自分组的 Key，可填写一项或两项。</p>
        <div class="studio-key-service">
          <span>服务地址 <code>{{ API_BASE }}</code></span>
          <a
            :href="`${CONSOLE_ORIGIN}/keys`"
            target="_blank"
            rel="noopener noreferrer"
          >获取 Key <ArrowUpRight :size="12" /></a>
        </div>
        <div class="studio-key-list">
          <div
            v-for="(label, kind) in { image: '图片', video: '视频' }"
            :key="kind"
            class="studio-key-setting"
          >
            <div class="studio-field">
              <span>
                <label :for="`${kind}-api-key`">{{ label }} API Key</label>
                <span v-if="sessions[kind].key" class="studio-key-success" role="status">
                  <Check :size="14" aria-hidden="true" /> 已连接
                </span>
              </span>
              <span class="studio-key-input">
                <input
                  :id="`${kind}-api-key`"
                  v-model="keyDrafts[kind].input"
                  :type="keyDrafts[kind].show ? 'text' : 'password'"
                  :placeholder="`输入${label}分组的 Key（sk-…）`"
                  autocomplete="off"
                  spellcheck="false"
                  autocapitalize="off"
                  :aria-invalid="!!keyDrafts[kind].error"
                  :aria-describedby="keyDrafts[kind].error ? `${kind}-key-error` : undefined"
                  :disabled="connecting"
                  @input="keyDrafts[kind].error = ''"
                />
                <button
                  type="button"
                  :aria-label="`${keyDrafts[kind].show ? '隐藏' : '显示'}${label}密钥`"
                  :disabled="connecting"
                  @click="keyDrafts[kind].show = !keyDrafts[kind].show"
                >
                  <EyeOff v-if="keyDrafts[kind].show" :size="16" />
                  <Eye v-else :size="16" />
                </button>
              </span>
            </div>
            <div class="studio-key-options">
              <label class="studio-checkbox">
                <input v-model="keyDrafts[kind].remember" type="checkbox" :disabled="connecting" />
                <span>记住{{ label }} Key</span>
              </label>
              <button
                v-if="sessions[kind].key"
                type="button"
                class="studio-disconnect"
                :disabled="connecting"
                @click="disconnect(kind)"
              >断开{{ label }} Key</button>
            </div>
            <div
              v-if="keyDrafts[kind].error"
              :id="`${kind}-key-error`"
              class="studio-error"
              role="alert"
            >
              <CircleAlert :size="15" /><span>{{ keyDrafts[kind].error }}</span>
            </div>
          </div>
        </div>
        <section class="studio-llm-key" aria-labelledby="studio-llm-key-title">
          <div class="studio-field">
            <span><label id="studio-llm-key-title" for="studio-llm-api-key">大语言模型 API Key</label><span v-if="vlogLlmKey" class="studio-key-success" role="status"><Check :size="14" aria-hidden="true" />已连接</span></span>
            <span class="studio-key-input"><input id="studio-llm-api-key" v-model="vlogLlmKeyInput" :type="vlogLlmShowKey ? 'text' : 'password'" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="粘贴大语言模型 API Key" :disabled="vlogLlmKeyBusy" :aria-invalid="!!vlogLlmKeyError" @input="vlogLlmKeyError = ''" @keydown.enter.prevent="connectVlogLlmKey(vlogLlmKeyInput)" /><button type="button" :aria-label="vlogLlmShowKey ? '隐藏大语言模型密钥' : '显示大语言模型密钥'" :disabled="vlogLlmKeyBusy" @click="vlogLlmShowKey = !vlogLlmShowKey"><EyeOff v-if="vlogLlmShowKey" :size="16" /><Eye v-else :size="16" /></button></span>
            <p class="vlog-ai-key-help">用于服装照片识别与视频策划。视频生成仍使用视频 API Key。Key 由浏览器直接发送到 大语言模型。</p>
          </div>
          <div class="studio-key-options"><label class="studio-checkbox"><input v-model="vlogLlmRemember" type="checkbox" :disabled="vlogLlmKeyBusy" /><span>记住 大语言模型 Key</span></label><button v-if="vlogLlmKey" type="button" class="studio-disconnect" :disabled="vlogLlmKeyBusy" @click="disconnectVlogLlmKey">断开 大语言模型 Key</button></div>
          <label v-if="vlogLlmModels.length > 1" class="studio-field vlog-llm-model"><span>AI 模型</span><select v-model="vlogLlmModelId" :disabled="vlogLlmKeyBusy"><option v-for="item in vlogLlmModels" :key="item.id" :value="item.id">{{ item.label }}</option></select></label>
          <button v-if="!vlogLlmKey || vlogLlmKeyInput" type="button" class="studio-secondary vlog-llm-connect" :disabled="vlogLlmKeyBusy || !vlogLlmKeyInput.trim()" @click="connectVlogLlmKey(vlogLlmKeyInput)"><LoaderCircle v-if="vlogLlmKeyBusy" class="studio-spin" :size="15" aria-hidden="true" />{{ vlogLlmKeyBusy ? '正在验证 大语言模型 Key…' : '连接 大语言模型 Key' }}</button>
          <p v-if="vlogLlmKeyError" class="studio-error" role="alert"><CircleAlert :size="14" aria-hidden="true" />{{ vlogLlmKeyError }}</p>
        </section>
        <p class="studio-key-privacy">
          图片、视频与 大语言模型 Key 分别管理。勾选“记住”后，Key 会保存在此浏览器。
        </p>
        <button type="submit" class="studio-generate" :disabled="connecting || !hasKeyInput">
          <LoaderCircle v-if="connecting" :size="17" class="studio-spin" />
          {{ connecting ? "正在验证 Key…" : "连接已填写的 Key" }}
          <ArrowRight v-if="!connecting" :size="17" />
        </button>
        <button
          type="button"
          class="studio-secondary studio-key-done"
          :disabled="connecting"
          @click="closeKeyDialog"
        >
          完成
        </button>
      </form>
    </dialog>
    <dialog ref="clearDialog" class="studio-dialog studio-confirm">
      <h2>清空创作历史？</h2>
      <p>将移除此浏览器中的全部作品记录和缓存。已下载的文件仍会保留。</p>
      <div>
        <button class="studio-secondary" @click="clearDialog?.close()">
          保留历史</button
        ><button class="studio-danger" @click="clearWorks">确认清空</button>
      </div>
    </dialog>
  </div>
</template>

<style src="../styles/studio.css"></style>`r`n