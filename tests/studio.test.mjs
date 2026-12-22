import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/lib/studio-api.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ES2022,
  },
}).outputText;
const api = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);
const key = "sk-test-not-a-real-key";
const fashionSource = readFileSync(new URL("../src/lib/studio-fashion.ts", import.meta.url), "utf8");
const fashionCompiled = ts.transpileModule(fashionSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText;
const fashion = await import(`data:text/javascript;base64,${Buffer.from(fashionCompiled).toString("base64")}`);
const scenesSource = readFileSync(new URL("../src/data/studio-fashion-scenes.ts", import.meta.url), "utf8");
const scenesCompiled = ts.transpileModule(scenesSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText;
const sceneCatalog = await import(`data:text/javascript;base64,${Buffer.from(scenesCompiled).toString("base64")}`);

test("Fashion scene catalog has four categories with thirty distinct scenes each", () => {
  assert.deepEqual(sceneCatalog.fashionSceneCategories.map(category => category.label), ["女装", "男装", "女童装", "男童装"]);
  assert.equal(sceneCatalog.allFashionScenes.length, 120);
  assert.equal(new Set([...fashion.fashionScenes, ...sceneCatalog.allFashionScenes].map(scene => scene.id)).size, 124);
  const prompts = new Set();
  for (const category of sceneCatalog.fashionSceneCategories) {
    assert.equal(category.scenes.length, 30);
    assert.equal(new Set(category.scenes.map(scene => scene.title)).size, 30);
    for (const scene of category.scenes) {
      assert.equal(scene.category, category.id);
      assert.equal(scene.categoryLabel, category.label);
      assert.equal(scene.photo, `/assets/studio/scenes/${scene.id}.webp`);
      assert.ok(readFileSync(new URL("../public" + scene.photo, import.meta.url)).length, scene.id + " image missing");
      assert.ok(scene.caption.length > 5);
      assert.ok(scene.direction.startsWith(category.subject));
      const settings = fashion.fashionSettings(scene, "保持面料细节。");
      assert.equal(settings.modelId, "gpt-image-2.6-sunburst");
      assert.equal(settings.fashion.scene, scene.id);
      assert.equal(settings.fashion.target, category.label + " · " + scene.title);
      assert.ok(settings.prompt.includes(scene.direction));
      assert.match(settings.prompt, /保持面料细节/);
      if (["girls", "boys"].includes(category.id)) {
        assert.match(settings.prompt, /儿童年龄特征/);
        assert.match(settings.prompt, /适龄发型/);
        assert.match(settings.prompt, /穿着完整/);
      } else assert.match(settings.prompt, /成年/);
      prompts.add(settings.prompt);
    }
  }
  assert.equal(prompts.size, 120);
});

const vlogSource = readFileSync(new URL("../src/data/studio-vlog-scenes.ts", import.meta.url), "utf8");
const vlogCompiled = ts.transpileModule(vlogSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText;
const { createVlogCategories } = await import(`data:text/javascript;base64,${Buffer.from(vlogCompiled).toString("base64")}`);
const vlogCategories = createVlogCategories(sceneCatalog.fashionSceneCategories);

test("Vlog catalog preserves categories, shot directions and reusable scene IDs", () => {
  assert.deepEqual(vlogCategories.map(category => category.label), ["女装", "男装", "女童装", "男童装"]);
  const ids = new Set(fashion.vlogStyles.map(style => style.id));
  const prompts = new Set();
  for (const category of vlogCategories) {
    assert.equal(category.scenes.length, 30);
    for (const scene of category.scenes) {
      assert.equal(scene.category, category.id);
      assert.ok(scene.caption?.length > 5, scene.id);
      const settings = fashion.vlogSettings(scene, 10, "保留刺绣细节。");
      assert.equal(settings.vlog.templateId, scene.id);
      assert.equal(settings.vlog.title, category.label + " · " + scene.title);
      assert.equal(settings.kind, "video");
      assert.equal(settings.ratio, "9:16");
      assert.ok(settings.prompt.includes(category.subject));
      assert.ok(settings.prompt.includes(scene.caption));
      assert.ok(settings.prompt.endsWith("保留刺绣细节。"));
      assert.doesNotMatch(settings.prompt, /undefined|https?:|\/assets\//);
      assert.equal(settings.sourceVideoUrl, "");
      ids.add(scene.id);
      prompts.add(settings.prompt);
    }
  }
  assert.equal(ids.size, 124);
  assert.equal(prompts.size, 120);
});

test("All Vlog scenes have distinct local WebP posters", () => {
  const posters = new Set();
  for (const scene of vlogCategories.flatMap(category => category.scenes)) {
    const data = readFileSync(new URL("../public" + scene.photo, import.meta.url));
    assert.equal(data.toString("ascii", 8, 12), "WEBP", scene.id);
    posters.add(scene.photo);
  }
  assert.equal(posters.size, 120);
});

test("Clothing presets use local instructions and one image per scene", () => {
  const prompts = new Set();
  for (const scene of fashion.fashionScenes) {
    const settings = fashion.fashionSettings(scene);
    assert.equal(settings.kind, "image");
    assert.equal(settings.modelId, "gpt-image-2.6-sunburst");
    assert.equal(settings.count, 1);
    assert.equal(settings.stream, false);
    assert.equal(settings.geminiOutput, "image");
    assert.equal(settings.fashion.scene, scene.id);
    assert.ok(settings.prompt.includes(scene.direction));
    assert.match(settings.prompt, /原有款式、颜色/);
    assert.ok(readFileSync(new URL("../public" + scene.photo, import.meta.url)).length);
    prompts.add(settings.prompt);
  }
  assert.equal(prompts.size, fashion.fashionScenes.length);
  assert.ok(prompts.size >= 2);
});

test("Fashion image ratios map to generation sizes and preserve the selected ratio", () => {
  assert.deepEqual(fashion.fashionImageRatios.map(item => item.id), ["1:1", "4:5", "2:3", "3:4", "3:2", "5:4", "16:9", "9:16"]);
  const scene = fashion.fashionScenes[0];
  for (const item of fashion.fashionImageRatios) {
    const settings = fashion.fashionSettings(scene, "", item.id);
    assert.equal(settings.ratio, item.id);
    assert.equal(settings.size, item.size);
    assert.equal(settings.quality, "high");
    assert.match(settings.prompt, new RegExp(`${item.id.replace(":", "\\:")} 比例`));
  }
  const fallback = fashion.fashionSettings(scene, "", "unsupported");
  assert.equal(fallback.ratio, "2:3");
  assert.equal(fallback.size, "1365x2048");
});

test("Fashion supplemental prompts are optional and preserve the original presets when blank", () => {
  for (const scene of fashion.fashionScenes) {
    const original = fashion.fashionSettings(scene);
    for (const blank of [undefined, "", "  \n\t "])
      assert.deepEqual(fashion.fashionSettings(scene, blank), original);
    const supplement = "模特扎低马尾，搭配白色运动鞋。\n画面更明亮。";
    const settings = fashion.fashionSettings(scene, "  " + supplement + "\n ");
    assert.equal(settings.prompt, original.prompt + "\n\n用户补充要求\n" + supplement);
    assert.equal(settings.fashion.supplementalPrompt, supplement);
    assert.deepEqual({ ...settings, prompt: original.prompt, fashion: original.fashion }, original);
  }
});

test("Vlog presets create vertical video and do not reuse generic audio, video or example URLs", () => {
  const expectedModels = ["muse-video", "muse-video-20s", "muse-video-30s", "muse-video-40s", "muse-video-50s", "muse-video-60s"];
  for (const [index, duration] of fashion.vlogDurations.entries()) {
    assert.equal(fashion.vlogModelId(duration), expectedModels[index]);
  }
  assert.throws(() => fashion.vlogModelId(15), RangeError);
  for (const style of fashion.vlogStyles) {
    const settings = fashion.vlogSettings(style, 10);
    assert.equal(settings.kind, "video");
    assert.equal(settings.duration, 10);
    assert.equal(settings.modelId, "muse-video");
    assert.equal(settings.ratio, "9:16");
    assert.equal(settings.vlog.templateId, style.id);
    assert.equal(settings.audioReference, undefined);
    assert.equal(settings.sourceVideoUrl, "");
    assert.ok(settings.prompt.includes(style.direction));
    assert.doesNotMatch(settings.prompt, /https?:/);
    assert.ok(readFileSync(new URL("../public" + style.photo, import.meta.url)).length);
  }
});

test("Vlog settings can explicitly assign the selected scene model reference to the first image", () => {
  const style = fashion.vlogStyles[0];
  const defaultSettings = fashion.vlogSettings(style, 10);
  const sceneReferenceSettings = fashion.vlogSettings(style, 10, "", true);
  assert.doesNotMatch(defaultSettings.prompt, /第一张参考图中的模特/);
  assert.match(sceneReferenceSettings.prompt, /第一张参考图中的模特/);
  assert.match(sceneReferenceSettings.prompt, /后续参考图用于识别/);
  assert.equal(sceneReferenceSettings.vlog.templateId, style.id);
});

test("Vlog duration settings choose their exact Muse model while preserving the selected duration", () => {
  for (const duration of fashion.vlogDurations) {
    const settings = fashion.vlogSettings(fashion.vlogStyles[0], duration);
    assert.equal(settings.modelId, fashion.vlogModelId(duration));
    assert.equal(settings.duration, duration);
    assert.match(settings.prompt, new RegExp(duration + " 秒"));
  }
});

test("Vlog supplements are optional and saved separately from the preset for reuse", () => {
  for (const style of fashion.vlogStyles) {
    const original = fashion.vlogSettings(style, 10);
    assert.equal(original.vlog.supplementalPrompt, undefined);
    assert.doesNotMatch(original.prompt, /用户补充要求/);
    for (const blank of ["", "  \n\t "])
      assert.deepEqual(fashion.vlogSettings(style, 10, blank), original);

    const supplement = "镜头缓慢推近。\n突出面料纹理。";
    assert.deepEqual(fashion.vlogSettings(style, 10, " " + supplement + "\n"), {
      ...original,
      vlog: { ...original.vlog, supplementalPrompt: supplement },
      prompt: original.prompt + "\n\n用户补充要求\n" + supplement,
    });
  }
});

test("Studio no longer routes chat or fashion analysis requests", async (t) => {
  const { studioProxy } = await import("../scripts/studio-proxy.mjs");
  const upstream = t.mock.method(globalThis, "fetch", () => assert.fail("unexpected upstream call"));
  for (const [method, path] of [["GET", "/_fashion-ai/config"], ["POST", "/_fashion-ai/analyze"], ["POST", "/v1/chat/completions"]]) {
    let status;
    await studioProxy(
      { method, url: "/studio-api" + path, headers: { authorization: "Bearer placeholder" } },
      { writeHead(code) { status = code; }, end() {} },
    );
    assert.equal(status, 404);
  }
  assert.equal(upstream.mock.callCount(), 0);
});

const baseOptions = {
  model: api.describeModel("gpt-image-2"),
  prompt: "测试画面",
  size: "1024x1024",
  quality: "auto",
  count: 1,
  resolution: "720p",
  duration: 6,
  ratio: "16:9",
  stream: false,
};
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

test("model discovery filters unrelated models and deduplicates actual server IDs", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    json({
      data: [
        { id: "gpt-6" },
        { id: "gpt-image-2.6-sunburst" },
        { id: "gpt-image-2.6-sunburst" },
        { id: "grok-imagine-image-2.0" },
        { id: "grok-imagine-image-edit" },
        { id: "gemini-nano-banana-2.1" },
        { id: "gemini-3-pro-image-preview" },
        { id: "grok-imagine-video" },
        { id: "xai/grok-imagine-video-1.5" },
        { id: "doubao-seedance-2.0-mini" },
        { id: "seedance2.0 coke" },
        { id: "seedance-2.0-canopus" },
        { id: "volcengine/seedance-2.5" },
        { id: "muse-video-30s" },
      ],
    }),
  );
  const models = await api.loadModels(key);
  assert.deepEqual(
    models.map((item) => item.protocol),
    [
      "image",
      "grok-image",
      "grok-image",
      "gemini",
      "gemini",
      "grok-video",
      "grok-video",
      "seedance",
      "seedance",
      "seedance",
      "seedance",
      "muse-video",
    ],
  );
});
test("model catalog reports unrecognized IDs without returning credential data", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    json({
      data: [
        { id: "provider/special-video-v7" },
        { id: "xai/grok-imagine-video-1.5" },
      ],
      api_key: "must-not-be-returned",
    }),
  );
  const catalog = await api.loadModelCatalog(key);
  assert.equal(catalog.total, 2);
  assert.deepEqual(
    catalog.models.map((item) => item.id),
    ["xai/grok-imagine-video-1.5"],
  );
  assert.deepEqual(catalog.unsupportedIds, ["provider/special-video-v7"]);
  assert.equal(JSON.stringify(catalog).includes("must-not-be-returned"), false);
});
test("model-list permission errors identify the attempted endpoint", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://llm.aigokey.com/v1/models");
    return json(
      { error: { message: "Image generation is not enabled for this group" } },
      403,
    );
  });
  await assert.rejects(api.loadModels(key), (error) => {
    assert.equal(error.route, "GET /v1/models");
    assert.match(error.message, /请求接口：GET \/v1\/models/);
    return true;
  });
});
test("local Studio routes model discovery through its same-origin relay", async (t) => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { location: { hostname: "127.0.0.1" } },
  });
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else delete globalThis.window;
  });
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/studio-api/v1/models");
    return json({ data: [] });
  });
  await api.loadModels(key);
});
test("URLs reject active content and embedded credentials", () => {
  for (const url of [
    "javascript:alert(1)",
    "data:text/html;base64,PHNjcmlwdD4=",
    "https://user:password@example.com/file",
    "file:///tmp/test",
    "//example.com/file",
  ])
    assert.equal(api.safeMediaUrl(url), undefined);
  assert.equal(
    api.safeMediaUrl("https://example.com/result.png"),
    "https://example.com/result.png",
  );
  assert.equal(
    api.safeMediaUrl("data:image/png;base64,YWJj"),
    "data:image/png;base64,YWJj",
  );
});
test("normalizes asynchronous image, Gemini and video results", () => {
  assert.deepEqual(
    api.mediaUrls({ result: { data: [{ b64_json: "YWJj" }] } }, "image"),
    ["data:image/png;base64,YWJj"],
  );
  assert.deepEqual(
    api.mediaUrls(
      {
        choices: [
          { message: { content: "![image](https://example.com/image.png)" } },
        ],
      },
      "image",
    ),
    ["https://example.com/image.png"],
  );
  for (const body of [
    { video: { url: "https://example.com/video.mp4" } },
    { content: { video_url: "https://example.com/video.mp4" } },
  ])
    assert.deepEqual(api.mediaUrls(body, "video"), [
      "https://example.com/video.mp4",
    ]);
  assert.throws(
    () => api.taskState({ status: "failed", error: { message: "审核未通过" } }),
    /审核未通过/,
  );
});
test("GPT Image submission uses the documented synchronous Images endpoint", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://llm.aigokey.com/v1/images/generations");
    assert.equal(init.headers.Authorization, `Bearer ${key}`);
    assert.equal(init.headers.Cookie, undefined);
    assert.equal(init.credentials, "omit");
    assert.deepEqual(JSON.parse(init.body), {
      model: "gpt-image-2",
      prompt: "测试画面",
      n: 1,
      response_format: "url",
      size: "1024x1024",
      quality: "auto",
      background: "auto",
      output_format: "png",
    });
    return json({ data: [{ url: "https://example.com/image.png" }] });
  });
  const result = await api.submitGeneration(
    baseOptions,
    key,
    new AbortController().signal,
    () => {},
  );
  assert.deepEqual(api.mediaUrls(result, "image"), ["https://example.com/image.png"]);
  assert.equal(mock.mock.callCount(), 1);
});
test("GPT Image GIF and vector formats preserve output MIME and GIF frame fields", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const body = JSON.parse(init.body);
    assert.equal(body.output_format, "gif");
    assert.equal(body.frame_count, 10);
    assert.equal(body.frame_duration_ms, 180);
    return json({ data: [{ b64_json: "R0lGODlh", output_format: "gif" }] });
  });
  const result = await api.submitGeneration(
    { ...baseOptions, outputFormat: "gif", frameCount: 10, frameDurationMs: 180 },
    key,
    new AbortController().signal,
    () => {},
  );
  assert.deepEqual(api.mediaUrls(result, "image", "gif"), ["data:image/gif;base64,R0lGODlh"]);
  assert.equal(api.safeMediaUrl("data:application/pdf;base64,JVBERi0="), "data:application/pdf;base64,JVBERi0=");
});
for (const count of [1, 3]) test(`Fashion scenes submit gpt-image-2.6-sunburst with ${count} photos and supplemental prompt`, async (t) => {
  const settings = fashion.fashionSettings(fashion.fashionScenes[0], "画面更明亮。");
  const referenceImages = Array.from({ length: count }, (_, index) =>
    new File([`photo-${index}`], `garment-${index}.png`, { type: "image/png" }));
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://llm.aigokey.com/v1/images/edits");
    const body = JSON.parse(init.body);
    assert.equal(body.model, "gpt-image-2.6-sunburst");
    assert.equal(body.prompt, settings.prompt);
    assert.deepEqual(body.images.map(image => image.image_url), referenceImages.map((_, index) =>
      "data:image/png;base64," + Buffer.from(`photo-${index}`).toString("base64")));
    assert.equal(body.size, "1365x2048");
    assert.equal(body.quality, "high");
    return json({ data: [{ url: "https://example.com/fashion.png" }] });
  });
  await api.submitGeneration({
    ...baseOptions, ...settings,
    model: api.describeModel(settings.modelId),
    referenceImages,
  }, key, new AbortController().signal, () => {});
});

test("GPT Image edits use the documented JSON images input", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://llm.aigokey.com/v1/images/edits");
    assert.equal(init.headers["Content-Type"], "application/json");
    const body = JSON.parse(init.body);
    assert.equal(body.model, "gpt-image-2");
    assert.equal(body.images[0].image_url, "data:image/png;base64,dGVzdA==");
    assert.equal(body.response_format, "url");
    return json({ data: [{ url: "https://example.com/edited.png" }] });
  });
  await api.submitGeneration(
    {
      ...baseOptions,
      reference: new File(["test"], "reference.png", { type: "image/png" }),
    },
    key,
    new AbortController().signal,
    () => {},
  );
});
test("Grok image edit switches endpoint model and supplies both reference URL fields", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push([url, init]);
    if (String(url).endsWith("/v1/media/uploads"))
      return json({ url: "/v1/media/uploads/expiry/reference.png" });
    return json({ data: [{ url: "https://example.com/edited.png" }] });
  });
  const model = api.describeModel("grok-imagine-image-2.0");
  const result = await api.submitGeneration(
    {
      ...baseOptions,
      model,
      reference: new File(["png"], "reference.png", { type: "image/png" }),
    },
    key,
    new AbortController().signal,
    () => {},
  );
  assert.equal(calls[0][0], "https://llm.aigokey.com/v1/media/uploads");
  assert.equal(calls[0][1].body.get("kind"), "image");
  assert.equal(calls[1][0], "https://llm.aigokey.com/v1/images/edits");
  const body = JSON.parse(calls[1][1].body);
  assert.equal(body.model, "grok-imagine-image-edit");
  assert.equal(body.images[0].url, "https://llm.aigokey.com/v1/media/uploads/expiry/reference.png");
  assert.equal(body.images[0].image_url, body.images[0].url);
  assert.deepEqual(api.mediaUrls(result, "image"), ["https://example.com/edited.png"]);
});
test("All image adapters submit every fashion reference in order and ignore stale generic references", async (t) => {
  for (const id of ["gpt-image-2", "gemini-3-pro-image-preview", "grok-imagine-image-2.0"]) {
    await t.test(id, async (t) => {
      const uploads = [];
      let payload;
      let target;
      t.mock.method(globalThis, "fetch", async (url, init) => {
        if (String(url).endsWith("/v1/media/uploads")) {
          const file = init.body.get("file");
          uploads.push(await file.text());
          return json({ url: `/v1/media/uploads/expiry/${file.name}` });
        }
        payload = JSON.parse(init.body);
        target = url;
        return json({ data: [{ url: "https://example.com/fashion.png" }] });
      });
      await api.submitGeneration({
        ...baseOptions, model: api.describeModel(id), stream: true,
        reference: new File(["stale"], "stale.png", { type: "image/png" }),
        referenceImages: [
          new File(["front"], "front.png", { type: "image/png" }),
          new File(["back"], "back.webp", { type: "image/webp" }),
        ],
      }, key, new AbortController().signal, () => {});
      assert.doesNotMatch(JSON.stringify(payload), /stale/);
      if (id.startsWith("gemini")) {
        const images = payload.contents[0].parts.slice(1).map(part => part.inline_data);
        assert.deepEqual(images, [{ mime_type: "image/png", data: "ZnJvbnQ=" }, { mime_type: "image/webp", data: "YmFjaw==" }]);
      } else {
        assert.match(target, /\/images\/edits$/);
        assert.equal(payload.stream, undefined);
        assert.equal(payload.images.length, 2);
        if (id.startsWith("grok")) {
          assert.deepEqual(uploads, ["front", "back"]);
          assert.match(payload.images[0].image_url, /front.png$/);
          assert.match(payload.images[1].image_url, /back.webp$/);
        } else {
          assert.deepEqual(payload.images.map(image => image.image_url), ["data:image/png;base64,ZnJvbnQ=", "data:image/webp;base64,YmFjaw=="]);
        }
      }
    });
  }
});

test("Gemini Banana uses generateContent and Bearer auth", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://llm.aigokey.com/v1beta/models/gemini-3-pro-image-preview:generateContent");
    assert.equal(init.headers.Authorization, `Bearer ${key}`);
    assert.equal(init.headers["x-goog-api-key"], undefined);
    const body = JSON.parse(init.body);
    assert.deepEqual(body.generationConfig.responseModalities, ["IMAGE"]);
    assert.equal(body.generationConfig.imageConfig.aspectRatio, "16:9");
    assert.equal(body.generationConfig.imageConfig.imageSize, "1K");
    return json({
      candidates: [{ content: { parts: [{ inline_data: { mime_type: "image/png", data: "YWJj" } }] } }],
    });
  });
  const model = api.describeModel("gemini-3-pro-image-preview");
  const result = await api.submitGeneration(
    { ...baseOptions, model },
    key,
    new AbortController().signal,
    () => {},
  );
  assert.deepEqual(api.mediaUrls(result, "image"), ["data:image/png;base64,YWJj"]);
});
test("Seedance uploads image and audio references before creating one task", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push([url, init]);
    if (String(url).endsWith("/v1/media/uploads"))
      return json({ url: `/v1/media/uploads/expiry/${init.body.get("kind")}` });
    return json({ id: "seedance-task", status: "queued" });
  });
  const model = api.describeModel("seedance2.0 coke");
  await api.submitGeneration(
    {
      ...baseOptions,
      model,
      reference: new File(["image"], "reference.png", { type: "image/png" }),
      audioReference: new File(["audio"], "reference.mp3", { type: "audio/mpeg" }),
    },
    key,
    new AbortController().signal,
    () => {},
  );
  assert.equal(calls.length, 3);
  assert.equal(calls[0][1].body.get("kind"), "image");
  assert.equal(calls[1][1].body.get("kind"), "audio");
  assert.equal(calls[2][0], "https://llm.aigokey.com/v1/videos");
  const body = JSON.parse(calls[2][1].body);
  assert.equal(body.model, "seedance2.0 coke");
  assert.equal(body.seconds, 6);
  assert.deepEqual(body.image_urls, ["https://llm.aigokey.com/v1/media/uploads/expiry/image"]);
  assert.deepEqual(body.audio_urls, ["https://llm.aigokey.com/v1/media/uploads/expiry/audio"]);
});
test("Muse sends its model-specific string duration, camera motion, and continuation URL", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://llm.aigokey.com/v1/videos");
    const body = JSON.parse(init.body);
    assert.equal(body.model, "muse-video-30s");
    assert.equal(body.seconds, "30");
    assert.equal(body.aspect_ratio, "16:9");
    assert.equal(body.camera_motion, "zoom_in");
    assert.equal(body.video_url, "https://example.com/source.mp4");
    return json({ id: "muse-task", status: "in_progress" });
  });
  const model = api.describeModel("muse-video-30s");
  await api.submitGeneration(
    { ...baseOptions, model, duration: 6, cameraMotion: "zoom_in", sourceVideoUrl: "https://example.com/source.mp4" },
    key,
    new AbortController().signal,
    () => {},
  );
});
test("video models send multiple reference images in the original order", async (t) => {
  const names = ["front.png", "back.png"];
  const referenceImages = names.map((name) =>
    new File(["image"], name, { type: "image/png" }),
  );
  const uploads = [];
  let payload;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (String(url).endsWith("/v1/media/uploads")) {
      assert.equal(init.body.get("kind"), "image");
      const { name } = init.body.get("file");
      uploads.push(name);
      return json({ url: `https://example.com/${name}` });
    }
    assert.equal(url, "https://llm.aigokey.com/v1/videos");
    payload = JSON.parse(init.body);
    return json({ id: "video-task", status: "queued" });
  });
  for (const [id, field] of [
    ["seedance2.0 coke", "image_urls"],
    ["grok-imagine-video-1.5", "images"],
    ["muse-video", "images"],
  ]) {
    uploads.length = 0;
    await api.submitGeneration(
      { ...baseOptions, model: api.describeModel(id), referenceImages },
      key,
      new AbortController().signal,
      () => {},
    );
    assert.deepEqual(uploads, names);
    assert.deepEqual(payload[field], names.map((name) => `https://example.com/${name}`));
    assert.equal(payload.first_frame, undefined);
  }
  uploads.length = 0;
  await assert.rejects(api.submitGeneration(
    { ...baseOptions, model: api.describeModel("muse-video"), referenceImages: Array(5).fill(referenceImages[0]) },
    key,
    new AbortController().signal,
    () => {},
  ), /最多支持 4 张参考图/);
  assert.deepEqual(uploads, []);
});
test("video protocols use their own verified payload and query paths", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const { Authorization, ...clientHeaders } = init.headers;
    assert.equal(Authorization, `Bearer ${key}`);
    assert.equal(clientHeaders["x-goog-api-key"], undefined);
    calls.push([url, init.body && JSON.parse(init.body)]);
    if (String(url).endsWith("/v1/videos"))
      return json({ id: "video-task", task_id: "video-task", status: "queued" });
    return json({ id: "video-task", status: "in_progress" });
  });
  for (const name of ["grok-imagine-video", "seedance2.0 coke", "muse-video-30s"]) {
    const model = api.describeModel(name);
    const result = await api.submitGeneration(
      { ...baseOptions, model },
      key,
      new AbortController().signal,
      () => {},
    );
    const id = api.taskId(result, model.protocol);
    assert.equal(id, "video-task");
    await api.pollTask(id, model.protocol, key, new AbortController().signal);
  }
  assert.deepEqual(calls.map(([url]) => url), [
    "https://llm.aigokey.com/v1/videos",
    "https://llm.aigokey.com/v1/videos/video-task",
    "https://llm.aigokey.com/v1/videos",
    "https://llm.aigokey.com/v1/videos/video-task",
    "https://llm.aigokey.com/v1/videos",
    "https://llm.aigokey.com/v1/videos/video-task",
  ]);
  assert.equal(calls[0][1].duration, 6);
  assert.equal(calls[0][1].size, "720p");
  assert.equal(calls[2][1].model, "seedance2.0 coke");
  assert.equal(calls[2][1].seconds, 6);
  assert.equal(calls[2][1].resolution, "720p");
  assert.equal(calls[4][1].model, "muse-video-30s");
  assert.equal(calls[4][1].seconds, "30");
});
test("streaming preserves fragmented frames and only completes on final output", async (t) => {
  const frames =
    'data: {"type":"image_generation.partial_image","b64_json":"YWJj"}\r\n\r\ndata: {"type":"image_generation.completed","b64_json":"ZGVm"}\n\ndata: [DONE]\n\n';
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            for (const byte of new TextEncoder().encode(frames))
              controller.enqueue(new Uint8Array([byte]));
            controller.close();
          },
        }),
        { headers: { "Content-Type": "text/event-stream" } },
      ),
  );
  const previews = [];
  const result = await api.submitGeneration(
    { ...baseOptions, stream: true },
    key,
    new AbortController().signal,
    (value) => previews.push(value),
  );
  assert.deepEqual(previews, ["data:image/png;base64,YWJj"]);
  assert.deepEqual(api.mediaUrls(result, "image"), [
    "data:image/png;base64,ZGVm",
  ]);
});
test("an ambiguous failed submission never retries POST", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("network disconnected");
  });
  await assert.rejects(
    api.submitGeneration(
      baseOptions,
      key,
      new AbortController().signal,
      () => {},
    ),
    /不要重复生成/,
  );
  assert.equal(mock.mock.callCount(), 1);
});
test("media downloads do not carry the API key", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    assert.equal(init.headers, undefined);
    assert.equal(init.credentials, "omit");
    return new Response(new Blob(["test"], { type: "image/png" }));
  });
  assert.equal(
    (await api.cacheMedia("https://example.com/result.png")).type,
    "image/png",
  );
});
test("protected video content uses only the fixed gateway task path", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://llm.aigokey.com/v1/videos/task-123/content");
    assert.equal(init.headers.Authorization, `Bearer ${key}`);
    return new Response(new Blob(["video"], { type: "video/mp4" }));
  });
  assert.equal((await api.videoContent("task-123", key)).type, "video/mp4");
  assert.equal(
    api.safeMediaUrl("/v1/videos/task-123/content"),
    `${api.API_BASE}/videos/task-123/content`,
  );
  assert.equal(api.safeMediaUrl("/v1/videos/../../evil/content"), undefined);
});
test("video content normalizes gateway binary MIME for browser playback", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        new Blob(["mp4 bytes"], { type: "application/octet-stream" }),
      ),
  );
  const blob = await api.videoContent("task-binary", key);
  assert.equal(blob.type, "video/mp4");
});
