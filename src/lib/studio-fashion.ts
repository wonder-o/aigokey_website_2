export const FASHION_IMAGE_MODEL = "gpt-image-2.6-sunburst";

export const fashionImageRatios = [
  { id: "1:1", label: "方形", size: "2048x2048" },
  { id: "4:5", label: "社交竖图", size: "1638x2048" },
  { id: "2:3", label: "竖版", size: "1365x2048" },
  { id: "3:4", label: "人像竖图", size: "1536x2048" },
  { id: "3:2", label: "横版", size: "2048x1365" },
  { id: "5:4", label: "横向人像", size: "2048x1638" },
  { id: "16:9", label: "宽屏", size: "2048x1152" },
  { id: "9:16", label: "手机全屏", size: "1152x2048" },
] as const;

export const vlogDurations = [10, 20, 30, 40, 50, 60] as const;
export type VlogDuration = typeof vlogDurations[number];

export function vlogModelId(duration: number) {
  if (!vlogDurations.includes(duration as VlogDuration))
    throw new RangeError("服装 Vlog 时长仅支持 10、20、30、40、50 或 60 秒。");
  return duration === 10 ? "muse-video" : `muse-video-${duration}s`;
}

export interface ClothingEffect {
  id: string;
  title: string;
  photo?: string;
  categoryLabel?: string;
  video?: string;
  caption: string;
  direction: string;
}

export const vlogStyles: ClothingEffect[] = [
  {
    id: "flat-lay-to-fitting", title: "上身试穿",
    photo: "/assets/studio/looks/fitting.webp",
    video: "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-16/0387441a-1b37-442f-8d33-a7c0ef72fbb9/aigokey-8070a116-1.mp4",
    caption: "从平铺切到真人试穿，转身展示版型。",
    direction: "柔和窗光下，俯拍衣服平铺的全貌，再自然切到同款上身。模特缓慢侧身，最后正面停留，完整展示版型。",
  },
  {
    id: "slip-dress-runway", title: "走秀展示",
    photo: "/assets/studio/looks/runway.webp",
    video: "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/a6461a3c-2b39-4440-b1ca-1fcfba2af3d3/vid_3a13ebf8f7e217591b18fa288b9889c4.mp4",
    caption: "全身跟拍，展示走动时的线条和垂感。",
    direction: "浅灰摄影棚，全身构图。模特穿着这件衣服向镜头自然走近，停下侧身再回头。平稳跟拍，突出行走时的剪裁和面料垂感。",
  },
  {
    id: "knitwear-mirror-vlog", title: "对镜穿搭",
    photo: "/assets/studio/looks/mirror.webp",
    video: "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/89724027-7c16-437c-afbe-c1966b83abd2/vid_25d5f302e2586275dc5b23749d952257.mp4",
    caption: "对镜自拍，再拉近看面料细节。",
    direction: "明亮卧室里，模特穿着这件衣服用手机对镜自拍，轻轻整理衣服后侧身，再靠近镜子展示面料纹理。手机避开衣服主体。",
  },
  {
    id: "hanger-turnaround", title: "衣架挂拍",
    photo: "/assets/studio/looks/hanger.webp",
    video: "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-16/94954521-d7c2-4251-a78e-b69715018bfe/%E5%BE%AE%E4%BF%A1%E8%A7%86%E9%A2%912026-12-16_180946_655.mp4",
    caption: "只拍衣服，轻转衣架展示不同角度。",
    direction: "浅色帘幕前，一只手提着衣架，正面完整展示衣服，缓慢转向侧面再回正。固定镜头，让衣服自然摆动，全程不出现试穿人物。",
  },
];

export const fashionScenes: ClothingEffect[] = [
  {
    id: "street", title: "城市街拍", photo: "/assets/image-prompts/299.webp",
    caption: "街边自然光，展示日常出门的搭配。",
    direction: "街角店铺前，模特自然迈步，简洁的城市街景微微虚化，柔和日光，日常街拍。",
  },
  {
    id: "studio", title: "时尚棚拍", photo: "/assets/studio/inspiration/fashion.webp",
    caption: "简洁背景和柔光，突出剪裁和质感。",
    direction: "纯色摄影棚背景，选择衬托服装原色的背景色，柔和侧光，模特放松地正面展示，呈现清晰的面料纹理与轮廓。",
  },
  {
    id: "cafe", title: "午后咖啡店", photo: "/assets/image-prompts/222.webp",
    caption: "窗边暖光，拍出轻松的生活感。",
    direction: "午后咖啡店，模特站在窗边自然回望，浅色木质吧台和咖啡杯在远景，柔和的窗光落在衣服上，放松的生活抓拍。",
  },
  {
    id: "field", title: "户外度假", photo: "/assets/image-prompts/242.webp",
    caption: "开阔原野与夕阳，展示衣服的自然垂感。",
    direction: "开阔的金色原野，模特在微风中自然站立，傍晚暖阳勾勒轮廓，正面柔光补足服装本色，度假摄影。",
  },
];

const garment = "严格以用户照片中的服装为主体，保持原有款式、颜色、图案、面料纹理、比例和可见细节。完整展示衣服，不遮挡主体，不添加文字、商标或水印。";

function promptSupplement(input: string) {
  const supplementalPrompt = input.trim();
  return {
    metadata: supplementalPrompt ? { supplementalPrompt } : {},
    suffix: supplementalPrompt ? "\n\n用户补充要求\n" + supplementalPrompt : "",
  };
}

export function vlogSettings(style: ClothingEffect, duration: number, supplementalPrompt = "", sceneModelReference = false) {
  const supplement = promptSupplement(supplementalPrompt);
  const modelReferenceInstruction = sceneModelReference
    ? "第一张参考图中的模特是本次视频的模特参考，请保持其脸部、发型、体态与气质一致。后续参考图用于识别和保持用户服装的款式、颜色与细节。"
    : "使用自然一致的成年模特展示用户服装。";
  return {
    kind: "video" as const,
    modelId: vlogModelId(duration),
    vlog: { templateId: style.id, title: style.categoryLabel ? style.categoryLabel + " · " + style.title : style.title, ...supplement.metadata },
    prompt: "制作一条可直接发布的 " + duration + " 秒 9:16 竖屏服装展示短片。" + modelReferenceInstruction + garment + style.direction +
      "镜头连贯稳定，服装前后一致，动作自然，首尾画面清晰，无黑场。" + supplement.suffix,
    duration, ratio: "9:16", resolution: "720p",
    sourceVideoUrl: "", cameraMotion: "", audioReference: undefined,
  };
}

export function fashionSettings(scene: ClothingEffect, supplementalPrompt = "", ratio = "2:3") {
  const supplement = promptSupplement(supplementalPrompt);
  const selectedRatio = fashionImageRatios.find(item => item.id === ratio) ?? fashionImageRatios[2];
  return {
    kind: "image" as const,
    modelId: FASHION_IMAGE_MODEL,
    fashion: { target: scene.categoryLabel ? scene.categoryLabel + " · " + scene.title : scene.title, scene: scene.id, ...supplement.metadata },
    prompt: "生成一张 " + selectedRatio.id + " 比例的写实服装穿搭照片，模特穿着参考图中的服装。" + garment + scene.direction +
      "单一场景，搭配简洁，构图以服装为主，不拼图。" + supplement.suffix,
    ratio: selectedRatio.id, size: selectedRatio.size, quality: "high", count: 1,
    stream: false, outputFormat: "png", geminiOutput: "image" as const,
  };
}
