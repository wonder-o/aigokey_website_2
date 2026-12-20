// Studio 页面功能使用的 OpenAI 兼容大语言模型配置。
// 复制为 studio.llm.config.mjs，填写下方字段。环境变量优先于文件中的值。
// 由服务端导入此文件，API Key 通过服务端请求发送。
export default Object.freeze({
  baseUrl: process.env.STUDIO_LLM_BASE_URL || "https://llm.aigokey.com/v1",
  apiKey: process.env.STUDIO_LLM_API_KEY || "",
  modelId: process.env.STUDIO_LLM_MODEL_ID || "",
});
