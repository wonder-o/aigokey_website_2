import type { VlogBrief, VlogPlatform } from "./studio-vlog";

export interface VlogAiPlan {
  headline: string;
  shots: { time: string; purpose: string; direction: string }[];
  generationPrompt: string;
  publication: { title: string; caption: string; cover: string };
  modelId: string;
}

export function isVlogAiPlan(value: unknown): value is VlogAiPlan {
  if (!value || typeof value !== "object") return false;
  const plan = value as Record<string, unknown>;
  const publication = plan.publication && typeof plan.publication === "object" ? plan.publication as Record<string, unknown> : undefined;
  return typeof plan.headline === "string" && typeof plan.generationPrompt === "string" &&
    typeof plan.modelId === "string" && Array.isArray(plan.shots) && plan.shots.length >= 2 &&
    plan.shots.every(shot => shot && typeof shot === "object" &&
      ["time", "purpose", "direction"].every(key => typeof (shot as Record<string, unknown>)[key] === "string")) &&
    !!publication && ["title", "caption", "cover"].every(key => typeof publication[key] === "string");
}

export async function buildVlogAiPlan(options: {
  brief: VlogBrief;
  photoRoles: string[];
  hasModel: boolean;
  duration: number;
  ratio: string;
  templatePrompt?: string;
  platform: VlogPlatform;
}, authorization: string, signal: AbortSignal): Promise<VlogAiPlan> {
  let response: Response;
  try {
    response = await fetch("/studio-api/_vlog-ai/plan", {
      method: "POST",
      credentials: "omit",
      signal,
      headers: { Authorization: authorization, "Content-Type": "application/json" },
      body: JSON.stringify(options),
    });
  } catch {
    if (signal.aborted) throw new DOMException("AI 整理已取消。", "AbortError");
    throw new Error("AI 整理暂时无法连接，请重试或使用默认方案。");
  }
  let result: unknown;
  try { result = await response.json(); }
  catch { throw new Error("AI 整理服务返回的内容无法读取，请重试。"); }
  if (!response.ok) {
    const message = result && typeof result === "object" && typeof (result as { error?: { message?: unknown } }).error?.message === "string"
      ? (result as { error: { message: string } }).error.message
      : "AI 整理暂时无法使用，请继续使用默认方案。";
    throw new Error(message);
  }
  if (!isVlogAiPlan(result)) throw new Error("AI 返回的方案不完整，请重新整理。");
  return result;
}
