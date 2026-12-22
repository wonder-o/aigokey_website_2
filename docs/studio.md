# AIGOKEY Studio

独立页面：`/studio/`。使用现有 Vue 3 / Vite 工程，不加载官网导航和页脚。

## 运行

需要 Node.js 22 或更新版本。

```sh
npm install
npm run dev
# 打开 http://localhost:5173/studio/
```

使用生产构建独立启动：

```sh
npm run build
npm run studio
# 打开 http://127.0.0.1:4173/studio/
```

`STUDIO_PORT` 可以修改独立服务端口。默认绑定本机 `127.0.0.1`；对外部署时在该服务前配置 HTTPS 反向代理。

## 网关与部署

### 服装创作

- 服装 Vlog 位于 `/studio/`。上传一张或多张清晰的衣服照片，选择上身试穿、走秀展示、对镜穿搭或衣架挂拍。生成时会自动将所选场景示例图中的模特作为第一张模特参考图，用户上传的照片作为后续服装参考图，视频模型会预留 1 张参考图名额给场景模特。第 3 步选择 10、20、30、40、50 或 60 秒，系统自动选用对应的 Muse 视频模型。第 4 步可选填补充提示词，描述动作、运镜或光线，留空也可直接生成。连接视频 Key 后，点击生成展示视频。完成后可下载视频或将当前画面保存为封面。
- 服装视觉位于 `/studio/fashion/`。同一款服装可上传一张或多张照片，再选择城市街拍、时尚棚拍、午后咖啡店或户外度假。第 3 步可选择 1:1、4:5、2:3、3:4、3:2、5:4、16:9 或 9:16 图片比例，默认使用 2K 质量并按比例映射 2K 尺寸，第 4 步可选填补充提示词，描述模特、搭配或画面细节，留空也可直接生成。比例会保存到历史记录，复用作品时会恢复。补充内容与预设指令一起提交。使用图片 Key，每次生成一张场景图。
- 两个模块共享当前页面的上传照片，支持多选、拖入多张、继续追加与逐张移除。每张照片限 JPG / PNG / WebP，大小不超过 20 MB。生成时按当前顺序提交全部照片，视频模型超出参考图张数上限时会提示调整。刷新后需重新上传。仅在点击生成后才提交照片。预设指令在本地组合，示例图片和视频仅供预览。无需配置或填写语言模型密钥。旧版本保存在浏览器中的独立语言模型密钥会在进入 Studio 时移除。
- 通过创作历史可查看和下载之前的作品。旧版商品档案、策划草稿和制作队列不再加载，也不会自动提交。

服装 Vlog 第 2 步保留四种快捷拍法。点击“更多场景”，可在女装、男装、女童装、男童装中选择，每类 30 个场景。选择后会应用对应的环境、人物动作和运镜，生成竖屏视频。从创作历史再次制作时会恢复场景与补充提示词。

Vlog 的场景示例由 agk2img 单独生成。将原图放入 `output/imagegen/vlog-scenes/` 后，运行 `node scripts/build-fashion-scene-assets.mjs --vlog` 可生成网页用的 WebP。添加示例视频时，在 `src/data/studio-vlog-scenes.ts` 的 `videos` 中用场景键（如 `women-boulevard`）填写视频地址。图片保留为视频封面，未配置视频或播放失败时显示图片。

服装视觉固定使用 `gpt-image-2.6-sunburst`。当前图片 Key 需具备该模型权限，模型不可用时页面会提示更换 Key。

服装视觉保留四个快捷场景，点击“更多场景”可打开分类场景库。女装、男装、女童装、男童装各提供 30 个场景，共 120 个。每个场景均配有 agk2img 独立生成的示例图片，使用与面板快捷场景相同的图片加文案卡片、选中边框和勾选标记。点击场景即应用，右侧显示对应示例，生成指令包含模特类别、环境与光线要求。示例不作为用户生成时的参考图。历史复用会恢复场景与补充提示词，原有快捷场景记录仍可使用。

场景图片存放在 `public/assets/studio/scenes/`，按场景 ID 命名。agk2img 原始 PNG、批量任务清单与记录保存在本地 `output/imagegen/fashion-scenes/`。`node scripts/build-fashion-scene-assets.mjs` 可将已生成的原图转换为网页使用的 WebP，并输出图片尺寸、摘要和分类总览供检查。该脚本只处理本地图片，不会提交生图请求。

### 图片与视频网关

Base URL 固定为 `https://llm.aigokey.com/v1`，用户只需在页面中填写 Key。官网部署时浏览器直接请求固定网关域名；本地 `localhost` / `127.0.0.1` 运行时通过同源 `/studio-api` 转发，避免本地 Origin 被网关跨域策略拦截。图片、视频及 Gemini 兼容调用统一使用 `Authorization: Bearer <Key>`；不带官网 Cookie，不使用 `x-goog-api-key`。Sub2API 仅允许 `https://www.aigokey.com`、`https://www.aigokey.cn`、`https://www.aigokey.cc` 三个精确 Origin，禁止通配来源。生成请求不自动重试、不自动回退为另一个 POST。

## 支持的接口

模型 ID 来自当前 Key 的 `GET /v1/models`，并按模型名前缀识别协议。Studio 支持以下图片模型族：

| 模型族                 | 文生图                                      | 图生图                                         |
| ---------------------- | ------------------------------------------- | ---------------------------------------------- |
| GPT Image 2/2.5/2.6    | `POST /v1/images/generations`               | `POST /v1/images/edits`，JSON Data URL 输入     |
| Grok Imagine Image     | `POST /v1/images/generations`               | `POST /v1/images/edits`，先上传参考图再传 URL   |
| Gemini / Nano Banana   | Gemini `generateContent`，图片 Base64 输出 | Gemini `generateContent`，inline image 输入    |

视频模型族均使用 PandaTK 文档对应的统一视频任务协议：

| 模型族                  | 创建             | 查询                      | 结果下载                            |
| ----------------------- | ---------------- | ------------------------- | ----------------------------------- |
| Grok Video / 1.5       | `POST /v1/videos` | `GET /v1/videos/{id}`     | `GET /v1/videos/{id}/content`       |
| Seedance 2.0 / 2.5     | `POST /v1/videos` | `GET /v1/videos/{id}`     | `GET /v1/videos/{id}/content`       |
| Muse Video 1–60s       | `POST /v1/videos` | `GET /v1/videos/{id}`     | `GET /v1/videos/{id}/content`       |

GPT Image 支持 URL / Base64 结果解析，以及按模型选项提交 PNG、JPEG、WebP、GIF、SVG 或 PDF；GIF 帧参数只在选择 GIF 时发送。Seedance 的本地参考图及 coke 型号音频先经 `/v1/media/uploads` 上传，再将 URL 放入 `image_urls` / `audio_urls`；Canopus 不发送音频参考。Muse 使用字符串 `seconds`、`aspect_ratio`、可选 `camera_motion`、首帧 URL/Data URL 和源视频 URL；Grok Video 1.5 的参考图作为 `images` URL 数组上传。支持参数和模型权限以当前 Key 所属分组为准。Studio 不自动重试生成请求；费用按实际计费。

API 参考来源为 AIGOKEY API 文档内的 GPT Image、香蕉模型、Grok 图片与视频、Seedance、Muse 协议说明。

## 密钥与历史

- 服装模块只显示当前所需的图片或视频 Key。通用创作页可同时管理两种 Key。默认仅在页面内存保存，勾选“记住”才写入浏览器，断开连接只移除对应的 Key。
- 任务记录、提示词、参数、密钥 SHA-256 指纹及可下载的媒体 Blob 存入 IndexedDB。历史记录不含 Key。
- 重新连接同一 Key 会恢复未完成任务的 GET 查询。网络故障、暂停查询和关闭页面不会取消服务端任务，也不会重新提交生成。
- 流式 GPT Image 和 Gemini 官方同步生成无法在关闭页面后恢复连接；丢失回执会标记“状态待确认”，提示用户先到控制台确认。
- 外部媒体下载不携带 Key。完成的视频通过固定网关的 `/v1/videos/{id}/content` 鉴权下载，缓存为本地 Blob。图片、GIF 与矢量文件按响应 MIME 缓存；PDF 使用内嵌文档预览。外部素材限制跨域下载时保留远程链接并提醒及时下载。
- “清空”需确认，并在提交/查询期间禁用。清空只影响当前浏览器。

## 验证

```sh
npm run test:studio
npm run build
```

自动检查协议请求、SSE 分片、模型过滤、错误处理、不重复提交和转发边界；浏览器检查覆盖连接、无可用模型、参考图、生成与下载、视频任务恢复和手机布局。模拟接口不产生实际生成费用；未使用真实用户 Key 进行计费生成。
