import type { FashionAnalysis, FashionPlan } from "./studio-fashion";
import type { VlogBrief, VlogPlatform, VlogShopContext } from "./studio-vlog";
import type { VlogTemplate } from "@/data/studio-vlog-templates";
import { ApiError, studioApiRequest } from "./studio-api";

export interface VlogAiModel { id: string; label: string }
export interface VlogDirectorPlan {
  modelId: string;
  platform: VlogPlatform;
  analysis: FashionAnalysis;
  plan: FashionPlan;
  videoReferenceIndexes: number[];
}

function errorMessage(body: unknown, fallback: string) {
  if (body && typeof body === "object") {
    const message = (body as { error?: { message?: unknown } }).error?.message;
    if (typeof message === "string") return message;
  }
  return fallback;
}

async function readJson(response: Response) {
  if (!response.headers.get("content-type")?.includes("json"))
    throw new Error("AI 服务未返回 JSON，请检查 API Key 与服务状态。");
  return response.json();
}

export async function verifyVlogAiKey(key: string, signal?: AbortSignal): Promise<VlogAiModel[]> {
  const response = await studioApiRequest("/v1/models", key, { signal });
  const body = await readJson(response);
  if (!response.ok) throw new Error(errorMessage(body, "大语言模型 Key 验证失败，请检查密钥后重试。"));
  const models = Array.isArray(body.data) ? body.data.flatMap((item: unknown) => {
    const record = item && typeof item === "object" ? item as Record<string, unknown> : {};
    const id = typeof record.id === "string" ? record.id.trim().slice(0, 150) : "";
    return id ? [{ id, label: typeof record.name === "string" ? record.name.slice(0, 150) : id }] : [];
  }) : [];
  if (!models.length) throw new Error("此 Key 暂无可用大语言模型，请检查密钥权限。");
  return [...new Map((models as VlogAiModel[]).map(model => [model.id, model] as const)).values()];
}

function parseResult(body: unknown, photoCount: number, modelId: string, templateIds: string[], platform: VlogPlatform): VlogDirectorPlan {
  if (!body || typeof body !== "object") throw new Error("AI 返回的方案无法读取。");
  const envelope = body as Record<string, unknown>;
  const choices = Array.isArray(envelope.choices) ? envelope.choices : [];
  const choice = choices[0] && typeof choices[0] === "object" ? choices[0] as Record<string, unknown> : {};
  const message = choice.message && typeof choice.message === "object" ? choice.message as Record<string, unknown> : {};
  if (typeof message.content !== "string") throw new Error("AI 没有返回可读取的服装方案。");
  let raw: Record<string, unknown>;
  try {
    const result: unknown = JSON.parse(message.content.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/g, ""));
    if (!result || typeof result !== "object") throw new Error();
    raw = result as Record<string, unknown>;
  } catch { throw new Error("AI 没有返回可读取的镜头方案，请重试。"); }
  const analysisRaw = raw.analysis && typeof raw.analysis === "object" ? raw.analysis as Record<string, unknown> : {};
  const rawPlans = Array.isArray(raw.plans) ? raw.plans : [];
  const planRaw = rawPlans[0] && typeof rawPlans[0] === "object" ? rawPlans[0] as Record<string, unknown> : {};
  if (!Array.isArray(planRaw.shots) || typeof analysisRaw.summary !== "string")
    throw new Error("AI 返回的服装识别或视频方案不完整。");

  const indexes = (value: unknown) => Array.isArray(value)
    ? [...new Set(value.filter((index: unknown) => Number.isInteger(index) && Number(index) >= 1 && Number(index) <= photoCount))] as number[]
    : [];
  const analysis: FashionAnalysis = {
    summary: analysisRaw.summary.slice(0, 500),
    attributes: (Array.isArray(analysisRaw.attributes) ? analysisRaw.attributes : []).flatMap((value: unknown) => {
      const item = value && typeof value === "object" ? value as Record<string, unknown> : {};
      if (typeof item.name !== "string" || typeof item.value !== "string") return [];
      const photoIndexes = indexes(item.photoIndexes).slice(0, 6);
      return [{ name: item.name.slice(0, 40), value: item.value.slice(0, 180),
        source: item.source === "visible" && photoIndexes.length ? "visible" as const : "uncertain" as const, photoIndexes }];
    }).slice(0, 12),
    photoRoles: (Array.isArray(analysisRaw.photoRoles) ? analysisRaw.photoRoles : []).flatMap((value: unknown) => {
      const item = value && typeof value === "object" ? value as Record<string, unknown> : {};
      return Number.isInteger(item.photoIndex) && Number(item.photoIndex) >= 1 && Number(item.photoIndex) <= photoCount &&
        ["平铺主图", "挂拍图", "正面", "背面", "细节", "补充"].includes(String(item.role))
        ? [{ photoIndex: Number(item.photoIndex), role: String(item.role) }] : [];
    }),
    issues: Array.isArray(analysisRaw.issues) ? analysisRaw.issues.filter((item: unknown) => typeof item === "string").slice(0, 5) as string[] : [],
  };
  const shots = planRaw.shots.flatMap((value: unknown, index: number) => {
    const item = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const referenceIndexes = indexes(item.referenceIndexes);
    if (!referenceIndexes.length || typeof item.title !== "string" || typeof item.prompt !== "string" ||
        !["开场参考", "动作参考", "细节参考", "封面"].includes(String(item.videoAsset))) return [];
    return [{
      id: "vlog-shot-" + (index + 1),
      title: item.title.slice(0, 80),
      target: item.target === "场景图" ? "场景图" as const : "模特展示" as const,
      description: typeof item.description === "string" ? item.description.slice(0, 400) : "",
      prompt: item.prompt.slice(0, 2500),
      ratio: ["9:16", "16:9", "1:1"].includes(String(item.ratio)) ? item.ratio as "9:16" | "16:9" | "1:1" : "9:16" as const,
      referenceIndexes,
      videoAsset: item.videoAsset as "开场参考" | "动作参考" | "细节参考" | "封面",
    }];
  }).slice(0, 6);
  const video = planRaw.video && typeof planRaw.video === "object" ? planRaw.video as Record<string, unknown> : {};
  const beats = (Array.isArray(video.shots) ? video.shots : []).flatMap((value: unknown) => {
    const item = value && typeof value === "object" ? value as Record<string, unknown> : {};
    return typeof item.title === "string" && typeof item.direction === "string"
      ? [{ title: item.title.slice(0, 80), direction: item.direction.slice(0, 320) }] : [];
  }).slice(0, 4);
  const publication = video.publication && typeof video.publication === "object" ? video.publication as Record<string, unknown> : {};
  if (!shots.some(shot => shot.videoAsset === "开场参考") || !shots.some(shot => shot.videoAsset === "动作参考") ||
      !shots.some(shot => shot.videoAsset === "封面") || beats.length < 2 ||
      typeof publication.title !== "string" || typeof publication.caption !== "string" || typeof publication.cover !== "string")
    throw new Error("AI 方案缺少视频参考图、镜头或发布文案，请重新策划。");
  const direction = planRaw.direction && typeof planRaw.direction === "object" ? planRaw.direction as Record<string, unknown> : {};
  const list = (value: unknown) => Array.isArray(value)
    ? value.filter((item: unknown) => typeof item === "string").slice(0, 5) as string[] : [];
  const templateId = typeof planRaw.templateId === "string" && templateIds.includes(planRaw.templateId) ? planRaw.templateId : undefined;
  const duration = Number.isInteger(video.duration) ? Math.min(15, Math.max(3, Number(video.duration))) : 6;
  const ratio = ["9:16", "16:9", "1:1"].includes(String(video.ratio)) ? video.ratio as "9:16" | "16:9" | "1:1" : "9:16";
  return {
    modelId, platform, analysis,
    videoReferenceIndexes: [...new Set(shots.filter(shot => shot.videoAsset !== "封面").flatMap(shot => shot.referenceIndexes))],
    plan: {
      id: "vlog-plan-" + Date.now(),
      title: typeof planRaw.title === "string" ? planRaw.title.slice(0, 90) : "AI 服装视频方案",
      reason: typeof planRaw.reason === "string" ? planRaw.reason.slice(0, 500) : "根据服装照片和店铺偏好制定。",
      templateId, shots,
      direction: {
        sellingPoints: list(direction.sellingPoints),
        model: typeof direction.model === "string" ? direction.model.slice(0, 360) : "",
        styling: typeof direction.styling === "string" ? direction.styling.slice(0, 360) : "",
        photography: typeof direction.photography === "string" ? direction.photography.slice(0, 360) : "",
        missing: list(direction.missing),
      },
      video: {
        duration, ratio, shots: beats,
        publication: { title: publication.title.slice(0, 120), caption: publication.caption.slice(0, 1200), cover: publication.cover.slice(0, 40) },
      },
    },
  };
}

export async function requestVlogDirector(input: {
  brief: VlogBrief;
  shop: VlogShopContext;
  photos: { dataUrl: string; role: string }[];
  hasModel: boolean;
  duration: number;
  ratio: string;
  platform: VlogPlatform;
  templates: Pick<VlogTemplate, "id" | "title" | "description" | "duration" | "ratio" | "styles">[];
}, key: string, modelId: string, signal: AbortSignal): Promise<VlogDirectorPlan> {
  let response: Response;
  try {
    response = await studioApiRequest("/v1/chat/completions", key, {
      method: "POST", signal,
      headers: { Accept: "application/json" },
      body: JSON.stringify({
        model: modelId, stream: false, temperature: 0.4, max_tokens: 6000, response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "你是服装买手的视频导演。直接观看买手上传的服装图片，分析实际可见的款式特点，结合店铺偏好和可用模板规划服装短视频。用户提供的照片用途只是标记，不能据此猜测图片内容。看不清的特征标注待确认。不能编造面料、功效、价格和尺码。没有背面照时，不设计背面镜头或大幅转身。视频 2 至 4 个镜头，动作简洁稳定，依据原图保持款式、颜色和图案一致。只采用用户提供的可用模板 ID。分别生成开场、动作和封面参考帧的图片提示词，并注明这些参考帧来源照片的序号。标题和文案不能编造促销或商品承诺。只返回严格 JSON，不写 Markdown，格式为 {\\\"analysis\\\":{\\\"summary\\\":\\\"\\\",\\\"attributes\\\":[{\\\"name\\\":\\\"\\\",\\\"value\\\":\\\"\\\",\\\"source\\\":\\\"visible 或 uncertain\\\",\\\"photoIndexes\\\":[1]}],\\\"photoRoles\\\":[{\\\"photoIndex\\\":1,\\\"role\\\":\\\"正面\\\"}],\\\"issues\\\":[]},\\\"plans\\\":[{\\\"title\\\":\\\"\\\",\\\"reason\\\":\\\"\\\",\\\"templateId\\\":\\\"可用模板 ID 或空字符串\\\",\\\"direction\\\":{\\\"sellingPoints\\\":[],\\\"model\\\":\\\"\\\",\\\"styling\\\":\\\"\\\",\\\"photography\\\":\\\"\\\",\\\"missing\\\":[]},\\\"shots\\\":[{\\\"title\\\":\\\"开场参考\\\",\\\"target\\\":\\\"模特展示\\\",\\\"description\\\":\\\"\\\",\\\"prompt\\\":\\\"\\\",\\\"ratio\\\":\\\"9:16\\\",\\\"referenceIndexes\\\":[1],\\\"videoAsset\\\":\\\"开场参考\\\"}],\\\"video\\\":{\\\"duration\\\":10,\\\"ratio\\\":\\\"9:16\\\",\\\"shots\\\":[{\\\"title\\\":\\\"开场\\\",\\\"direction\\\":\\\"\\\"},{\\\"title\\\":\\\"细节\\\",\\\"direction\\\":\\\"\\\"}],\\\"publication\\\":{\\\"title\\\":\\\"\\\",\\\"caption\\\":\\\"\\\",\\\"cover\\\":\\\"\\\"}}}]}。参考图至少包含开场参考、动作参考、封面。"},
          { role: "user", content: [
            { type: "text", text: JSON.stringify({
              brief: input.brief, shop: input.shop, duration: input.duration, ratio: input.ratio,
              platform: input.platform, hasModel: input.hasModel, templates: input.templates,
              photos: input.photos.map((photo, index) => ({ index: index + 1, role: photo.role })),
            }) },
            ...input.photos.flatMap((photo, index) => [
              { type: "text", text: "服装照片 " + (index + 1) + "，买手标记：" + photo.role },
              { type: "image_url", image_url: { url: photo.dataUrl } },
            ]),
          ] },
        ],
      }),
    });
  } catch (cause) {
    if (signal.aborted) throw new DOMException("AI 策划已取消。", "AbortError");
    if (cause instanceof ApiError) throw cause;
    throw new Error("无法连接大语言模型服务，请检查网络或稍后重试。");
  }
  let body: unknown;
  try { body = await readJson(response); }
  catch (cause) {
    if (signal.aborted) throw new DOMException("AI 策划已取消。", "AbortError");
    throw cause;
  }
  if (!response.ok) throw new Error(errorMessage(body, "AI 视频策划请求失败，请稍后重试。"));
  return parseResult(body, input.photos.length, modelId, input.templates.map(template => template.id), input.platform);
}
