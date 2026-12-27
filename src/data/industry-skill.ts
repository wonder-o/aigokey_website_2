type SkillImage = { src: string; alt: string }

export interface IndustrySkill {
  id: string
  industry: string
  description: string
  manualPath: string
  images: [SkillImage, SkillImage, SkillImage]
  eyebrow: string
  headline: string
  highlight: string
  intro: string
  setup: string
  task: string
  instructions: string
  manualTitle: string
  manualSummary: string
  rolesTitle: string
  rolesSubtitle: string
  rolesIntro: string
  workflowTitle: string
  workflowSubtitle: string
  workflowIntro: string
  review: string
  cta: string
  ctaSubtitle: string
  promptSamples: { title: string; prompt: string }[]
  roles: { number: string; title: string; copy: string }[]
  benefits: { label: string; title: string; copy: string }[]
}
