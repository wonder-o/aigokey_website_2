export interface ManualSection {
  id: string
  title: string
  category: string
  html: string
  text: string
  copyCount: number
}

export interface SkillManual {
  slug: string
  skill: string
  title: string
  description: string
  sections: ManualSection[]
}

export const manualLinks = [
  { slug: 'fashion', label: '服装行业' },
  { slug: 'merch', label: '文创行业' },
  { slug: 'desking', label: '办公家具行业' },
  { slug: 'k12', label: 'K12 教育' },
]
