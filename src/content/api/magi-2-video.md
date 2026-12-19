# MAGI-2 视频生成 API（OpenAI 兼容）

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

## 场景与素材限制

- 模型 ID 为 `magi-2`，分辨率固定为 `1080p`，时长支持 4–30 整数秒，默认 5 秒，默认生成音频。
- 参考素材须为公网 `https://` 直链，图片最多 10 张，视频最多 5 段且总长不超过 30 秒，音频最多 5 段且总长不超过 30 秒。
- 单张图片默认作为首帧。首尾帧需显式指定 `first_frame` / `last_frame`，2 张及以上纯 URL 默认作为多图参考。
- 请求禁止携带 `watermark` 字段。任务成功后返回的视频直链可直接访问，无需鉴权。

## 提交任务

### 文生视频
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "magi-2",
    "prompt": "雨夜赛博朋克街头，霓虹倒映在潮湿路面，镜头缓推，伴随细雨与远处车流声",
    "duration": 5,
    "ratio": "16:9",
    "resolution": "1080p",
    "generate_audio": true
  }'
```

### 首帧 / 首尾帧图生视频
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "magi-2",
    "prompt": "画面从清晨雪山平滑过渡到金色日落云海，镜头缓升，风声渐起",
    "images": [
      { "url": "https://example.com/first_frame.png", "role": "first_frame" },
      { "url": "https://example.com/last_frame.png", "role": "last_frame" }
    ],
    "duration": 8,
    "ratio": "16:9"
  }'
```

### 多模态参考生视频（图片 / 视频 / 音频）
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "magi-2",
    "prompt": "保持参考图角色与参考视频运镜，在海边木栈道缓步前行，融合参考音频旋律",
    "images": ["https://example.com/char.png", "https://example.com/scene.png"],
    "videos": ["https://example.com/motion.mp4"],
    "audios": ["https://example.com/bgm.mp3"],
    "duration": 10,
    "ratio": "16:9"
  }'
```

## 支持分辨率

| 模型 ID | `resolution` 可选值 |
| --- | --- |
| `magi-2` | `1080p` |

## 请求参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `model` | `string` | **是** | - | 模型 ID，如 `magi-2`。 |
| `prompt` | `string` | **是** | - | 提示词文本（≤ 15,000 字符）。 |
| `images` / `image_urls` | `array` | 否 | - | 图片 URL 或 `{url, role}` 数组（≤ 10 张；单张默认首帧，可指定 `first_frame` / `last_frame` / `reference_image`，2+ 张纯 URL 默认多图参考）。 |
| `videos` | `array` | 否 | - | 参考视频 URL 列表（≤ 5 段，总长 ≤ 30s）。 |
| `audios` | `array` | 否 | - | 参考音频 URL 列表（≤ 5 段，总长 ≤ 30s）。 |
| `duration` | `integer` | 否 | `5` | 生成时长（秒），支持 `4`–`30` 整数。 |
| `ratio` | `string` | 否 | `"16:9"` | 比例：`"21:9"`、`"16:9"`、`"4:3"`、`"1:1"`、`"3:4"`、`"9:16"`。 |
| `resolution` | `string` | 否 | `"1080p"` | `magi-2` 仅支持 `1080p`，与上方模型分辨率表一致。 |
| `generate_audio` | `boolean` | 否 | `true` | `true` 生成音频 / `false` 静音。 |
| `enhance_prompt` | `boolean` | 否 | `false` | `true` 开启 / `false` 关闭提示词增强。 |
| `seed` | `integer` | 否 | `-1` | 随机种子（`-1` 随机，或 `0`–`4294967295`）。 |

## 查询任务

提交后使用返回的任务 ID 查询进度。

```bash
curl -X GET https://llm.aigokey.com/v1/videos/task_01jxyz1234567890 \
  -H "Authorization: Bearer sk-your_token_here"
```

## 查询完成响应

```json
{
  "id": "task_01jxyz1234567890",
  "object": "video.generation",
  "status": "completed",
  "created": 1796378400,
  "data": [{ "url": "https://cdn.example.com/videos/magi2_output.mp4" }]
}
```

任务完成后从 `data[0].url` 获取视频地址。原文未提供提交任务的响应 JSON 示例。

## 错误处理

| HTTP 状态或任务状态 | 含义 |
| --- | --- |
| `400` | 参数非法、内容风控或版权拦截 |
| `402` | 账户余额不足 |
| `403` | 令牌、IP 或模型权限受限 |
| `429` | 令牌 RPS/RPM 限频，或低余额账户的在途任务过多 |
| HTTP `200` 且 `status` 为 `failed` | 异步任务业务失败 |

轮询时需检查任务状态。HTTP `200` 时仍可能出现任务失败。HTTP 响应码与控制台调用日志的 `status_code` 一致，可按 `log_id` 追溯。
