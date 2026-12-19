# MiniMax 视频生成 API（OpenAI 兼容）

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

## 场景限制

首尾帧图生（`first_frame` / `last_frame`）与参考生（`reference_image` / `reference_video` / `reference_audio`）互斥。音频参考须搭配至少一张参考图或一段参考视频。

文生视频须传入非 `adaptive` 的 `ratio`。图生视频比例由输入图决定，参考生默认比例为 `adaptive`。所有请求均应显式传入 `resolution` 与 `duration`。

## 提交任务

### 文生视频
文生场景 `ratio` 必填且不能为 `adaptive`。

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "MiniMax-H3",
    "prompt": "史诗太空歌剧预告：女舰长独自站在观测窗前，舰队跃迁离去，舰桥震动，她被留在原地",
    "resolution": "2K",
    "ratio": "16:9",
    "duration": 5
  }'
```

### 图生视频（首帧 / 首尾帧）

1 张图默认首帧；2 张图默认首帧+尾帧。也可显式指定 `role`。

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "MiniMax-H3",
    "prompt": "镜头推向背景人物，拉面碗热气更浓，动作自然连贯",
    "images": [
      "https://example.com/first_frame.png",
      "https://example.com/last_frame.png"
    ],
    "resolution": "2K",
    "duration": 5
  }'
```

显式角色示例：

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "MiniMax-H3",
    "prompt": "人物缓缓转身微笑，镜头轻微推进",
    "images": [
      { "url": "https://example.com/first_frame.png", "role": "first_frame" },
      { "url": "https://example.com/last_frame.png", "role": "last_frame" }
    ],
    "resolution": "720p",
    "duration": 6
  }'
```

### 多图参考生视频

使用 `role: "reference_image"`（可用 `type` 等价字段）。参考生场景不可再传首尾帧。

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "MiniMax-H3",
    "prompt": "参考图一角色外形与图二咖啡馆场景，平稳摇臂运镜，角色端咖啡入座",
    "images": [
      { "url": "https://example.com/character.png", "role": "reference_image" },
      { "url": "https://example.com/cafe.png", "role": "reference_image" }
    ],
    "resolution": "2K",
    "ratio": "16:9",
    "duration": 5
  }'
```

### 图 + 视频 + 音频多模态参考生

至少需一张参考图或一段参考视频；不可仅传音频。

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "MiniMax-H3",
    "prompt": "角色说：随风而行，活在当下。音色跟随参考音频，动作跟随参考视频",
    "images": [
      { "url": "https://example.com/character.png", "role": "reference_image" }
    ],
    "videos": [
      "https://example.com/motion_ref.mp4"
    ],
    "audios": [
      "https://example.com/voice_ref.mp3"
    ],
    "resolution": "2K",
    "duration": 5
  }'
```

## 支持分辨率

| 模型 ID | `resolution` 可选值 |
| --- | --- |
| `MiniMax-H3` | `720p`、`1080p`、`2K`、`4k` |
| `MiniMax-H3-Max` | `540p`、`720p`、`1080p`、`2K`、`4k` |


## 请求参数

| 参数名 | 类型 | 必填 | 默认值 | 描述与限制 |
| :--- | :--- | :--- | :--- | :--- |
| `model` | `string` | **是** | - | 视频模型，如 `MiniMax-H3`，以平台实际可用模型名为准。 |
| `prompt` | `string` | 是 | - | 文本描述。 |
| `images` / `image_urls` | `array` | 否 | - | 图片 URL 或 `{url, role}`。默认：1 张→`first_frame`，2 张→首尾帧，3+→`reference_image`。角色可用 `first_frame`/`last_frame`/`reference_image`（`type` 等价）。参考图最多 9 张。 |
| `videos` | `array` | 否 | - | 参考视频 URL 或对象；默认 `role=reference_video`，最多 3 段，单段约 2–15s，总时长 ≤15s。 |
| `audios` | `array` | 否 | - | 参考音频；默认 `role=reference_audio`，最多 3 段；不可单独作为唯一参考。 |
| `resolution` | `string` | **是*** | - | `MiniMax-H3` 支持 `720p`、`1080p`、`2K`、`4k`；`MiniMax-H3-Max` 支持 `540p`、`720p`、`1080p`、`2K`、`4k`。 |
| `duration` | `integer` | **是*** | - | 生成秒数，可选 `4`–`15`。 |
| `ratio` | `string` | 条件 | - | 文生必填且非 `adaptive`：`21:9`/`16:9`/`4:3`/`1:1`/`3:4`/`9:16`。图生由输入图决定（`adaptive`）。参考生可选，默认 `adaptive`。 |
| `watermark` / `aigc_watermark` | `boolean` | 否 | `false` | `true` 加水印 / `false` 不加水印（二者等价）。 |
| `callback_url` | `string` | 否 | - | 任务状态回调地址。 |

\* `resolution` / `duration` 请显式传入。

## 查询任务

提交后使用返回的任务 ID 查询进度。

```bash
curl -X GET https://llm.aigokey.com/v1/videos/video_task_minimax_001 \
  -H "Authorization: Bearer sk-your_token_here"
```

## 响应结构

* **提交任务响应**：
```json
{
  "id": "video_task_minimax_001",
  "task_id": "video_task_minimax_001",
  "status": "pending",
  "message": "Task submitted successfully"
}
```

* **查询结果响应（已完成）**：
```json
{
  "id": "video_task_minimax_001",
  "task_id": "video_task_minimax_001",
  "status": "completed",
  "data": [
    {
      "url": "https://example.com/output/minimax_h3.mp4"
    }
  ]
}
```

任务完成后从 `data[0].url` 获取视频地址。

## 错误处理

| HTTP 状态或任务状态 | 含义 |
| --- | --- |
| `400` | 参数非法、内容风控或版权拦截 |
| `402` | 账户余额不足 |
| `403` | 令牌、IP 或模型权限受限 |
| `429` | 令牌 RPS/RPM 限频，或低余额账户的在途任务过多 |
| HTTP `200` 且 `status` 为 `failed` | 异步任务业务失败 |

轮询时需检查任务状态。HTTP `200` 时仍可能出现任务失败。HTTP 响应码与控制台调用日志的 `status_code` 一致，可按 `log_id` 追溯。
