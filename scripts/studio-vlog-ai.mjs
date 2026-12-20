import { authorizeFashionAiKey } from "./studio-fashion-ai.mjs";

const platformNames = ["小红书", "抖音", "视频号"];
const focusIds = ["outfit", "detail", "styling"];
const photoRoles = ["整体", "正面", "背面", "细节", "搭配", "补充"];
const text = (value, limit) => typeof value === "string" ? value.trim().slice(0, limit) : "";
const system = `你是服装买手的短视频编导。根据买手填写的信息，整理简单、可执行的镜头方案和社交媒体文案。\n只用已提供的款式名称、真实卖点、衣服照片用途和模板风格。照片用途是用户填写的标记，不代表你已经看到了照片。不要编造面料、功能、尺码、价格、优惠或任何商品信息。没有提供某个商品特点时，仅围绕用户选择的展示重点设计镜头。\n开场尽快展示整件衣服，随后讲清一个服装看点，结尾回到整件衣服。镜头少、动作简单、节奏适合视频时长。不要安排多人互动、复杂变装和画面文字。提示词要符合所选时长及画面比例，以服装参考图为准，保持颜色、版型、花纹、纽扣和用户提供的细节一致，不生成文字或水印。\n小红书使用自然的分享语气和轻松互动，抖音开场简短直接，视频号表达亲切可信。不写未经证实的营销承诺，只使用买手明确提供的商品卖点。只返回 JSON 对象，不加 Markdown。格式为 {\"headline\":\"方案摘要\",\"shots\":[{\"time\":\"0–2秒\",\"purpose\":\"镜头目的\",\"direction\":\"画面和动作\"},{\"time\":\"2–6秒\",\"purpose\":\"镜头目的\",\"direction\":\"画面和动作\"}],\"generationPrompt\":\"可用于视频生成模型的镜头描述\",\"publication\":{\"title\":\"平台标题\",\"caption\":\"发布配文",\"cover\":\"封面短句"}}，镜头 2 到 4 个，封面不超过 16 个汉字。`;
const parse = content => {
  let value;
  try { value = JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/g, "")); }
  catch { throw new Error("模型没有返回可读取的方案，请重试。"); }
  const publication = value?.publication;
  const shots = Array.isArray(value?.shots) ? value.shots.slice(0, 4).flatMap(shot => {
    const time = text(shot?.time, 30);
    const purpose = text(shot?.purpose, 100);
    const direction = text(shot?.direction, 240);
    return time && purpose && direction ? [{ time, purpose, direction }] : [];
  }) : [];
  const result = { headline: text(value?.headline, 100), shots, generationPrompt: text(value?.generationPrompt, 6000),
    publication: { title: text(publication?.title, 120), caption: text(publication?.caption, 1500), cover: text(publication?.cover, 60) } };
  if (!result.headline || result.shots.length < 2 || !result.generationPrompt ||
      !result.publication.title || !result.publication.caption || !result.publication.cover)
    throw new Error("模型返回的方案不完整，请重新整理。");
  return result;
};

export async function handleVlogAi(req, res, path, loadConfig) {
  if (!path.startsWith("/_vlog-ai/")) return false;
  const send = (status, result) => {
    if (res.destroyed || res.headersSent) return;
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    res.end(JSON.stringify(result));
  };
  const fail = (status, message) => send(status, { error: { message } });
  let client;
  try {
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) { fail(403, "请求来源不匹配。"); return true; }
    const config = await loadConfig();
    if (path === "/_vlog-ai/config" && req.method === "GET") { send(200, { available: !!config, modelId: config?.modelId || "" }); return true; }
    if (path !== "/_vlog-ai/plan" || req.method !== "POST") { fail(404, "未找到 Vlog AI 功能。"); return true; }
    if (!config) { fail(503, "Vlog AI 尚未配置，请检查服务端模型配置。"); return true; }
    const authorization = req.headers.authorization || "";
    client = await authorizeFashionAiKey(authorization);
    if (!client) { fail(401, "请先连接有效的视频 API Key，再使用 AI 整理。"); return true; }
    if (client === "limited") { client = undefined; fail(429, "AI 请求较多，请稍后再试。"); return true; }
    const chunks = [];
    let length = 0;
    for await (const chunk of req) { length += chunk.length; if (length > 16000) { fail(413, "方案信息过长，请缩短款式名称或卖点。"); return true; } chunks.push(chunk); }
    let input;
    try { input = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch { fail(400, "方案信息格式不正确，请重试。"); return true; }
    const brief = input?.brief;
    const ratioOptions = ["9:16", "1:1", "16:9", "3:4", "4:3", "2:3", "3:2", "21:9"];
    if (!brief || !focusIds.includes(brief.focus) || !platformNames.includes(input.platform) ||
        !Number.isInteger(input.duration) || input.duration < 1 || input.duration > 60 || !ratioOptions.includes(input.ratio) ||
        typeof brief.productName !== "string" || typeof brief.sellingPoint !== "string" || typeof brief.customPrompt !== "string" ||
        typeof input.hasModel !== "boolean" || !Array.isArray(input.photoRoles) || input.photoRoles.length > 9 || !input.photoRoles.every(role => photoRoles.includes(role)))
      { fail(400, "请检查展示重点、照片用途、时长和发布平台。"); return true; }
    client.active++;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    res.on("close", () => { if (!res.writableEnded) controller.abort(); });
    try {
      const response = await fetch(config.endpoint, {
        method: "POST", redirect: "error", signal: controller.signal,
        headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ model: config.modelId, temperature: 0.4, max_tokens: 1600, response_format: { type: "json_object" }, messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify({ platform: input.platform, duration: input.duration, ratio: input.ratio,
            productName: text(brief.productName, 60), sellingPoint: text(brief.sellingPoint, 180), focus: brief.focus,
            customPrompt: text(brief.customPrompt, 1000), photoRoles: input.photoRoles, hasModel: input.hasModel, templatePrompt: text(input.templatePrompt, 1000) }) },
        ] }),
      });
      if (!response.ok) { fail(502, "AI 整理失败，请检查服务端模型配置或稍后重试。"); return true; }
      const body = await response.json();
      if (typeof body.choices?.[0]?.message?.content !== "string") { fail(502, "模型未返回可读取的方案。"); return true; }
      try { send(200, { ...parse(body.choices[0].message.content), modelId: config.modelId }); }
      catch (cause) { fail(502, cause instanceof Error ? cause.message : "模型返回的方案不完整，请重新整理。"); }
    } finally { clearTimeout(timer); }
  } catch {
    fail(502, "AI 暂时无法连接，请稍后重试或继续使用默认方案。");
  } finally {
    if (client && typeof client === "object") client.active--;
  }
  return true;
}
