# 对话补全（Chat）API 文档

## API Gateway 接入信息

- **Base URL**：`https://llm.aigokey.com`
- **OpenAI / Unified 鉴权**：`Authorization: Bearer sk-your_token`

## 对话补全

接口兼容 OpenAI Chat Completions，可通过统一网关调用主流大语言模型。

- **请求方法**：`POST`
- **请求路径**：`/v1/chat/completions`
- **完整地址**：`https://llm.aigokey.com/v1/chat/completions`
- **鉴权方式**：`Authorization: Bearer sk-your_token_here`

示例中的模型 ID 仅供参考。实际调用时请使用模型广场中显示的真实 ID。下方列出了当前需要支持的模型 ID。

## 支持的模型 ID

| 模型 ID |
| :--- |
| `doubao-seed-2-1-pro-260628` |
| `deepseek-v4.1-flash-1214` |
| `MiniMax-M4` |
| `glm-5.4` |
| `hy4` |
| `qwen3.8-flash` |
| `qwen3.8-max` |

## 1. 纯文本

```bash
curl -X POST https://llm.aigokey.com/v1/chat/completions \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "doubao-seed-2-1-pro-260628",
    "messages": [
      {"role": "user", "content": "你好，请用一句话介绍你自己。"}
    ],
    "stream": false
  }'
```

## 2. 多模态：图片和文本

将 `content` 设置为数组。`image_url` 中的 `url` 支持 HTTP(S) 地址或 `data:image/...;base64,...`。是否支持图片输入取决于所选模型。

```bash
curl -X POST https://llm.aigokey.com/v1/chat/completions \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-image-capable-model",
    "messages": [
      {
        "role": "user",
        "content": [
          {"type": "text", "text": "这张图里有什么？简要说明。"},
          {
            "type": "image_url",
            "image_url": {"url": "https://example.com/cat.jpg"}
          }
        ]
      }
    ]
  }'
```

多图请求可在 `content` 数组中继续添加多个 `image_url` 部分。

## 3. 多模态：音频和文本

根据模型能力选择以下格式。

### A. OpenAI 风格的 `input_audio`（Base64）

```bash
curl -X POST https://llm.aigokey.com/v1/chat/completions \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-audio-capable-model",
    "messages": [
      {
        "role": "user",
        "content": [
          {"type": "text", "text": "这段音频在说什么？用中文总结。"},
          {
            "type": "input_audio",
            "input_audio": {
              "data": "<base64-audio>",
              "format": "wav"
            }
          }
        ]
      }
    ]
  }'
```

### B. URL 风格的 `audio_url`（部分模型支持）

```bash
curl -X POST https://llm.aigokey.com/v1/chat/completions \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-audio-capable-model",
    "messages": [
      {
        "role": "user",
        "content": [
          {"type": "text", "text": "请转写并总结这段音频。"},
          {
            "type": "audio_url",
            "audio_url": {"url": "https://example.com/sample.wav"}
          }
        ]
      }
    ]
  }'
```

文本转语音（TTS）请使用独立接口 `POST /v1/audio/speech`，不属于聊天消息中的多模态输入。

## 4. 多模态：视频和文本（部分模型支持）

```bash
curl -X POST https://llm.aigokey.com/v1/chat/completions \
  -H "Authorization: Bearer sk-your_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-video-capable-model",
    "messages": [
      {
        "role": "user",
        "content": [
          {"type": "text", "text": "概括这段视频的主要内容。"},
          {
            "type": "video_url",
            "video_url": {"url": "https://example.com/demo.mp4"}
          }
        ]
      }
    ]
  }'
```

## 5. 常用参数

| 参数 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `model` | string | 是 | 模型 ID，见“支持的模型 ID”一节。 |
| `messages` | array | 是 | 对话消息数组。`content` 可以是字符串或包含 `text`、`image_url`、`input_audio`、`audio_url`、`video_url` 的数组。 |
| `stream` | boolean | 否 | 是否使用 SSE 流式返回，默认为 `false`。 |
| `temperature` | number | 否 | 采样温度，范围为 `0` 到 `2`。 |
| `max_tokens` | integer | 否 | 最大生成长度。 |

## 使用 OpenAI SDK

可使用官方 `openai` SDK，并将 `base_url` 设置为 `https://llm.aigokey.com/v1`，`api_key` 填写本平台 key。

## 常见错误码与排查

完整 HTTP 状态码、错误体格式及分场景排查说明见[网关常见错误码与排查](https://llm.aigokey.com/docs/errors/error-codes)。

| 状态码或响应 | 含义 |
| :---: | :--- |
| **400** | 参数非法，或触发内容风控、版权拦截。 |
| **402** | 账户余额不足。 |
| **429** | 令牌 RPS/RPM 限频，或低余额时在途任务过多。 |
| **403** | 令牌、IP 或模型权限受限。 |
| **200 + `status: failed`** | 异步视频等长任务发生业务失败，轮询时可能出现。 |

HTTP 响应码与控制台调用日志中的 `status_code` 一致，可使用 `log_id` 追溯请求。
