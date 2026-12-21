import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { EventEmitter } from "node:events";
import { handleFashionAi, parseFashionAiResult } from "../scripts/studio-fashion-ai.mjs";

const config = { endpoint: "https://provider.example/v1/chat/completions", apiKey: "server-secret-placeholder", modelId: "test-vision-model" };
const photo = { dataUrl: "data:image/png;base64,YWJj", role: "正面" };
const analysis = { summary: "圆领针织衫", attributes: [{ name: "领型", value: "圆领", source: "visible", photoIndexes: [1] }], photoRoles: [{ photoIndex: 1, role: "正面" }], issues: [] };
async function invoke(path, payload, headers = {}, method = "POST") {
  const req = Readable.from(payload === undefined ? [] : [Buffer.from(JSON.stringify(payload))]);
  req.method = method;
  req.headers = { host: "localhost", ...headers };
  const res = new EventEmitter();
  res.destroyed = false;
  res.headersSent = false;
  res.writeHead = status => { res.status = status; res.headersSent = true; };
  res.end = body => { res.body = JSON.parse(body); };
  await handleFashionAi(req, res, path, async () => config);
  return res;
}

test("fashion AI configuration never returns server credentials", async () => {
  const response = await invoke("/_fashion-ai/config", undefined, {}, "GET");
  assert.deepEqual(response.body, { available: true });
});

test("fashion AI checks origin and user authorization before spending platform credits", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("must not call"); });
  assert.equal((await invoke("/_fashion-ai/analyze", { photos: [photo] }, { origin: "https://other.example" })).status, 403);
  assert.equal((await invoke("/_fashion-ai/analyze", { photos: [photo] })).status, 401);
  assert.equal(fetch.mock.callCount(), 0);
});

test("fashion AI forwards real photo content, keeps server key private and validates model output", async t => {
  let upstream;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url.endsWith("/models")) {
      assert.equal(init.headers.Authorization, "Bearer client-key-placeholder");
      return new Response("{}", { status: 200 });
    }
    assert.equal(init.headers.Authorization, `Bearer ${config.apiKey}`);
    upstream = JSON.parse(init.body);
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(analysis) } }] }), { status: 200 });
  });
  const response = await invoke("/_fashion-ai/analyze", { brief: { productName: "开衫" }, photos: [photo] }, { authorization: "Bearer client-key-placeholder" });
  assert.equal(response.status, 200);
  assert.equal(upstream.messages[1].content[2].image_url.url, photo.dataUrl);
  assert.equal(upstream.model, config.modelId);
  assert.deepEqual(response.body, analysis);
  assert.equal(JSON.stringify(response.body).includes(config.apiKey), false);
});

test("fashion AI retries a transient key verification error before calling the model", async t => {
  let attempts = 0;
  const fetch = t.mock.method(globalThis, "fetch", async url => {
    if (url.endsWith("/models")) {
      if (++attempts === 1) throw new TypeError("fetch failed");
      return new Response(null, { status: 200 });
    }
    return Response.json({ choices: [{ message: { content: JSON.stringify(analysis) } }] });
  });
  const response = await invoke("/_fashion-ai/analyze", { photos: [photo] }, { authorization: "Bearer transient-key" });
  assert.equal(response.status, 200);
  assert.equal(attempts, 2);
  assert.equal(fetch.mock.callCount(), 3);
});

test("fashion AI identifies failed key verification without calling the model", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async url => {
    assert.ok(url.endsWith("/models"));
    throw new TypeError("fetch failed");
  });
  const response = await invoke("/_fashion-ai/plan", { photos: [photo] }, { authorization: "Bearer unreachable-key" });
  assert.equal(response.status, 503);
  assert.equal(response.body.error.code, "fashion_key_verification_unavailable");
  assert.equal(fetch.mock.callCount(), 2);
});

test("fashion AI reports a model connection timeout without retrying the model", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async url => {
    if (url.endsWith("/models")) return new Response(null, { status: 200 });
    throw new TypeError("fetch failed", { cause: { code: "UND_ERR_CONNECT_TIMEOUT" } });
  });
  const response = await invoke("/_fashion-ai/plan", { photos: [photo] }, { authorization: "Bearer model-timeout-key" });
  assert.equal(response.status, 504);
  assert.equal(response.body.error.code, "fashion_model_timeout");
  assert.equal(fetch.mock.callCount(), 2);
});

test("fashion AI rejects remote image URLs and invalid reference indexes", async t => {
  t.mock.method(globalThis, "fetch", async () => new Response("{}", { status: 200 }));
  const response = await invoke("/_fashion-ai/plan", { photos: [{ dataUrl: "https://internal.example/photo.png" }] }, { authorization: "Bearer invalid-image-key" });
  assert.equal(response.status, 400);
  assert.throws(() => parseFashionAiResult("plan", JSON.stringify({ plans: [{ title: "a", reason: "b", shots: [{ title: "c", target: "模特展示", prompt: "d", referenceIndexes: [8] }] }] }), 1));
  const parsed = parseFashionAiResult("analyze", JSON.stringify({ ...analysis, attributes: [{ name: "纽扣", value: "看不清", source: "visible", photoIndexes: [99] }] }), 1);
  assert.equal(parsed.attributes[0].source, "uncertain");
});

test("fashion AI review cannot report pass while listing visible defects", () => {
  const result = parseFashionAiResult("review", JSON.stringify({ summary: "袖口有差异", status: "pass", issues: [{ feature: "袖口", detail: "条纹缺失", severity: "major" }], suggestedEdit: "修正袖口" }), 1);
  assert.equal(result.status, "review");
});
