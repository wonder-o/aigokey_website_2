type OfficialPricing = {
  url: string
  note: { zh: string; en: string }
  amounts: Record<string, number>
  alternate?: { label: 'offPeak' | 'promotionalPrice'; amounts: Record<string, number> }
  usd?: true
  estimated?: true
  partner?: true
  additionalUrl?: string
}

export const officialPricingCheckedOn = '2026-12-20'

export const usdToCny = {
  rate: 6.706,
  date: '2026-12-18',
  url: 'https://www.chinamoney.com.cn/chinese/bkccpr/',
}

const arkPricing = 'https://docs.volcengine.com/docs/ark/model-pricing?lang=zh'
const minimaxPricing = 'https://platform.minimax.cn/docs/pricing/overview'
const seedancePricing = {
  url: arkPricing,
  note: {
    zh: '火山方舟按 16:9、输出 5 秒、无输入视频估算。',
    en: 'Volcano Ark estimate for 5 seconds of 16:9 output without input video.',
  },
  estimated: true,
} as const
const beijingVideo = {
  zh: '百炼北京区标准价，按输出时长计，输入视频另计。',
  en: 'Model Studio Beijing list rates for output duration. Input video is billed separately.',
}
const beijingText = {
  zh: '百炼北京区标准价，缓存按隐式缓存命中计。',
  en: 'Model Studio Beijing list rates with implicit cache hits.',
}
export const marketplaceOfficialPricing: Partial<Record<string, OfficialPricing>> = {
  'doubao-seedance-2-5-flash': { ...seedancePricing, amounts: { '480p': 0.44, '720p': 0.99 } },
  'doubao-seedance-2-5': { ...seedancePricing, amounts: { '480p': 0.67, '720p': 1.51, '1080p': 3.74, '4K': 6.03 } },
  'doubao-seedance-2-0': { ...seedancePricing, amounts: { '480p': 0.46, '720p': 0.99, '1080p': 2.48, '4K': 5.05 } },
  'doubao-seedance-2-0-fast': { ...seedancePricing, amounts: { '480p': 0.37, '720p': 0.8 } },
  'doubao-seedance-2-0-mini': { ...seedancePricing, amounts: { '480p': 0.23, '720p': 0.5 } },
  happywan: {
    url: 'https://help.aliyun.com/zh/model-studio/happywan',
    note: beijingVideo,
    amounts: { '480p': 0.3, '720p': 0.6, '1080p': 1.2 },
  },
  'happywan-prime': {
    url: 'https://help.aliyun.com/zh/model-studio/happywan-prime',
    note: beijingVideo,
    amounts: { '480p': 0.45, '720p': 0.9, '1080p': 1.8 },
  },
  'wan3.0-video': {
    url: 'https://help.aliyun.com/zh/model-studio/wan3-0-video',
    note: beijingVideo,
    amounts: { '480p': 0.3, '720p': 0.6, '1080p': 1.2 },
  },
  'wan3.0-video-prime': {
    url: 'https://help.aliyun.com/zh/model-studio/wan3-0-video-prime',
    note: beijingVideo,
    amounts: { '480p': 0.45, '720p': 0.9, '1080p': 1.8 },
  },
  'kling4.0': {
    url: 'https://kling.ai/dev/pricing',
    note: {
      zh: '可灵 4.0 标准版，无输入视频、无 HDR。采用官网 Balance 按秒价，720p、1080p、4K 分别为 US$0.157、US$0.235、US$0.549/秒。',
      en: 'Kling 4.0 standard without input video or HDR. Official Balance rates are US$0.157, US$0.235, and US$0.549/sec for 720p, 1080p, and 4K.',
    },
    amounts: { '720p': 0.157, '1080p': 0.235, '4K': 0.549 },
    usd: true,
  },
  'magi-2': {
    url: 'https://platform.sand.ai/docs/model-pricing/',
    note: { zh: 'Sand AI 实时 API 为 US$0.08/秒，离线批量价为 US$0.05/秒。', en: 'Sand AI charges US$0.08/sec for real-time API calls and US$0.05/sec for offline batch jobs.' },
    amounts: { '1080p': 0.08 },
    usd: true,
  },
  'MiniMax-H3': {
    url: minimaxPricing,
    note: {
      zh: 'MiniMax 国内站另有 768P 输出价 ¥0.50/秒。',
      en: 'MiniMax China also lists 768P output at ¥0.50/sec.',
    },
    amounts: { '2K': 0.8 },
  },
  'MiniMax-H3-Max': {
    url: 'https://platform.minimax.io/docs/pricing/overview',
    additionalUrl: minimaxPricing,
    note: {
      zh: '1080p 为 MiniMax 国际站公示的 fal 渠道输出价（US$0.16/秒）。MiniMax 国内站报价为 480P ¥0.33/秒、768P ¥0.50/秒。',
      en: 'MiniMax International lists 1080p output via fal at US$0.16/sec. MiniMax China lists 480P at ¥0.33/sec and 768P at ¥0.50/sec.',
    },
    amounts: { '1080p': 0.16 },
    usd: true,
    partner: true,
  },
  'doubao-seed-2-1-pro-260628': {
    url: arkPricing,
    note: { zh: '火山方舟常规在线推理，非音频 Token，输入长度不超过 1024K。', en: 'Volcano Ark standard online inference, non-audio tokens, up to 1024K input tokens.' },
    amounts: { 输入: 6, 输出: 30, 缓存: 1.2 },
  },
  'deepseek-v4.1-flash-1214': {
    url: 'https://api-docs.deepseek.com/zh-cn/quick_start/pricing/',
    note: { zh: 'DeepSeek 官网分高峰、空闲两档计费。', en: 'DeepSeek lists separate peak and off-peak API rates.' },
    amounts: { 输入: 2, 输出: 8, 缓存: 0.04 },
    alternate: { label: 'offPeak', amounts: { 输入: 1, 输出: 4, 缓存: 0.02 } },
  },
  'MiniMax-M4': {
    url: minimaxPricing,
    note: { zh: 'MiniMax 国内站标准 API 价。', en: 'MiniMax China standard API rates.' },
    amounts: { 输入: 5, 输出: 20, 缓存: 0.3 },
  },
  'glm-5.4': {
    url: 'https://docs.bigmodel.cn/cn/guide/start/pricing',
    note: { zh: '智谱开放平台按量推理价。', en: 'Zhipu API pay-as-you-go inference rates.' },
    amounts: { 输入: 8, 输出: 28, 缓存: 2 },
  },
  hy4: {
    url: 'https://cloud.tencent.com/document/product/1823/130055',
    note: {
      zh: '腾讯云广州区在线推理按量价。官网活动价截至 2026-12-31 23:59:59（北京时间）。',
      en: 'Tencent Cloud Guangzhou pay-as-you-go online inference rates. The offer ends December 31, 2026 at 23:59:59 Beijing time.',
    },
    amounts: { 输入: 6, 输出: 18, 缓存: 0.3 },
    alternate: { label: 'promotionalPrice', amounts: { 输入: 3, 输出: 9, 缓存: 0.15 } },
  },
  'qwen3.8-flash': {
    url: 'https://help.aliyun.com/zh/model-studio/qwen3-8-flash',
    note: beijingText,
    amounts: { 输入: 0.8, 输出: 2.7, 缓存: 0.1 },
  },
  'qwen3.8-max': {
    url: 'https://help.aliyun.com/zh/model-studio/qwen3-8-max',
    note: beijingText,
    amounts: { 输入: 12, 输出: 36, 缓存: 1.5 },
  },
}
