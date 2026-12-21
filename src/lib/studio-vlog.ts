import type { FashionVideoPlan } from "./studio-fashion";

export const vlogFocusOptions = [
  { id: "outfit", label: "上身效果", direction: "优先展示整体轮廓、衣长和侧面剪裁，以自然的小幅动作呈现上身效果。" },
  { id: "detail", label: "面料细节", direction: "优先展示参考图中可见的面料纹理、领口和做工细节，再回到服装整体。" },
  { id: "styling", label: "穿搭推荐", direction: "优先展示整套搭配和服装之间的层次，镜头中的主推服装保持一致。" },
] as const;

export interface VlogBrief {
  productName: string;
  sellingPoint: string;
  focus: typeof vlogFocusOptions[number]["id"];
  templateId?: string;
  customPrompt: string;
}

export interface FashionVlogDraft {
  productName: string;
  facts: string;
  context: string;
  originals: { file: File; role: string }[];
  references: { file: File; role: string }[];
  modelPhoto?: File;
  video?: FashionVideoPlan;
}

export interface VlogShopContext {
  audience: string;
  positioning: string;
  brandStyle: string;
}

export function buildFashionVlogDirection(video?: FashionVideoPlan) {
  if (!video) return "";
  return video.shots.map(({ title, direction }, index) => `镜头 ${index + 1} · ${title}：${direction}`).join("\n");
}

export function buildVlogPrompt(brief: VlogBrief, options: {
  templatePrompt?: string;
  photoRoles: string[];
  hasModel: boolean;
  duration: number;
  ratio: string;
}) {
  const focus = vlogFocusOptions.find(item => item.id === brief.focus) ?? vlogFocusOptions[0];
  const references = options.photoRoles.map((role, index) => {
    const label = `第 ${index + 1 + Number(options.hasModel)} 张参考图`;
    return role.startsWith("生成·")
      ? `${label}用于参考${role.slice(3)}的构图、人物和动作；服装款式以商品原图为准。`
      : `${label}用于还原服装（${role}）。`;
  });
  if (options.hasModel) references.unshift("第 1 张参考图为模特照片，人物出镜时参考其外观。");
  const subject = [brief.productName && `主推服装：${brief.productName}`, brief.sellingPoint && `用户提供的卖点：${brief.sellingPoint}`]
    .filter(Boolean).join("。");
  return [
    `制作 ${options.duration} 秒、${options.ratio} 画幅的服装短视频。`,
    subject,
    ...references,
    brief.customPrompt.trim() || options.templatePrompt?.replace(/竖屏|横屏/g, "") || "开场直接展示主推服装，随后以稳定镜头展示整体和局部，结尾清楚展示整件服装。自然光，背景简洁，动作舒缓。",
    focus.direction,
    "以服装参考图为准，保持颜色、版型、图案、纽扣数量和面料纹理一致；只呈现参考图可见的细节。保持同一件衣服和同一人物。",
    "开场尽快出现服装主体。短片只安排少量镜头，给细节留出看清的时间。主体居中，重要服装细节远离画面边缘和底部。画面保持干净，不生成文字、字幕或水印。",
  ].filter(Boolean).join("\n\n");
}

export const vlogPlatforms = ["小红书", "抖音", "视频号"] as const;
export type VlogPlatform = typeof vlogPlatforms[number];

export function buildVlogPublication(brief: VlogBrief, platform: VlogPlatform) {
  const name = brief.productName.trim() || "这件衣服";
  const focus = vlogFocusOptions.find(item => item.id === brief.focus) ?? vlogFocusOptions[0];
  const intro = {
    小红书: `${name}｜一起看看${focus.label}`,
    抖音: `${name}，近一点看${focus.label}`,
    视频号: `${name} · ${focus.label}分享`,
  }[platform];
  const description = {
    outfit: "选衣服时，你最在意哪个角度的上身效果？",
    detail: "选衣服时，你会先看哪些面料和做工细节？",
    styling: "这件衣服，你想怎样搭配？",
  }[focus.id];
  return {
    title: intro,
    cover: brief.productName.trim() || focus.label,
    caption: [brief.sellingPoint.trim(), description, "想了解款式或尺码，欢迎留言。", `#服装分享 #${focus.label}`].filter(Boolean).join("\n\n"),
  };
}
