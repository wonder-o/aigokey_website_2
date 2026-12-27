<template>
  <IndustrySkillPage :page="page" />
</template>

<script setup lang="ts">
import IndustrySkillPage from '@/components/IndustrySkillPage.vue'
import type { IndustrySkill } from '@/data/industry-skill'

const page: IndustrySkill = {
  id: 'agk2fashion',
  industry: '服装',
  description: '面向服装设计、电商与品牌团队的 agk2fashion Skill 解决方案。用自然语言完成安装配置，查看服装企划、商品图、穿搭与短片制作指令，在线查阅完整使用手册。',
  manualPath: '/fashion-skill/manual/',
  images: [
    { src: '/assets/studio/looks/runway.webp', alt: '服装上身拍摄示例' },
    { src: '/assets/studio/looks/mirror.webp', alt: '日常穿搭内容示例' },
    { src: '/assets/studio/inspiration/fashion.webp', alt: '品牌服装视觉示例' },
  ],
  eyebrow: 'AIGOKEY FASHION WORKFLOW',
  headline: '把服装创意，',
  highlight: '变成可交付素材',
  intro: '在 Codex、WorkBuddy、千问办公、豆包工作等 Agent 里用自然语言推进款式企划、商品图和品牌短片。把原衣、搭配与镜头需求说清楚，再逐步确认每一张图。',
  setup: '开始服装创作。',
  task: '服装任务',
  instructions: '附上获授权的图片，再把下面的款式信息和要求换成自己的内容。无需手动拼装终端命令。',
  manualTitle: '完整服装行业使用手册',
  manualSummary: '完整收录 8 套工作流和 112 条指令，支持章节跳转、全文搜索与指令复制。',
  rolesTitle: '把服装流程，',
  rolesSubtitle: '变成可沟通的画面。',
  rolesIntro: '让设计、商品、版房和营销围绕款式图与明确的视觉目标协作，先确认方向，再制作所需素材。',
  workflowTitle: '把商品任务说清楚，',
  workflowSubtitle: '让视觉创作向前一步。',
  workflowIntro: '先用自然语言写清主体、款式细节、图片用途和允许变化的部分。确认生成图后，再把它作为首帧制作视频。',
  review: 'AI 画面适合用于提案与素材探索。商品颜色、面料、版型和尺寸需以实物验收。',
  cta: '从安装服装 Skill 开始，',
  ctaSubtitle: '把更多时间留给款式判断。',
  promptSamples: [
    { title: '服装上身图', prompt: '用 agk2fashion。以我上传的图 1 为唯一款式依据，为款号 JK-026 生成 1 张 3:4 竖版电商上身图。保留短款衣长、立领、四合扣门襟、两个斜插袋和袖袢。成年模特自然站立，浅灰影棚背景。从头到大腿取景。只做一张图，完成后先停下来让我检查细节。' },
    { title: '直播穿搭方案', prompt: '用 agk2fashion。围绕我上传的浅蓝衬衫，为直播讲解写三套通勤穿搭。每套说清下装、鞋包、适合场景和最值得近拍的一个衣服细节。保留尖领、七粒门襟扣、左胸单口袋和袖口双扣。先只写方案，不生成图片，不推测面料卖点。' },
    { title: '成图延伸短片', prompt: '用 agk2fashion。直接使用刚才确认的上身图作为首帧，不重新生成图片。制作 1 条 5 秒、9:16 竖版短片。模特轻轻整理领口后放下手，镜头缓慢推进。保持服装细节与背景稳定。完成后保存视频并告诉我文件位置和任务号。' },
  ],
  roles: [
    { number: '01', title: '商品企划', copy: '整理款式方向、搭配和主视觉想法，让团队先对齐可见的提案画面。' },
    { number: '02', title: '设计与版房', copy: '围绕领型、门襟、口袋、辅料与衣长表达设计重点，辅助款式沟通与修改。' },
    { number: '03', title: '电商与直播', copy: '准备上身图、穿搭内容与商品展示方向，补充上新和直播讲款素材。' },
    { number: '04', title: '品牌与营销', copy: '从确认后的成图延伸短片，为社媒内容、活动预热和品牌传播探索视觉方案。' },
  ],
  benefits: [
    { label: '01 / ALIGN', title: '把抽象想法变成可讨论的画面', copy: '设计、商品和营销围绕款式、场景与构图沟通，减少只用文字往返描述。' },
    { label: '02 / EXPLORE', title: '先验证方向，再投入拍摄资源', copy: '用有限的样图比较主视觉和搭配方向，帮助团队优先讨论重点款。' },
    { label: '03 / EXTEND', title: '让图片自然衔接短视频', copy: '复用已确认的图片做首帧，按需补充动作和运镜描述，延续素材方向。' },
  ],
}
</script>
