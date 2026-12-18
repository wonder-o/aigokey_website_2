# WAN 视频生成 API（OpenAI 兼容）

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

首尾帧（`first_frame` / `last_frame`）与参考素材（`reference_*`、`file`、`link`）互斥。使用音频参考时，至少搭配一张参考图或一段参考视频。

## 提交任务

### 文生视频
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "wan3.0-video",
    "prompt": "一只金毛寻回犬在金色秋叶中奔跑，电影感慢镜头，阳光穿透树林",
    "resolution": "1080P",
    "ratio": "16:9",
    "duration": 5
  }'
```

### 图生视频（首帧 / 首尾帧）

1 张图 → 首帧；2 张图 → 首尾帧。也可显式 `{ "url", "role" }`（`role` 可写为 `type`）。

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "wan3.0-video",
    "prompt": "镜头缓慢推进，人物自然转身，光影连贯",
    "images": [
      { "url": "https://example.com/first.png", "role": "first_frame" },
      { "url": "https://example.com/last.png", "role": "last_frame" }
    ],
    "resolution": "720P",
    "duration": 5
  }'
```

### 多图参考生视频

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "wan3.0-video",
    "prompt": "参考图一角色外形与图二街景，平稳跟拍，角色自然行走",
    "images": [
      { "url": "https://example.com/character.png", "role": "reference_image" },
      { "url": "https://example.com/street.png", "role": "reference_image" }
    ],
    "resolution": "1080P",
    "ratio": "16:9",
    "duration": 5
  }'
```

### 图 + 视频 + 音频多模态参考

至少需一张参考图或一段参考视频；**不可仅传音频**。

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "wan3.0-video",
    "prompt": "角色动作跟随参考视频，口型与参考音频一致",
    "images": [
      { "url": "https://example.com/character.png", "role": "reference_image" }
    ],
    "videos": ["https://example.com/motion_ref.mp4"],
    "audios": ["https://example.com/voice_ref.mp3"],
    "resolution": "1080P",
    "duration": 5
  }'
```

### 文件 / 网页链接参考

`files`、`links` 为 OpenAI 扁平扩展字段；默认映射为 `file`、`link` role。

```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "wan3.0-video",
    "prompt": "根据参考文档与产品页内容生成讲解视频",
    "files": ["https://example.com/brief.pdf"],
    "links": ["https://example.com/product-page"],
    "resolution": "1080P",
    "ratio": "16:9",
    "duration": 5
  }'
```

## 支持分辨率

| 模型 ID | `resolution` 可选值 |
| --- | --- |
| `wan3.0-video` | `480P`、`720P`、`1080P` |
| `wan3.0-video-prime` | `480P`、`720P`、`1080P` |


## 请求参数

| 参数 | 类型 | 必填 | 说明 |
| :--- | :--- | :---: | :--- |
| `model` | `string` | 是 | 如 `wan3.0-video` |
| `prompt` | `string` | 是 | 文本描述 |
| `images` / `image_urls` | `array` | 否 | 见下方「媒体格式」与 role 表 |
| `videos` | `array` | 否 | 参考视频；默认 role `reference_video` |
| `audios` | `array` | 否 | 参考音频；默认 role `reference_audio`；不可单独作为唯一参考 |
| `files` | `array` | 否 | 参考文件 URL；默认 role `file` |
| `links` | `array` | 否 | 参考网页 URL；默认 role `link` |
| `resolution` / `size` | `string` | 否 | `wan3.0-video`、`wan3.0-video-prime` 均支持 `480P` / `720P` / `1080P`（`size` 自动转大写） |
| `ratio` | `string` | 否 | 宽高比：`16:9` / `9:16` / `1:1` / `4:3` / `3:4` |
| `duration` | `integer` | 否 | 时长（整数秒，如 `5`、`10`，默认 `5`） |

**媒体格式**（各 `images` / `videos` / `audios` / `files` / `links` 通用）：

- 纯 URL 字符串：`"https://..."`  
- 带 role 对象：`{ "url": "https://...", "role": "reference_image" }`（`role` 可写为 `type`）

**`images` 数量默认 role**（未显式指定时）：

| 张数 | 默认 role |
| :--- | :--- |
| 1 | `first_frame` |
| 2 | `first_frame` + `last_frame` |
| 3+ | 全部 `reference_image` |

**全部 role 取值**：

| role | 来源字段 | 说明 |
| :--- | :--- | :--- |
| `first_frame` | `images` / `image_urls` | 首帧 |
| `last_frame` | `images` / `image_urls` | 尾帧 |
| `reference_image` | `images` / `image_urls` | 参考图 |
| `reference_video` | `videos` | 参考视频（万相默认） |
| `reference_audio` | `audios` | 参考音频 |
| `file` | `files` | 参考文件 |
| `link` | `links` | 参考网页 |

## 查询任务

提交后使用返回的任务 ID 查询进度。

```bash
curl -X GET https://llm.aigokey.com/v1/videos/video_task_001 \
  -H "Authorization: Bearer sk-your_token_here"
```

## 响应结构

**提交**：

```json
{
  "id": "video_task_001",
  "task_id": "video_task_001",
  "status": "pending"
}
```

**完成**：

```json
{
  "id": "video_task_001",
  "status": "completed",
  "data": [{ "url": "https://example.com/output/wan_video.mp4" }]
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
