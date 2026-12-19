import MarkdownIt from 'markdown-it'

export type ApiDocTocItem = { id: string; title: string; level: 2 | 3 }

export type ApiDoc = {
  key: string
  category: '视频模型' | '对话模型'
  label: string
  title: string
  intro: string
  endpoint: string
  authHeader: string
  markdown: string
  sections: ApiDocTocItem[]
}

const markdownModules = import.meta.glob('../content/api/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s-]+/g, '-')
}

function parseDoc(raw: string) {
  const body = raw.replace(/^#\s+.+\r?\n+/, '').trim()
  const toc: ApiDocTocItem[] = []
  const counts = new Map<string, number>()
  for (const match of body.matchAll(/^(#{2,3})\s+(.+)$/gm)) {
    const level = match[1].length as 2 | 3
    const title = match[2].trim()
    const base = slugify(title) || `section-${toc.length + 1}`
    const count = counts.get(base) || 0
    counts.set(base, count + 1)
    toc.push({ id: count ? `${base}-${count + 1}` : base, title, level })
  }

  let headingIndex = 0
  const markdown = new MarkdownIt({ html: false, linkify: true, typographer: true })
  markdown.renderer.rules.heading_open = (tokens, tokenIndex) => {
    const token = tokens[tokenIndex]
    const item = toc[headingIndex++]
    return `<${token.tag} id="${item?.id || ''}">`
  }

  return { html: markdown.render(body), toc }
}

const metadata: Record<string, { category: ApiDoc['category']; label: string; intro: string; endpoint: string }> = {
  'wan-video.md': { category: '视频模型', label: 'WAN 视频', intro: 'WAN 视频异步生成接口，支持文生视频、首尾帧、多图参考和图像、视频、音频多模态参考。', endpoint: 'https://llm.aigokey.com/v1/videos' },
  'happywan-video.md': { category: '视频模型', label: 'HappyWan 视频', intro: 'HappyWan 视频异步生成接口，支持文生视频、首尾帧、多模态参考、视频编辑与延长。', endpoint: 'https://llm.aigokey.com/v1/videos' },
  'kling-video.md': { category: '视频模型', label: 'Kling 视频', intro: 'Kling 视频异步生成接口，支持文生视频、首尾帧、多图融合和图像与视频混合参考。', endpoint: 'https://llm.aigokey.com/v1/videos' },
  'magi-2-video.md': { category: '视频模型', label: 'MAGI-2 视频', intro: 'MAGI-2 视频异步生成接口，支持公网图片、视频和音频参考，以及音频生成与提示词增强。', endpoint: 'https://llm.aigokey.com/v1/videos' },
  'minimax-video.md': { category: '视频模型', label: 'MiniMax 视频', intro: 'MiniMax 视频异步生成接口，支持文生、首尾帧、多图参考和图像、视频、音频多模态参考。', endpoint: 'https://llm.aigokey.com/v1/videos' },
  'seedance-video.md': { category: '视频模型', label: 'Seedance 视频', intro: 'Seedance 视频异步生成接口，覆盖 2.0、2.0 Fast、2.0 Mini 与 2.5，并支持编辑、延长和 Draft 样片流程。', endpoint: 'https://llm.aigokey.com/v1/videos' },
  'aigokey-chat-api.md': { category: '对话模型', label: '对话补全 · Chat', intro: '兼容 OpenAI Chat Completions 的统一对话接口，支持文本、多模态图片、音频和视频输入。', endpoint: 'https://llm.aigokey.com/v1/chat/completions' },
}

const order = ['wan-video', 'happywan-video', 'kling-video', 'magi-2-video', 'minimax-video', 'seedance-video', 'aigokey-chat-api']

export const apiDocs: ApiDoc[] = Object.entries(markdownModules)
  .map(([path, raw]) => {
    const file = path.split('/').pop() || path
    const meta = metadata[file]
    if (!meta) return null
    const rendered = parseDoc(raw)
    return {
      key: `api-doc-${file.replace(/\.md$/, '')}`,
      category: meta.category,
      label: meta.label,
      title: raw.match(/^#\s+(.+)$/m)?.[1]?.trim() || meta.label,
      intro: meta.intro,
      endpoint: meta.endpoint,
      authHeader: 'Authorization: Bearer ...',
      markdown: rendered.html,
      sections: rendered.toc,
    }
  })
  .filter((doc): doc is ApiDoc => Boolean(doc))
  .sort((a, b) => order.indexOf(a.key.replace('api-doc-', '')) - order.indexOf(b.key.replace('api-doc-', '')))

export const videoApiDocs = apiDocs.filter((doc) => doc.category === '视频模型')
