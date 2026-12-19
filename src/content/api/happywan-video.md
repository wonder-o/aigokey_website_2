# HappyWan 视频生成 API（OpenAI 兼容）

## 接口与鉴权

Base URL 为 `https://llm.aigokey.com`。使用 Bearer Token 鉴权，JSON 请求须携带 `Content-Type: application/json`。

| 操作 | 方法 | 路径 |
| --- | --- | --- |
| 提交任务 | POST | `/v1/videos` |
| 查询任务 | GET | `/v1/videos/{task_id}` |

模型 ID 沿用原文示例，调用时以平台实际可用模型 ID 为准。

```http
Authorization: Bearer sk-your_token
Content-Type: application/json
```

## 模型与场景限制

模型可选 `happywan`（标准版）或 `happywan-prime`（优速版）。支持文生视频、首尾帧、多模态参考、编辑与延长。

- 首尾帧与 `reference_*` 参考素材互斥。
- 传入视频、音频或 `reference_task_type` 为 `reference` / `edit` / `extend` 时，单张图片自动映射为 `reference_image`。
- 默认 `1080P`、智能时长 `-1`、比例 `adaptive`、生成音频，输出格式为 `mp4`。
- 单次最多传入 50 张图片、10 段视频、10 段音频。

## 提交任务

### 文生视频
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "happywan-prime",
    "prompt": "一只小猫在月光下的屋顶上奔跑，城市霓虹在远处闪烁，电影级运镜",
    "resolution": "1080P", "ratio": "16:9", "duration": 5, "audio": true
  }'
```

### 首尾帧图生视频（支持返回尾帧）
> 1 张纯 URL 默认 `first_frame`，2+ 张默认 `reference_image`；首尾帧需显式传 `role`。

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "happywan-prime",
    "prompt": "镜头从清晨花海缓缓推近至山顶日落云海，光影自然过渡",
    "images": [
      { "url": "https://example.com/first.png", "role": "first_frame" },
      { "url": "https://example.com/last.png", "role": "last_frame" }
    ],
    "resolution": "1080P", "ratio": "adaptive", "duration": 5, "return_last_frame": true
  }'
```

### 多模态参考（图 + 视频 + 音频）
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "happywan-prime",
    "prompt": "参考视频1动作与图1人物、图2背景，配合音频1节奏生成自然交互镜头",
    "reference_task_type": "reference",
    "images": [{ "url": "https://example.com/char.png", "role": "reference_image" }, { "url": "https://example.com/scene.png", "role": "reference_image" }],
    "videos": ["https://example.com/motion.mp4"],
    "audios": ["https://example.com/voice.mp3"],
    "resolution": "1080P", "ratio": "adaptive", "duration": -1
  }'
```

### 视频编辑与延长
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "happywan-prime",
    "prompt": "将视频1画面转为定格黏土风格，保留人物动作与背景原声",
    "reference_task_type": "edit",
    "videos": ["https://example.com/source.mp4"],
    "resolution": "1080P", "ratio": "adaptive", "duration": -1
  }'
```
> **视频延长**：将 `reference_task_type` 改为 `"extend"`，保持 `ratio: "adaptive"` 且仅传 `videos`。

## 支持分辨率

| 模型 ID | `resolution` 可选值 |
| --- | --- |
| `happywan` | `480P`、`720P`、`1080P` |
| `happywan-prime` | `480P`、`720P`、`1080P` |

## 请求参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `model` | `string` | **是** | - | `happywan`（标准）或 `happywan-prime`（优速） |
| `prompt` | `string` | 否 | - | 文本描述（无 `media` 时必填） |
| `images` / `image_urls` | `array` | 否 | - | URL 或 `{url, role}` 数组（≤ 50；1 张默认 `first_frame`，2+ 张默认 `reference_image`） |
| `videos` / `audios` | `array` | 否 | - | 参考视频 / 音频 URL（各 ≤ 10，默认 `reference_video` / `reference_audio`） |
| `reference_task_type` | `string` | 否 | `"auto"` | `auto`、`reference`、`edit`（须 `duration=-1`, `ratio="adaptive"`）、`extend`（须 `ratio="adaptive"`，仅 `videos`） |
| `resolution` / `size` | `string` | 否 | `"1080P"` | `happywan`、`happywan-prime` 均支持 `480P`、`720P`、`1080P` |
| `ratio` | `string` | 否 | `"adaptive"` | `adaptive`、`16:9`、`9:16`、`4:3`、`3:4`、`1:1`、`21:9` |
| `duration` | `integer` | 否 | `-1` | `-1`（智能时长）或 `2`–`45` 整数秒 |
| `audio` / `generate_audio` | `boolean` | 否 | `true` | `true` 生成音轨 / `false` 静音（开关同价） |
| `output_format` | `string` | 否 | `"mp4"` | `mp4` 或 `mov` |
| `return_last_frame` | `boolean` | 否 | `false` | `true` 返回尾帧 JPEG 直链 / `false` 不返回 |
| `watermark` | `boolean` | 否 | `false` | `true` 加水印，`false` 不加水印 |
| `seed` | `integer` | 否 | 未说明 | 随机种子整数 |

原文将 `prompt` 标为无 `media` 时必填，但未给出 `media` 的结构定义。本文请求示例均显式提供 `prompt`。

## 查询任务

提交后使用返回的任务 ID 查询进度。

```bash
curl -X GET https://llm.aigokey.com/v1/videos/video_task_001 \
  -H "Authorization: Bearer sk-your_token_here"
```

## 响应说明

原文未提供提交任务及查询结果的响应 JSON 示例，响应字段以接口实际返回为准。

## 错误处理

| HTTP 状态或任务状态 | 含义 |
| --- | --- |
| `400` | 参数非法、内容风控或版权拦截 |
| `402` | 账户余额不足 |
| `403` | 令牌、IP 或模型权限受限 |
| `429` | 令牌 RPS/RPM 限频，或低余额账户的在途任务过多 |
| HTTP `200` 且 `status` 为 `failed` | 异步任务业务失败 |

轮询时需检查任务状态。HTTP `200` 时仍可能出现任务失败。HTTP 响应码与控制台调用日志的 `status_code` 一致，可按 `log_id` 追溯。
