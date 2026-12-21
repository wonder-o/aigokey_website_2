export const fashionTargets = ["模特展示", "多色图", "场景图", "商品白底"] as const;
export const fashionModelStyles = ["自然棚拍", "城市街拍", "极简电商", "复古杂志"] as const;
export const fashionScenes = ["简洁棚拍", "城市街角", "咖啡店", "自然户外"] as const;
export const fashionModelAppearances = ["亚洲人", "中东人", "欧洲人", "非洲人", "拉丁美洲人"] as const;
export const fashionModelMarkets = ["中国大陆市场", "东亚与东南亚市场", "中东市场", "欧洲市场", "北美市场", "拉丁美洲市场", "全球市场"] as const;
export const fashionPackagePurposes = [
  { id: "video", label: "短视频素材" },
  { id: "listing", label: "电商上新" },
  { id: "test", label: "快速测款" },
  { id: "wholesale", label: "批发看款" },
  { id: "social", label: "社媒穿搭" },
] as const;
export type FashionPackagePurpose = typeof fashionPackagePurposes[number]["id"];
export type FashionVideoAsset = "开场参考" | "动作参考" | "细节参考" | "封面";

export interface FashionVideoPlan {
  duration: number;
  ratio: "9:16" | "16:9" | "1:1";
  shots: { title: string; direction: string }[];
  publication?: { title: string; caption: string; cover: string };
}

export interface FashionAnalysis {
  summary: string;
  attributes: { name: string; value: string; source: "visible" | "uncertain"; photoIndexes: number[] }[];
  photoRoles: { photoIndex: number; role: string }[];
  issues: string[];
}

export interface FashionShot {
  id: string;
  title: string;
  target: typeof fashionTargets[number];
  description: string;
  prompt: string;
  ratio: "1:1" | "2:3" | "3:2" | "9:16" | "16:9";
  referenceIndexes: number[];
  color?: string;
  videoAsset?: FashionVideoAsset;
}

export interface FashionPlan {
  id: string;
  title: string;
  reason: string;
  templateId?: string;
  shots: FashionShot[];
  direction?: { sellingPoints: string[]; model: string; styling: string; photography: string; missing: string[] };
  video?: FashionVideoPlan;
  packagePurpose?: FashionPackagePurpose;
  packageRequest?: string;
  availableVideoTemplates?: string[];
}

export interface FashionReview {
  summary: string;
  status: "pass" | "review";
  issues: { feature: string; detail: string; severity: "minor" | "major" }[];
  suggestedEdit: string;
}

export interface FashionGenerationSettings {
  modelId: string;
  size: string;
  quality: string;
  ratio: string;
}

export interface FashionJob {
  id: string;
  productId: string;
  productName: string;
  brief: FashionBrief;
  settings: FashionGenerationSettings;
  references: File[];
  originals?: { file: File; role: string }[];
  photoRoles: string[];
  hasModel: boolean;
  state: "queued" | "running" | "completed" | "failed" | "uncertain";
  recordId?: string;
  autoReview?: boolean;
  error?: string;
}

export interface FashionBrief {
  productName: string;
  target: typeof fashionTargets[number];
  modelStyle: string;
  modelAppearance?: string;
  modelMarket?: string;
  scene: string;
  colors: string;
  customPrompt: string;
  productId?: string;
  packagePurpose?: FashionPackagePurpose;
  packageRequest?: string;
  availableVideoTemplates?: string[];
  packageRunId?: string;
  audience?: string;
  channel?: string;
  positioning?: string;
  brandStyle?: string;
  productFacts?: string;
  lockedFeatures?: string[];
  analysis?: FashionAnalysis;
  plan?: FashionPlan;
  shot?: FashionShot;
  revision?: { parentRecordId: string; mediaIndex: number; instruction: string };
}

export function buildFashionPrompt(brief: FashionBrief, photoRoles: readonly string[], hasModel = false) {
  const product = brief.productName.trim() || "参考图中的服装";
  const target = brief.shot
    ? `本张仅输出一张图片。${brief.shot.description}。${brief.shot.prompt}${brief.shot.color ? `服装主体更换为指定颜色 ${brief.shot.color}，其余款式细节保持不变。` : ""}`
    : brief.target === "多色图"
    ? `生成同款多色陈列图，颜色为：${brief.colors.trim()}。保持版型、面料和辅料一致，仅将服装主体更换为指定颜色，并排展示于一张图片中。`
    : brief.target === "场景图"
      ? `将${product}呈现在${brief.scene}场景中，自然展示服装，画面适合电商营销，主体清晰。`
      : brief.target === "商品白底"
        ? "生成干净的白底商品图，完整展示服装，无人物、衣架和杂物，保留自然阴影，适合商品详情页。"
        : `让成年模特穿着${product}，采用${brief.modelStyle}风格，自然呈现服装的穿着效果。`;
  return [
    `服装商品图片制作：${product}。输出静态商品摄影图片。`,
    ...(hasModel ? ["第 1 张参考图是成年模特人物参考，仅参考人物形象，服装以后续商品图为准。"] : []),
    ...photoRoles.map((role, index) => `第 ${index + 1 + Number(hasModel)} 张参考图用于还原同一款服装（${role}）。`),
    "严格以商品图为款式依据，保留版型、面料纹理、纽扣、口袋、印花和辅料，不改款，不混入其他服装设计。",
    ...(brief.target === "多色图" || brief.shot?.color ? [] : ["保持实物原色，不擅自换色。"]),
    target,
    ["模特展示", "场景图"].includes(brief.target) && brief.modelAppearance ? `模特形象：${brief.modelAppearance}。` : "",
    ["模特展示", "场景图"].includes(brief.target) && brief.modelMarket ? `面向市场：${brief.modelMarket}。优先匹配明确选择的模特形象，并根据目标市场调整模特整体气质、妆发、造型和场景表达，但不得改变服装款式。` : "",
    brief.productFacts ? `商家填写的商品信息：${brief.productFacts}` : "",
    brief.lockedFeatures?.length ? `必须保留的细节：${brief.lockedFeatures.join("、")}。` : "",
    brief.audience ? `主要客群：${brief.audience}。` : "",
    brief.channel ? `图片用途：${brief.channel}。` : "",
    brief.positioning ? `商品定位：${brief.positioning}。` : "",
    brief.brandStyle ? `店铺视觉偏好：${brief.brandStyle}。` : "",
    brief.shot ? `本张用途：${brief.shot.title}。画面比例 ${brief.shot.ratio}。` : "",
    "商业服装摄影，真实比例，清晰面料质感，干净构图，不添加文字、水印或无关配饰。",
    brief.customPrompt.trim() ? `补充要求：${brief.customPrompt.trim()}` : "",
  ].filter(Boolean).join("\n");
}
