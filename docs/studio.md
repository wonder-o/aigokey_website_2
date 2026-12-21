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

### Studio 功能大语言模型配置

项目根目录的 `studio.llm.config.mjs` 用于配置 Studio 功能调用的大语言模型。首次检出项目时，将 `studio.llm.config.example.mjs` 复制为该文件。

| 字段 | 用途 | 环境变量 |
| --- | --- | --- |
| `baseUrl` | OpenAI 兼容服务的 Base URL，默认 `https://llm.aigokey.com/v1` | `STUDIO_LLM_BASE_URL` |
| `apiKey` | 该服务的大语言模型 API Key | `STUDIO_LLM_API_KEY` |
| `modelId` | 当前 Key 可用的大语言模型 ID | `STUDIO_LLM_MODEL_ID` |

可以直接填写文件中的字符串，也可以设置上述环境变量。环境变量优先，Base URL 填写到版本路径，例如 `/v1`。API Key 和模型 ID 需要填写为服务实际提供的值。

服装视觉通过同源的 `/studio-api/_fashion-ai/` 接口识别商品、规划图片、检查成图和整理修改要求。模型须支持 Chat Completions 的多图输入和 JSON 输出。实际配置只由服务端读取，不打包到前端。用户连接的图片 Key 用于验证 AI 访问资格和提交图片生成，分析请求由服务端配置的模型执行。分析上传的是缩小后的副本，商品原图用于图片生成。

服装 Vlog 的制作区提供“AI 自动识别并策划”。用户在连接 API Key 对话框中填写独立的大语言模型 Key 后，浏览器会通过与图片、视频相同的 `https://llm.aigokey.com/v1` Base URL 直接请求 `/v1/models` 和 `/v1/chat/completions`。上传服装照片后，模型会识别可见服装特征，根据店铺偏好和视频模板库规划镜头、时长、画幅和参考图用途，并生成视频提示词与发布文案。视频生成继续使用独立的视频 API Key。大语言模型 Key 只在用户选择“记住”时写入当前浏览器的 localStorage，未放入构建文件或服务端配置。

本地可用 `npm run dev`，生产环境可用 `npm run studio`。官网部署时浏览器直接请求固定网关域名，localhost 和 127.0.0.1 开发环境继续通过同源 `/studio-api` 转发。服装视觉的其他服务端 AI 能力仍使用 `/studio-api/_fashion-ai/*` 路由。

商品照片、已保存的方案和待制作任务存于当前浏览器。任务按顺序提交，暂停仅停止后续新提交。刷新后可继续待制作任务，状态待确认的任务应先在控制台核实。清空创作历史与移除商品档案分别操作。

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

- 密钥窗口提供“图片 Key”和“视频 Key”两个独立标签页，输入草稿、连接状态、错误提示和记住选项各自保留。连接成功后自动切换到对应创作模式，错误提示同时显示实际请求接口。断开只影响当前密钥标签。默认只存在页面内存；用户勾选“记住”才写入各自的 localStorage 项，断开时只移除对应项。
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
