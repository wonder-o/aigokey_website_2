import type { FashionAnalysis, FashionBrief, FashionPlan, FashionReview } from "./studio-fashion";

export interface FashionAiPhoto { dataUrl: string; role: string }
export interface FashionAiInput {
  brief: FashionBrief;
  photos: FashionAiPhoto[];
  analysis?: FashionAnalysis;
  hasModel?: boolean;
  resultImage?: string;
  instruction?: string;
}
interface Results {
  analyze: FashionAnalysis;
  plan: { plans: FashionPlan[] };
  director: { analysis: FashionAnalysis; plans: FashionPlan[]; modelId?: string };
  review: FashionReview;
  refine: { prompt: string };
}

// A smaller copy is sent for analysis. Image generation still uses the originals.
export async function fashionAnalysisImage(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器无法读取图片，请更换图片后重试。");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally { bitmap.close(); }
}

export async function fashionAiStatus(signal?: AbortSignal) {
  try {
    const response = await fetch("/studio-api/_fashion-ai/config", { signal, credentials: "same-origin", cache: "no-store" });
    if (!response.ok || !response.headers.get("content-type")?.includes("json")) return false;
    return (await response.json()).available === true;
  } catch { return false; }
}

export async function requestFashionAi<T extends keyof Results>(action: T, input: FashionAiInput, key: string, signal: AbortSignal): Promise<Results[T]> {
  const response = await fetch(`/studio-api/_fashion-ai/${action}`, {
    method: "POST", credentials: "same-origin", signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(input),
  });
  if (!response.headers.get("content-type")?.includes("json")) throw new Error("服装 AI 服务尚未部署，请通过已启用 AI 的 Studio 服务访问。");
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || "AI 操作未完成，请稍后重试。");
  return body as Results[T];
}
