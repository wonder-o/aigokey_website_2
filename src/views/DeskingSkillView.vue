<template>
  <IndustrySkillPage :page="page" />
</template>

<script setup lang="ts">
import IndustrySkillPage from '@/components/IndustrySkillPage.vue'
import type { IndustrySkill } from '@/data/industry-skill'

const page: IndustrySkill = {
  id: 'agk2desking',
  industry: '办公家具',
  description: '安装 agk2desking 办公家具行业 Skill，在线查阅使用手册。用现场照、家具实拍和色板制作会议室效果图、工位选色方案与办公椅上新素材。',
  manualPath: '/desking-skill/manual/',
  images: [
    { src: '/assets/industry/chair.webp', alt: '浅灰软包座椅与木质椅脚' },
    { src: '/assets/industry/meeting.webp', alt: '临窗会议室桌椅布置' },
    { src: '/assets/industry/lounge.webp', alt: '办公室洽谈区的座椅与灯具' },
  ],
  eyebrow: 'AIGOKEY DESKING WORKFLOW',
  headline: '从一张现场照，',
  highlight: '看家具进场效果',
  intro: '把办公室现场照、桌椅实拍和色板交给 agk2desking。保留窗户、立柱和走道，先试放一组工位，再让客户在同一视角下比较两种饰面。',
  setup: '试做空间方案。',
  task: '办公家具需求',
  instructions: '第一条指令无需附图。涉及客户现场时，请先遮挡人脸、屏幕和门禁信息，移除地址与报价。图片缩放和圈注检查需要 Pillow。',
  manualTitle: '办公家具行业使用手册',
  manualSummary: '从会议室练习开始，详解客户选色、网椅上新与展会短片，并附 84 条场景指令和交付检查要点。',
  rolesTitle: '从客户询盘，',
  rolesSubtitle: '到进场验收。',
  rolesIntro: '销售先整理客户要决定的问题，设计师用局部效果图讨论布局。产品细节、报价和验收依据分别回到实拍、清单和图纸核对。',
  workflowTitle: '同一组桌椅，',
  workflowSubtitle: '只换桌面木色。',
  workflowIntro: '客户想让 24 人研发办公室更温暖。先试一组六人位，比较浅橡木与胡桃木，再决定是否扩展到整个办公区。',
  review: '请把生成效果图标为示意。实际尺寸、通道宽度和安装可行性须经现场复尺与图纸复核，颜色以实物色板为准。',
  cta: '安装办公家具 Skill，',
  ctaSubtitle: '先给客户看一组工位。',
  promptSamples: [
    { title: '会议室配色练习', prompt: '用 agk2desking 生成一张 1536×1024 的横版会议室概念图。浅橡木圆桌居中，四把灰蓝色四脚椅均匀围坐，右侧窗光，白墙背景，无人无字。只保存一张图到练习目录，返回路径，不做视频。' },
    { title: '只换坐垫颜色', prompt: '用 agk2desking 编辑上一步的会议室图片。先核对是否有四把椅子，数量不对就报告问题并停下。只把四个坐垫改为橄榄绿，保持靠背、椅脚、桌面、光线与机位不变。另存为练习_B.png，保留原图。' },
    { title: '网椅白底主图', prompt: '用 agk2desking，以我附上的 C07 网椅斜侧实拍为依据，制作一张 1024×1024 白底主图。保留椅背网孔、腰靠边界、扶手连接件与脚轮。整椅入画，脚下有轻微阴影。只输出 C07_main_v01.png，等我核对。' },
  ],
  roles: [
    { number: '01', title: '销售与客户沟通', copy: '从简报里分出已知需求和待确认项，追问同时到岗人数、现有家具与平面图。' },
    { number: '02', title: '空间设计', copy: '在现场照里试放工位、前台和会议桌，保留柱位与动线，标出需要复尺的位置。' },
    { number: '03', title: '产品与电商', copy: '从多角度实拍中选择主图和细节图，用已确认的规格写卖点，再准备上新短片。' },
    { number: '04', title: '项目交付', copy: '按清单编号整理进场顺序、验收项目和售后记录，让每个待办都能对应到实物。' },
  ],
  benefits: [
    { label: '01 / LAYOUT', title: '定好机位和座位数', copy: '以现场照为底图，用桌组和椅子实拍确定造型。在窗边放两排对坐工位，每排三席，保留原地毯和走道。' },
    { label: '02 / FINISH', title: '另存一版胡桃木桌面', copy: '选定布局后，用色板只替换桌面木纹，保留黑色斜脚、屏风、座椅和机位，原图留作对照。' },
    { label: '03 / COMPARE', title: '请客户确认色调', copy: '并排检查两张图里的桌椅数量、立柱位置和家具结构。确认只有木色变化，再让客户选出偏好的明暗与冷暖。' },
  ],
}
</script>
