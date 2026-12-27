<template>
  <IndustrySkillPage :page="page" />
</template>

<script setup lang="ts">
import IndustrySkillPage from '@/components/IndustrySkillPage.vue'
import type { IndustrySkill } from '@/data/industry-skill'

const page: IndustrySkill = {
  id: 'agk2merch',
  industry: '文创',
  description: '下载 agk2merch 文创行业 Skill，在线查阅使用手册。通过纹样应用、茶礼包装、博物馆周边和展览短片案例，学习配置 AIGOKEY 并分步制作文创素材。',
  manualPath: '/merch-skill/manual/',
  images: [
    { src: '/assets/image-prompts/106.webp', alt: '花鸟主题浮雕工艺设计' },
    { src: '/assets/image-prompts/116.webp', alt: '对称排列的蓝色孔雀装饰纹样' },
    { src: '/assets/industry/ceramics.webp', alt: '陶瓷花器与木质底座组合' },
  ],
  eyebrow: 'AIGOKEY MERCH WORKFLOW',
  headline: '从一枚纹样，',
  highlight: '到一套文创周边',
  intro: '把获授权的纹样或实拍图交给 agk2merch，说明哪些细节必须保留。在 Agent 对话里比较包装方案、为商品换景，再用选定的画面制作展览短片。',
  setup: '开始文创设计。',
  task: '文创项目',
  instructions: '把示例中的产品、纹样和发布渠道换成你的项目资料。需要先选图时，请分步调用，完整流程会连续生成图片和视频。',
  manualTitle: '文创行业使用手册',
  manualSummary: '完整收录 14 个岗位案例，涵盖产品提案、非遗工艺分镜、文旅宣传与发布审核，可在线查阅和复制。',
  rolesTitle: '同一份文化素材，',
  rolesSubtitle: '不同的设计任务。',
  rolesIntro: '先标明原图出处与授权范围。设计师关注纹样和材质，策展人核对藏品信息，运营人员再按发布渠道调整画幅。',
  workflowTitle: '做一款博物馆随行杯，',
  workflowSubtitle: '先看纹样，再看动效。',
  workflowIntro: '提供杯子实拍图和审定的纹样稿，分别说明两张图的用途。先检查静帧，选定后再安排反光与运镜。',
  review: '发布前请逐项对照原稿。馆藏编号、展签、商标与条码由设计师排版，产品材质和工艺以实物打样为准。',
  cta: '安装文创 Skill，',
  ctaSubtitle: '试做第一张产品提案图。',
  promptSamples: [
    { title: '茶礼系列包装提案', prompt: '用 agk2merch 为春茶礼盒写两份包装设计提示词，一份做抽屉纸盒，一份做圆筒纸罐。统一用青绿、米白和铜金色，原创茶山图形，留出正面标签区。分别说明纸张压纹和烫金位置。只给文字，暂不出图。' },
    { title: '刺绣香囊换景', prompt: '用 agk2merch 编辑我附上的香囊实拍图。把香囊放在江南园林的木案上，晨光透过纸窗，背景有一枝虚化的梅花。只改环境和光线，保持刺绣、绳结、颜色和轮廓不变。另存一张无字商品图，不做视频。' },
    { title: '展览开场短片', prompt: '用 agk2merch，把已审定的青花瓷展览主视觉直接作为首帧，生成一条 8 秒、16:9 的大屏短片。保持器形和釉色，让背景海面泛起微光，镜头缓慢推进后停住。保留标题区，不添加铭文或展签。返回视频路径和任务号。' },
  ],
  roles: [
    { number: '01', title: '产品与包装设计', copy: '把同一套纹样放到杯身、纸盒和提袋上，比较不同材质上的图案比例与留白。' },
    { number: '02', title: '博物馆策展', copy: '以授权藏品照为依据，设计展览开场画面、大屏动态和亲子活动报名配图。' },
    { number: '03', title: '非遗与工艺', copy: '把工艺拆成准备、制作、局部特写和成品四幕，交给传承人逐幕核对工具与手法。' },
    { number: '04', title: '文旅与品牌运营', copy: '从一张节庆主视觉延展出横版海报、竖版封面和社交短片，保留活动信息区。' },
  ],
  benefits: [
    { label: '01 / REFERENCE', title: '指明哪张图决定造型', copy: '用产品照确定杯身比例、杯盖结构与配色，纹样稿只决定装饰带。列出不能改的转角和线条。' },
    { label: '02 / REVIEW', title: '先看一张正面图', copy: '用柔和侧光呈现金属质感，杯子略偏右，左侧留标题区。放大核对纹样是否连贯、杯盖是否变形。' },
    { label: '03 / MOTION', title: '让反光沿纹样移动', copy: '用选定画面做首帧，保持杯子静止，镜头轻推，最后停在正面，方便后期加入产品名。' },
  ],
}
</script>
