import { Readable } from "node:stream";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { handleFashionAi } from "./studio-fashion-ai.mjs";
import { handleVlogAi } from "./studio-vlog-ai.mjs";

export const STUDIO_UPSTREAM = "https://llm.aigokey.com/v1";
let loadedLlmConfig;

async function loadStudioLlmConfig() {
  if (loadedLlmConfig === null) return undefined;
  if (loadedLlmConfig) return loadedLlmConfig;
  const path = resolve(process.cwd(), "studio.llm.config.mjs");
  let configured;
  try { configured = (await import(pathToFileURL(path).href)).default; }
  catch (cause) {
    if (cause?.code !== "ERR_MODULE_NOT_FOUND" || cause.message.includes("node_modules")) throw cause;
  }
  const pick = (setting, variable, fallback = "") =>
    typeof process.env[variable] === "string" && process.env[variable].trim()
      ? process.env[variable].trim()
      : typeof configured?.[setting] === "string" ? configured[setting].trim() : fallback;
  const base = pick("baseUrl", "STUDIO_LLM_BASE_URL", STUDIO_UPSTREAM).replace(/\/+$/, "");
  let url;
  try { url = new URL(base); }
  catch { throw new Error("服装 AI 服务地址格式不正确。"); }
  if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname))
    throw new Error("服装 AI 服务地址必须使用 HTTPS。");
  const apiKey = pick("apiKey", "STUDIO_LLM_API_KEY");
  const modelId = pick("modelId", "STUDIO_LLM_MODEL_ID");
  if (!apiKey || !modelId) { loadedLlmConfig = null; return undefined; }
  loadedLlmConfig = Object.freeze({ endpoint: `${base}/chat/completions`, apiKey, modelId });
  return loadedLlmConfig;
}

const allowed = {
  GET: [
    /^\/v1\/models$/,
    /^\/v1\/images\/tasks\/[^/]+$/,
    /^\/v1\/videos\/[^/]+(\/content)?$/,
    /^\/api\/v3\/contents\/generations\/tasks\/[^/]+$/,
  ],
  POST: [
    /^\/v1\/images\/(generations|edits)(\/async)?$/,
    /^\/v1\/chat\/completions$/,
    /^\/v1beta\/models\/[^/]+:generateContent$/,
    /^\/v1\/media\/uploads$/,
    /^\/v1\/videos$/,
    /^\/v1\/videos\/generations$/,
    /^\/api\/v3\/contents\/generations\/tasks$/,
  ],
};

// This is a fixed-origin relay, not a general-purpose URL proxy. Keys are never stored or logged.
export async function studioProxy(
  req,
  res,
  next = () => {
    res.statusCode = 404;
    res.end();
  },
) {
  if (!req.url?.startsWith("/studio-api/")) return next();
  const path = req.url.slice("/studio-api".length);
  if (await handleVlogAi(req, res, path, loadStudioLlmConfig)) return;
  if (await handleFashionAi(req, res, path, loadStudioLlmConfig)) return;
  const fail = (status, message) => {
    if (res.headersSent) return res.destroy();
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify({ error: { message } }));
  };
  if (
    !allowed[req.method]?.some((pattern) => pattern.test(path)) ||
    /%2f|%5c|\.\./i.test(path)
  )
    return fail(404, "Unsupported studio endpoint");
  if (req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host)
        return fail(403, "Cross-origin relay requests are not allowed");
    } catch {
      return fail(403, "Invalid origin");
    }
  }
  const bearer = req.headers.authorization || "";
  const googleKey = req.headers["x-goog-api-key"] || "";
  if (!/^Bearer \S+$/.test(bearer) && !/^\S+$/.test(googleKey))
    return fail(401, "请填写有效的 API Key。");
  if (Number(req.headers["content-length"]) > 55 * 1024 * 1024)
    return fail(413, "上传文件过大，请检查图片或音频文件大小限制。");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10 * 60 * 1000);
  res.on("close", () => controller.abort());
  try {
    const headers = { Accept: "application/json, text/event-stream" };
    if (/^Bearer \S+$/.test(bearer)) headers.Authorization = bearer;
    else headers["x-goog-api-key"] = googleKey;
    if (req.headers["content-type"])
      headers["Content-Type"] = req.headers["content-type"];
    // Gateway paths already include /v1; Seedance uses its own /api/v3 namespace.
    const target = path.startsWith("/v1/")
      ? STUDIO_UPSTREAM + path.slice("/v1".length)
      : new URL(path, STUDIO_UPSTREAM).href;
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      redirect: "error",
      signal: controller.signal,
      ...(req.method === "POST" ? { body: req, duplex: "half" } : {}),
    });
    res.writeHead(upstream.status, {
      "Content-Type":
        upstream.headers.get("content-type") || "application/json",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    });
    if (!upstream.body) return res.end();
    await new Promise((resolve, reject) => {
      const stream = Readable.fromWeb(upstream.body);
      stream.on("error", reject);
      res.on("finish", resolve);
      res.on("close", resolve);
      stream.pipe(res);
    });
  } catch {
    if (!res.destroyed)
      fail(
        502,
        "无法连接 Aigokey 网关。若任务已提交，请查询原任务，避免重复扣费。",
      );
  } finally {
    clearTimeout(timer);
  }
}
