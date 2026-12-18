# Seedance 视频生成 API（OpenAI 兼容）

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

## 模型与规格

| 模型别名 | 原文完整模型 ID | 时长 | 分辨率 | 参考素材上限 |
| --- | --- | --- | --- | --- |
| `doubao-seedance-2-5` | `doubao-seedance-2-5-260628` | 4–30 秒或 `-1` | `480p`、`720p`、`1080p`、`4k` | 图片 30 张、视频 10 段、音频 10 段 |
| `doubao-seedance-2-0` | `doubao-seedance-2-0-260128` | 4–15 秒或 `-1` | `480p`、`720p`、`1080p`、`4k` | 图片 9 张、视频 3 段、音频 3 段 |
| `doubao-seedance-2-0-fast` | `doubao-seedance-2-0-fast-260128` | 4–15 秒或 `-1` | `480p`、`720p` | 图片 9 张、视频 3 段、音频 3 段 |
| `doubao-seedance-2-0-mini` | `doubao-seedance-2-0-mini-260615` | 4–15 秒或 `-1` | `480p`、`720p` | 图片 9 张、视频 3 段、音频 3 段 |

`duration=-1` 表示模型自动选择时长。2.5 支持仅音频参考及样片模式。2.0、fast、mini 的音频参考须搭配图片或视频，输出格式为 `mp4`。

## 提交任务

时长 `4`–`30` 或 `-1`，分辨率 `480p`/`720p`/`1080p`/`4k`，参考最多 50（图 30 + 视频 10 + 音频 10）。

| 场景 | Body | 2.5 约束 |
| :--- | :--- | :--- |
| 文生 | 仅 `prompt` | 无 |
| 首帧 / 首尾帧 | `images`：`first_frame` / `last_frame` | `ratio=adaptive` |
| 参考生 | `reference_*` + `omni_reference_task_type=auto` | 参考视频建议 4–30 秒 |
| 编辑 | `reference_video` + `omni_reference_task_type=edit` | `ratio=adaptive`，`duration=-1` |
| 延长 | `reference_video` + `omni_reference_task_type=extend` | `ratio=adaptive`；时长 4–30 或 `-1` |
| 样片预览 (Draft) | `draft=true` | 仅支持 `480p`（缺省自动兜底），计费同普通 480p，7 天有效 |
| 样片转正片 | `draft_task_id` + `resolution` | 自动继承样片 Prompt 与素材，指定目标分辨率生成正片 |

```http
POST https://llm.aigokey.com/v1/videos
Authorization: Bearer sk-your_token
Content-Type: application/json
```

### 文生
```json
{
  "model": "doubao-seedance-2-5",
  "prompt": "一只穿红大衣的小猫在雪地里抓雪花，电影微距",
  "resolution": "720p",
  "ratio": "16:9",
  "duration": 8,
  "generate_audio": true
}
```
`duration` 可改为 `30` 或 `-1`（模型自选）。

### 图生（首帧 / 首尾帧）
```json
{
  "model": "doubao-seedance-2-5",
  "prompt": "画面从日出过渡到雷雨，女孩对着镜头说茄子，环绕运镜",
  "images": [
    {"url": "https://example.com/first.png", "role": "first_frame"},
    {"url": "https://example.com/last.png", "role": "last_frame"}
  ],
  "ratio": "adaptive",
  "duration": 5,
  "generate_audio": true
}
```
只要首帧时去掉 `last_frame` 那一项。两张纯 URL 也会按首/尾帧推断。

### 参考生
```json
{
  "model": "doubao-seedance-2-5",
  "prompt": "角色跟参考图一致，动作跟参考视频，节奏贴合参考音频",
  "images": [{"url": "https://example.com/char.png", "role": "reference_image"}],
  "videos": [{"url": "https://example.com/motion.mp4", "role": "reference_video"}],
  "audios": [{"url": "https://example.com/bgm.mp3", "role": "reference_audio"}],
  "ratio": "16:9",
  "duration": 12,
  "generate_audio": true,
  "omni_reference_task_type": "auto"
}
```
可只传图、只传视频或只传音频（2.5）。`role` 与 `type` 等价。

### 视频编辑
```json
{
  "model": "doubao-seedance-2-5",
  "prompt": "将外套改为红色，构图与运镜不变",
  "videos": [{"url": "https://example.com/edit.mp4", "role": "reference_video"}],
  "ratio": "adaptive",
  "duration": -1,
  "generate_audio": true,
  "omni_reference_task_type": "edit",
  "output_format": "mov"
}
```

### 视频延长
```json
{
  "model": "doubao-seedance-2-5",
  "prompt": "延续故事，人物继续走入街道",
  "videos": [{"url": "https://example.com/clip.mp4", "role": "reference_video"}],
  "ratio": "adaptive",
  "duration": 11,
  "generate_audio": true,
  "omni_reference_task_type": "extend",
  "output_format": "mov"
}
```

### 样片预览与转正片（Draft Mode）

Seedance 2.5 支持两阶段样片模式：先低成本生成 480p 预览样片，满意后再转成高清正式视频。

#### 阶段 1：生成 480p 预览样片
```json
{
  "model": "doubao-seedance-2-5",
  "prompt": "一只穿红大衣的小猫在雪地里抓雪花，电影微距",
  "draft": true
}
```
> **提示**：配置 `"draft": true` 后无需传入分辨率，系统默认按 `480p` 提交，计费与普通 480p 视频一致。提交成功后获取任务 ID，该样片任务 ID 有效期为 **7 天**。

#### 阶段 2：基于样片生成高清正片
```json
{
  "model": "doubao-seedance-2-5",
  "draft_task_id": "cgt-xxxxxxxx",
  "resolution": "1080p"
}
```
> **提示**：传入 `draft_task_id`（填入 7 天内的样片任务 ID）与目标分辨率（如 `720p` / `1080p`），模型会自动继承原样片的 Prompt、参考素材、宽高比与种子，无需重复传递入参。

`omni_reference_task_type`：`auto`（按提示词判断，不符限制时异步报错）/ `edit` / `extend`（提交时前置校验）。提示词需与类型一致（编辑：修改/替换/加上/去掉；延长：延长/延续/续写）。

`output_format`：`mp4`（默认，兼容好）/ `mov`（编辑、延长推荐，后期调色用）。

常用可选：`web_search`、`watermark`、`return_last_frame`、`seed`。

## 支持分辨率

| 模型 ID | `resolution` 可选值 |
| --- | --- |
| `doubao-seedance-2-0` | `480p`、`720p`、`1080p`、`4k` |
| `doubao-seedance-2-0-fast` | `480p`、`720p` |
| `doubao-seedance-2-0-mini` | `480p`、`720p` |
| `doubao-seedance-2-5` | `480p`、`720p`、`1080p`、`4k` |
| `doubao-seedance-2-5-flash` | `480p`、`720p` |

## 请求参数

| 参数 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `model` | string | 是 | 推荐 `doubao-seedance-2-5` |
| `prompt` | string | 条件 | 常规生成必填，描述画面、编辑或延长意图。样片转正片时由 `draft_task_id` 继承 |
| `images` / `image_urls` | array | 否 | URL 或 `{url, role}`：`first_frame` / `last_frame` / `reference_image` |
| `videos` | array | 否 | `{url, role: "reference_video"}` |
| `audios` | array | 否 | `{url, role: "reference_audio"}`；2.5 可仅音频 |
| `resolution` | string | 否 | 2.0、2.5 支持 `480p` / `720p` / `1080p` / `4k`；2.0-fast、2.0-mini、2.5-flash 支持 `480p` / `720p`。按上方模型分辨率表填写；2.5 样片模式仅支持 `480p` |
| `ratio` | string | 否 | `21:9` `16:9` `4:3` `1:1` `3:4` `9:16` `adaptive` |
| `duration` | integer | 否 | 2.5：`4`–`30` 或 `-1`（模型自选） |
| `omni_reference_task_type` | string | 否 | 全模态任务类型：`auto` / `edit` / `extend`。`edit`/`extend` 提交时校验；`auto` 不符限制则异步报错 |
| `output_format` | string | 否 | `mp4`（默认）/ `mov`（编辑、延长推荐） |
| `generate_audio` | boolean | 否 | `true` 生成音轨（默认） / `false` 静音 |
| `watermark` | boolean | 否 | `true` 加水印 / `false` 不加水印（默认） |
| `return_last_frame` | boolean | 否 | `true` 返回尾帧图链接 / `false` 不返回（默认） |
| `web_search` | boolean | 否 | `true` 开启 / `false` 关闭联网搜索（默认） |
| `seed` | integer | 否 | 随机种子整数（`-1` 或不传为随机） |
| `camera_fixed` | boolean | 否 | `true` 固定镜头 / `false` 自由运镜（默认） |
| `draft` | boolean | 否 | `true` 开启 480p 样片预览 / `false` 正常正片（默认） |
| `draft_task_id` | string | 否 | 样片转正片时引用的样片任务 ID（7天内有效） |

`role` 与 `type` 等价。

## 2.0 系列调用

`doubao-seedance-2-0`（及 fast/mini）可复用上述接口。把上面示例的 `model` 换成对应 ID。时长为 `4`–`15` 或 `-1`；分辨率可到 `4k`（非 fast/mini）；首帧不强制 `adaptive`；参考上限 15（图 9 + 视频 3 + 音频 3），不能只传音频。

```json
{
  "model": "doubao-seedance-2-0",
  "prompt": "一只穿红大衣的小猫在雪地里抓雪花，电影微距",
  "resolution": "720p",
  "ratio": "16:9",
  "duration": 5,
  "generate_audio": true
}
```

## 查询任务

提交后使用返回的任务 ID 查询进度。

```bash
curl -X GET https://llm.aigokey.com/v1/videos/cgt-xxxxxxxx \
  -H "Authorization: Bearer sk-your_token_here"
```

## 响应结构

`POST /v1/videos` 立即返回任务 ID：

```json
{
  "id": "cgt-xxxxxxxx",
  "object": "video.generation",
  "status": "pending",
  "created": 1719441600
}
```

`GET /v1/videos/{task_id}` 完成时：

```json
{
  "id": "cgt-xxxxxxxx",
  "object": "video.generation",
  "status": "completed",
  "created": 1719441600,
  "data": [{ "url": "https://example.com/output/seedance.mp4" }],
  "usage": {
    "prompt_tokens": 128,
    "completion_tokens": 256,
    "total_tokens": 384
  }
}
```

成片取 `data[0].url`。`usage` 为 OpenAI token 消耗；上游未回时为 0。失败时 `status` 为 `failed`，带 `error`。

## 错误处理

| HTTP 状态或任务状态 | 含义 |
| --- | --- |
| `400` | 参数非法、内容风控或版权拦截 |
| `402` | 账户余额不足 |
| `403` | 令牌、IP 或模型权限受限 |
| `429` | 令牌 RPS/RPM 限频，或低余额账户的在途任务过多 |
| HTTP `200` 且 `status` 为 `failed` | 异步任务业务失败 |

轮询时需检查任务状态。HTTP `200` 时仍可能出现任务失败。HTTP 响应码与控制台调用日志的 `status_code` 一致，可按 `log_id` 追溯。
