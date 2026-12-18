# Kling 视频生成 API（OpenAI 兼容）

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

## 提交任务

### 经典文生视频
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "kling-v3-omni",
    "prompt": "繁华都市霓虹灯下的雨夜，一个打着雨伞的行人在积水的路面上缓慢行走，写实电影风格，光影斑驳",
    "negative_prompt": "画面模糊，低画质，崩坏肢体，水印",
    "resolution": "1080p",
    "ratio": "16:9",
    "duration": 5
  }'
```

### 经典图生视频 (首尾帧控制)
传入 2 张图片 URL：第一张为首帧、第二张为尾帧，生成两者之间的平滑过渡。
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "kling-v3-omni",
    "prompt": "画面由第一张图片的人物微笑平滑过渡到第二张图片的惊讶表情，动作写实自然",
    "images": [
      "https://example.com/smile_face.png",
      "https://example.com/surprised_face.png"
    ],
    "duration": 5
  }'
```

### 多图融合参考 (Kling-v3-omni 独有)
`kling-v3-omni` 支持多图参考。可用对象形式为每张图指定 `role`（如 `first_frame`、`reference_image`）。
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "kling-v3-omni",
    "prompt": "参考图片一中的女主角和图片二的复古咖啡馆场景，绘制一段平稳摇臂运镜的画面",
    "images": [
      {
        "url": "https://example.com/character.png",
        "role": "first_frame"
      },
      {
        "url": "https://example.com/coffee_shop.png",
        "role": "reference_image"
      }
    ],
    "duration": 5
  }'
```

### 图像参考 + 视频参考多模态混合生成 (Kling-v3-omni 独有)
可同时传入图片与视频作为参考。使用 `role`（或等价的 `type`）可更精确指定图片用途。
```bash
curl -X POST https://llm.aigokey.com/v1/videos \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "kling-v3-omni",
    "prompt": "图一中的人物作为主角，完美复刻视频二中的太极招式动作，动作流畅，画风高清写实",
    "images": [
      {
        "url": "https://example.com/my_character.png",
        "role": "reference_image"
      }
    ],
    "videos": [
      "https://example.com/taichi_motion.mp4"
    ],
    "duration": 5
  }'
```

## 支持分辨率

| 模型 ID | `resolution` 可选值 |
| --- | --- |
| `kling4.0` | `720p`、`1080p`、`4k` |


## 请求参数

| OpenAI 兼容参数名 | 类型 | 必填 | 默认值 | 描述与限制 |
| :--- | :--- | :--- | :--- | :--- |
| `model` | `string` | **是** | - | 视频生成模型名，传入 `kling-v3-omni`。 |
| `prompt` | `string` | **是** | - | 画面动作描述，字数上限 2000 字符。 |
| `negative_prompt` | `string` | 否 | - | 负向提示词，用于规避不需要的画面元素或质量缺陷。 |
| `images` / `image_urls` | `array` | 否 | - | 图片参考链接/对象数组。默认：1 张为首帧，2 张为首尾帧。对象可指定 `role` 或 `type`：首帧 `"first_frame"`；中间帧 `"middle_frame"`；尾帧 `"last_frame"`；参考图 `"refer_image"`。 |
| `videos` | `array` | 否 | - | **（v3-omni 独有）** 视频参考链接/对象数组。 |
| `resolution` | `string` | 否 | `"720p"`（`kling-v3-omni` 原文） | 价格表中 `kling4.0` 支持 `720p`、`1080p`、`4k`；`kling-v3-omni` 的分辨率以其实际接口为准。 |
| `ratio` | `string` | 否 | `"16:9"` | 视频比例。可选 `"16:9"`、`"9:16"`、`"1:1"`。 |
| `duration` | `integer` | 否 | `5` | 生成时长（整数秒，可选 `3`–`15`，常用 `5`、`10`）。 |
| `generate_audio` | `boolean` | 否 | `false` | `true` 生成配套音效 / `false` 静音。 |
| `camera_control` | `object` | 否 | - | 镜头控制。可含 `pan`、`tilt`、`zoom`、`roll` 等。 |

原文请求示例使用 `reference_image`，参数表使用 `refer_image`，两处拼写存在差异。本文保留原文记录，参考图角色值需以实际接口支持为准。

## 查询任务

提交后使用返回的任务 ID 查询进度。

```bash
curl -X GET https://llm.aigokey.com/v1/videos/video_task_xyz789 \
  -H "Authorization: Bearer sk-your_token_here"
```

## 响应结构

* **提交任务响应**：
```json
{
  "id": "video_task_xyz789",
  "task_id": "video_task_xyz789",
  "status": "pending",
  "message": "Task submitted successfully"
}
```

* **查询结果响应（已完成）**：
```json
{
  "id": "video_task_xyz789",
  "task_id": "video_task_xyz789",
  "status": "completed",
  "data": [
    {
      "url": "https://example.com/output/generated_video.mp4"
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
