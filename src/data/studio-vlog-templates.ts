export const vlogAudiences = ["女装", "男装", "童装"] as const;
export const vlogCategories = ["上衣", "裤装", "裙装", "外套", "套装"] as const;

export interface VlogTemplate {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  duration: number;
  ratio: string;
  prompt: string;
  audiences: readonly (typeof vlogAudiences)[number][];
  categories: readonly (typeof vlogCategories)[number][];
  styles: readonly string[];
  keywords: readonly string[];
  addedOn: string;
  featured?: boolean;
}

// 按视频实际展示的服装分类，暂无模板的人群仍保留筛选标签。
export const vlogTemplates: readonly VlogTemplate[] = [
  {
    "id": "flat-lay-to-fitting",
    "audiences": [
      "女装"
    ],
    "categories": [
      "上衣",
      "外套"
    ],
    "styles": [
      "平铺变装",
      "日常试穿"
    ],
    "keywords": [
      "针织衫",
      "毛衣",
      "开衫"
    ],
    "addedOn": "2026-12-16",
    "featured": true,
    "title": "平铺到上身",
    "description": "床面平铺开场，切到真人试穿和转身展示。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-16/0387441a-1b37-442f-8d33-a7c0ef72fbb9/aigokey-8070a116-1.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成竖屏穿搭 Vlog。开场俯拍服装平铺在浅色床面上，保留柔和的窗边自然光。随后切到成年模特在同一室内穿着这件衣服，从正面中景缓慢转向侧面和背面，最后回头微笑。镜头保持稳定，动作自然，前后镜头中的服装版型、颜色、纹理和细节保持一致。如有服装参考图，按图还原这些细节。画面不添加文字或水印。"
  },
  {
    "id": "hanger-turnaround",
    "audiences": [
      "女装"
    ],
    "categories": [
      "上衣",
      "外套"
    ],
    "styles": [
      "衣架挂拍"
    ],
    "keywords": [
      "衣架",
      "无人出镜",
      "绒衣"
    ],
    "addedOn": "2026-12-16",
    "title": "挂拍转面",
    "description": "手持衣架慢转，展示衣服的正面、侧面和背面。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-16/94954521-d7c2-4251-a78e-b69715018bfe/%E5%BE%AE%E4%BF%A1%E8%A7%86%E9%A2%912026-12-16_180946_655.mp4",
    "duration": 7,
    "ratio": "9:16",
    "prompt": "以竖屏近景拍摄服装。一只手提着衣架，将衣服置于浅色竖纹帘幕前，先停留展示正面，再平缓转向侧面和背面，最后转回正面。使用自然侧光呈现面料、领口和剪裁，衣服随转动轻微摆动。镜头基本固定，不换景，不出现试穿模特。转动过程中保持服装的版型、颜色和纹理一致。如有服装参考图，按图还原这些细节。画面不添加文字或水印。"
  },
  {
    "id": "blazer-layering-transition",
    "audiences": [
      "女装"
    ],
    "categories": [
      "外套",
      "套装"
    ],
    "styles": [
      "叠穿变装",
      "模特走秀"
    ],
    "keywords": [
      "西服",
      "西装外套",
      "半身裙"
    ],
    "addedOn": "2026-12-18",
    "title": "西装叠穿切换",
    "description": "衬衫半裙开场，切换西装叠穿并转身展示。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/3b62e6d2-2aea-4a4f-bea2-f076a6ceef7c/vid_002d79b823f0f1d89455c7cf83e61364.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成竖屏服装叠穿 Vlog。在明亮的白色摄影棚中，成年模特先穿衬衫与半裙，正面全身站立并自然微笑。通过干净利落的剪辑切换到外搭西装的造型，随后缓慢转向侧面，展示西装肩线、衣长与半裙的层次，最后转回正面，轻扶西装前襟。镜头从全身过渡到中景，光线柔和，人物身份和内搭保持一致。如有服装参考图，按图还原服装的版型、颜色、纹理和细节。画面不添加文字或水印。"
  },
  {
    "id": "slip-dress-runway",
    "audiences": [
      "女装"
    ],
    "categories": [
      "裙装"
    ],
    "styles": [
      "模特走秀"
    ],
    "keywords": [
      "连衣裙",
      "吊带连衣裙",
      "走台"
    ],
    "addedOn": "2026-12-18",
    "featured": true,
    "title": "吊带裙走秀",
    "description": "全身迎面走近，转身展示裙身线条与背部。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/a6461a3c-2b39-4440-b1ca-1fcfba2af3d3/vid_3a13ebf8f7e217591b18fa288b9889c4.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成竖屏连衣裙展示视频。浅灰色无缝摄影棚背景中，成年模特穿着吊带连衣裙与高跟鞋，从稍远处自然走向镜头，镜头保持全身构图，呈现裙身的垂坠和行走时的摆动。模特停下后缓慢转身，展示侧面与背部，最后侧身回头看向镜头。动作从容自然，柔和均匀的灯光突出服装剪裁。如有服装参考图，按图还原吊带、领口、裙长、颜色、面料和开衩等细节，保持各镜头中的服装一致。画面不添加文字或水印。"
  },
  {
    "id": "knitwear-mirror-vlog",
    "audiences": [
      "女装"
    ],
    "categories": [
      "上衣",
      "外套"
    ],
    "styles": [
      "镜前自拍",
      "面料特写",
      "日常试穿"
    ],
    "keywords": [
      "针织衫",
      "毛衣",
      "对镜自拍"
    ],
    "addedOn": "2026-12-18",
    "title": "针织开衫镜拍",
    "description": "居家整理开衫、对镜自拍，近拍袖口针织纹理。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/89724027-7c16-437c-afbe-c1966b83abd2/vid_25d5f302e2586275dc5b23749d952257.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成自然的竖屏居家穿搭 Vlog。柔和窗光照入浅色卧室，成年模特穿着针织开衫与休闲长裤，先轻轻整理肩部和衣襟，再用手机对镜自拍，以半身构图展示开衫的版型和搭配。随后将袖口靠近镜头，清晰呈现针织纹理、罗纹边和柔软质感。人物神态轻松，镜头保留轻微手持感，背景简洁。如有服装参考图，按图还原衣服颜色、纽扣、领口、织法和版型，保持前后镜头一致。画面不添加文字或水印。"
  },
  {
    "id": "denim-shirt-styling",
    "audiences": [
      "女装"
    ],
    "categories": [
      "上衣"
    ],
    "styles": [
      "一衣多穿",
      "叠穿变装"
    ],
    "keywords": [
      "牛仔衣",
      "牛仔外套",
      "一衣三穿"
    ],
    "addedOn": "2026-12-18",
    "title": "牛仔衬衫多穿",
    "description": "敞开外搭、扣合与下摆打结，展示不同穿法。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/2dcd9397-b83c-47cb-9a8f-4c940c17b467/vid_3dd568f22e1f269ff5b7a0c54e62186e.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成竖屏衬衫多种穿法展示视频。白色摄影棚中，同一位成年模特搭配简洁背心、深色长裤与高跟鞋，依次展示衬衫敞开外搭、扣合穿着以及下摆打结三种造型。用自然的剪辑衔接造型切换，穿插轻扶衣襟、整理袖口和侧身站姿，展示肩线、口袋、门襟与腰部比例。全身与半身镜头交替，灯光柔和均匀。如有服装参考图，按图还原衬衫的颜色、面料、剪裁和细节，保持人物及搭配连续一致。画面不添加文字或水印。"
  },
  {
    "id": "wide-leg-trousers-fitting",
    "audiences": [
      "女装"
    ],
    "categories": [
      "裤装"
    ],
    "styles": [
      "平铺变装",
      "日常试穿"
    ],
    "keywords": [
      "长裤",
      "西裤",
      "裤子"
    ],
    "addedOn": "2026-12-18",
    "title": "阔腿裤平铺试穿",
    "description": "裤装平铺开场，切换上身展示腰线、裤型与垂感。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/718ca3c4-cba8-45af-a207-a67a92859e56/vid_e08ab59d98fa2d6524beb79544ac3cd9.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成竖屏裤装展示 Vlog。先俯拍长裤在干净浅色背景上平铺的完整画面，清晰展示腰头、褶线、口袋和裤腿。随后切换到成年模特在白色摄影棚试穿，搭配简洁衬衫和高跟鞋，以正面与侧面全身构图展示腰线、裤型和面料垂感。模特自然将手放入口袋，缓慢转向侧面，再转回正面轻整腰头。动作自然，裤腿随动作轻微摆动。如有服装参考图，按图还原裤装颜色、版型、长度和细节，保证平铺与上身展示一致。画面不添加文字或水印。"
  },
  {
    "id": "dressing-room-blazer",
    "audiences": [
      "女装"
    ],
    "categories": [
      "外套",
      "套装"
    ],
    "styles": [
      "日常试穿",
      "面料特写"
    ],
    "keywords": [
      "西服",
      "西装外套",
      "试衣间"
    ],
    "addedOn": "2026-12-18",
    "title": "更衣室西装展示",
    "description": "推门走出更衣室，整理袖口与前襟，近拍西装细节。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/b8170a9f-e3a4-4013-98cb-ed099ca8adf6/task_XUQlzZg9sraBorS2ngLi0gYmMTZ8jl7O.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成竖屏更衣室试穿 Vlog。在浅色带镜面的更衣室中，成年模特穿着西装外套、简洁内搭与半裙，微笑着推门走出。镜头先用全身构图展示整套搭配，再切到半身近景，模特侧身整理袖口，轻扶西装前襟，呈现翻领、肩线、纽扣与面料质感。最后正面停留自然微笑。柔和室内灯光，镜头平稳，动作连贯。如有服装参考图，按图还原服装颜色、纹理、剪裁和细节，保持人物与服装前后一致。画面不添加文字或水印。"
  },
  {
    "id": "tshirt-unboxing-fitting",
    "audiences": [
      "女装"
    ],
    "categories": [
      "上衣"
    ],
    "styles": [
      "开箱试穿",
      "面料特写"
    ],
    "keywords": [
      "T恤",
      "短袖",
      "体恤"
    ],
    "addedOn": "2026-12-18",
    "featured": true,
    "title": "T 恤开箱试穿",
    "description": "从包装中取出 T 恤，切到上身并近拍领口与袖口。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/2b174150-32c2-4958-8248-eff0c8eb9b5c/vid_02d845f06ce0093b0945269cb7411ab8.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成竖屏 T 恤开箱与试穿 Vlog。开场俯拍浅色桌面，一只手从包装袋中取出折叠整齐的 T 恤，短暂停留展示领口和面料。随后切到成年模特在自然窗光下试穿，以半身近景展示圆领、肩部和袖口，轻轻抚平袖子，呈现面料的柔软质感与上身版型。最后正面中景微笑停留，搭配简洁长裤，整体自然清爽。如有服装参考图，按图还原 T 恤的颜色、图案、版型、领口和面料细节，确保开箱与试穿镜头一致。画面不添加文字或水印。"
  },
  {
    "id": "satin-skirt-texture",
    "audiences": [
      "女装"
    ],
    "categories": [
      "裙装"
    ],
    "styles": [
      "面料特写"
    ],
    "keywords": [
      "半身裙",
      "半裙",
      "裙子"
    ],
    "addedOn": "2026-12-18",
    "title": "缎面裙质感展示",
    "description": "近拍轻捏裙摆，再以全身镜头展示缎面光泽与垂坠。",
    "videoUrl": "https://local-drive-20261216-xiaolu.oss-cn-beijing.aliyuncs.com/2026-12-18/fac690a0-097c-4a82-a65c-4140e59aaa61/7702d408-065a-4fe7-8313-118035e10f1d.mp4",
    "duration": 10,
    "ratio": "9:16",
    "prompt": "生成竖屏半裙面料展示视频。开场用近景拍摄手指轻轻捏起并松开缎面裙摆，呈现柔和光泽、细腻褶皱与自然回落。随后切到成年模特在白色摄影棚中的全身画面，搭配简洁衬衫和高跟鞋，低头轻提两侧裙摆后松开，再自然站立展示裙长、腰线、垂坠和轻微摆动。使用柔和侧光保留面料的高光细节，镜头从特写平稳过渡到全身。如有服装参考图，按图还原半裙的颜色、剪裁、长度和质感，保持各镜头一致。画面不添加文字或水印。"
  }
];
