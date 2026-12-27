<template>
  <IndustrySkillPage :page="page" />
</template>

<script setup lang="ts">
import IndustrySkillPage from '@/components/IndustrySkillPage.vue'
import type { IndustrySkill } from '@/data/industry-skill'

const page: IndustrySkill = {
  id: 'agk2k12',
  industry: 'K12 教育',
  description: '下载 agk2k12 K12 教育行业 Skill，在线查阅教师使用手册。通过备课提问、课件插图和科学导入短片示例，了解安装配置、材料脱敏与教学内容复核。',
  manualPath: '/k12-skill/manual/',
  images: [
    { src: '/assets/industry/classroom.webp', alt: '教室里的师生互动' },
    { src: '/assets/image-prompts/126.webp', alt: '用于观察和表达练习的花园插画' },
    { src: '/assets/industry/books.webp', alt: '桌上翻开的教学参考书' },
  ],
  eyebrow: 'AIGOKEY K12 WORKFLOW',
  headline: '从一个问题，',
  highlight: '备好一堂课',
  intro: '告诉 agk2k12 你教几年级、这节课要让学生学会什么。先设计能引出思考的追问，再按课堂需要制作课件插图、演示短片和分层练习。',
  setup: '开始课堂备课。',
  task: '教学任务',
  instructions: '优先使用虚构或去身份信息的材料。上传前去掉学生姓名、正脸、学号、校徽、成绩与家庭信息，并确认学校许可和教材授权。',
  manualTitle: 'K12 教育工作场景使用手册',
  manualSummary: '按备课、学科教学、班主任工作与教研分类，完整收录 149 条场景指令，支持在线搜索与复制。',
  rolesTitle: '从课堂提问，',
  rolesSubtitle: '到家校沟通。',
  rolesIntro: '同一节课可以准备面向学生的任务单、面向教师的观察表和面向家长的活动说明。先说清读者，再决定材料的深度与形式。',
  workflowTitle: '同样是二分之一，',
  workflowSubtitle: '纸条会一样长吗？',
  workflowIntro: '三年级数学活动用两条不同长度的纸，让学生经历预测、对折和比较。先请助手准备活动脚本，再由教师用实物验证。',
  review: '公式、答案、引文和实验条件由任课教师逐项核实。生成画面仅作教学示意，对外发布的内容须经学校授权负责人审核。',
  cta: '安装 K12 教育 Skill，',
  ctaSubtitle: '从下一堂课的提问开始。',
  promptSamples: [
    { title: '五年级科学课追问', prompt: '用 agk2k12 设计一段五年级科学讨论。种子发芽一定需要阳光吗？针对“需要”“不需要”“看情况”三种回答，各写一句中性回应、一个追问和一组可以比较的观察条件。提示学生说明种子种类和观察期限。只给文字，先不揭晓结论。' },
    { title: '给旧课件留出题目区', prompt: '用 agk2k12 编辑我附上的已获授权的无字操场插画。保持看台和跑道的透视，把前景器材移到右下角，左半边留浅色空白。保持横构图，不添加人物、校名或题目。只另存一张副本，等我检查。' },
    { title: '课堂预测短片', prompt: '用 agk2k12 为小学科学课制作一条 6 秒、16:9 的无声导入短片。固定机位，桌上有一张纸和一块小木块。画面边缘的风扇开始转动，纸角轻颤，木块静止。停在纸还没被吹走时，不加字幕。返回文件路径，方便我在第 4 秒暂停提问。' },
  ],
  roles: [
    { number: '01', title: '学科教师', copy: '围绕学习目标准备导入问题、操作活动和课后练习，分开输出学生任务与教师参考答案。' },
    { number: '02', title: '班主任', copy: '根据去身份信息的课堂观察起草家校沟通稿，写清具体表现、已提供的帮助和想了解的问题。' },
    { number: '03', title: '教研组', copy: '为公开课设计观察记录表，把学生发言、解题过程与下一轮教学调整联系起来。' },
    { number: '04', title: '校务与课程团队', copy: '整理课程资源目录、活动通知和汇报提纲，给需要校方确认的数据与制度原文留出位置。' },
  ],
  benefits: [
    { label: '01 / PREDICT', title: '先记录每个人的猜想', copy: '展示两条不同长度的纸。请学生预测各自的一半是否一样长，并说出理由。教师先记录，不急着公布答案。' },
    { label: '02 / COMPARE', title: '对折后再对齐起点', copy: '分别对折两张纸，让学生检查两端是否重合。把折好的纸条一端对齐，观察另一端相差多少。' },
    { label: '03 / REFLECT', title: '换成同样长的纸条', copy: '再做一次对照，让学生用自己的话解释，每次所说的“一半”是哪一整条纸的一半。' },
  ],
}
</script>
