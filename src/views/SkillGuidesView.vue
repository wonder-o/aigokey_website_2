<template>
  <div class="skill-routes" :class="{ 'skill-routes--embedded': embedded }">
    <main id="top" class="skill-routes__main">
      <section class="skill-board" aria-labelledby="board-title">
        <div class="board-heading">
          <div>
            <p class="board-kicker">技能入口 / SKILL ROUTES</p>
            <h1 id="board-title">你想创作什么？</h1>
          </div>
          <p class="board-note">选择一个入口，前往对应的 AGK 技能说明页面。</p>
        </div>

        <div class="skill-grid">
          <router-link
            v-for="(skill, index) in skills"
            :key="skill.path"
            class="skill-card"
            :class="`skill-card--${skill.type}`"
            :to="skill.path"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span class="skill-card__topline">
              <span class="skill-card__index">0{{ index + 1 }} / AGK SKILL</span>
              <ArrowUpRight :size="18" aria-hidden="true" />
            </span>
            <span class="skill-card__icon" aria-hidden="true">
              <Clapperboard v-if="skill.type === 'video'" :size="29" stroke-width="1.7" />
              <ImageIcon v-else :size="29" stroke-width="1.7" />
            </span>
            <span class="skill-card__content">
              <strong>{{ skill.name }}</strong>
              <span>{{ skill.description }}</span>
            </span>
            <span class="skill-card__action">{{ skill.action }} <ArrowUpRight :size="15" aria-hidden="true" /></span>
          </router-link>
        </div>
      </section>

      <section class="skill-note" aria-label="技能说明">
        <Sparkles :size="18" aria-hidden="true" />
        <p>两个技能分别用于视频与图像创作，可进入对应页面查看完整的安装和使用指引。</p>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ArrowUpRight, Clapperboard, Image as ImageIcon, Sparkles } from '@lucide/vue'
import { useHead } from '@unhead/vue'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

useHead({
  title: 'AGK 技能导航 - AIGOKEY',
  meta: [
    { name: 'description', content: '选择 AGK 视频生成技能或图像生成技能，查看对应的安装、配置与使用方法。' },
    { property: 'og:title', content: 'AGK 技能导航 - AIGOKEY' },
    { property: 'og:description', content: 'AGK 视频与图像生成技能入口，前往对应页面查看完整使用指南。' },
  ],
})

const skills = [
  { type: 'video', name: '视频生成技能', description: '使用 agk2video 在 Codex 中生成、编辑与延续视频。', action: '进入 AGK 视频生成', path: '/agk-video/' },
  { type: 'image', name: '图像生成技能', description: '使用 agk2img-skill 在 Codex 中生成、编辑与批量制作图像。', action: '进入 AGK 图像生成', path: '/image-creation/' },
] as const
</script>

<style scoped>
.skill-routes { min-height: 100vh; color: #173247; background: #f5f9fc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
.skill-routes__main { width: min(1180px, calc(100% - 48px)); margin: 0 auto; padding: 68px 0 84px; }
.skill-board { margin-top: 0; }
.board-heading { display: flex; align-items: end; justify-content: space-between; gap: 24px; padding-bottom: 18px; border-bottom: 1px solid #d7e4ec; }
.board-kicker { margin: 0 0 7px; color: #4d91b5; font: 800 11px Consolas, monospace; letter-spacing: .08em; }
.board-heading h1 { margin: 0; color: #173247; font-size: clamp(24px, 3vw, 34px); line-height: 1.2; }
.board-note { max-width: 300px; margin: 0 0 3px; color: #7890a0; font-size: 13px; line-height: 1.6; text-align: right; }
.skill-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 20px; }
.skill-card { position: relative; min-height: 238px; display: grid; grid-template-columns: 66px minmax(0, 1fr); grid-template-rows: auto 1fr auto; gap: 0 17px; padding: 21px 24px; overflow: hidden; border: 1px solid #d7e3eb; border-radius: 7px; color: #173247; background: #fff; box-shadow: 0 10px 24px rgba(31, 75, 106, .05); text-decoration: none; transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease; }
.skill-card::before { position: absolute; inset: 0 auto 0 0; width: 4px; background: #e17c68; content: ''; }
.skill-card:hover, .skill-card:focus-visible { border-color: #86bdd7; box-shadow: 0 16px 32px rgba(31, 75, 106, .12); outline: none; transform: translateY(-4px); }
.skill-card__topline { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; margin-bottom: 19px; color: #8499a7; }
.skill-card__topline > svg { color: #9ab0bc; transition: color .2s ease, transform .2s ease; }
.skill-card:hover .skill-card__topline > svg, .skill-card:focus-visible .skill-card__topline > svg { color: #348eb7; transform: translate(2px, -2px); }
.skill-card__index { font: 700 10px Consolas, monospace; letter-spacing: .08em; }
.skill-card__icon { width: 62px; height: 62px; display: grid; place-items: center; align-self: center; border: 1px solid #f3d5ca; border-radius: 8px; color: #c86c58; background: #fff3ee; }
.skill-card--image::before { background: #7866c9; }
.skill-card--image .skill-card__icon { border-color: #ddd5fa; color: #6f5abb; background: #f4f0ff; }
.skill-card__content { align-self: center; min-width: 0; }
.skill-card__content strong { display: block; color: #1d3b50; font-size: 19px; line-height: 1.35; }
.skill-card__content > span { display: block; margin-top: 8px; color: #78909f; font-size: 12px; line-height: 1.7; }
.skill-card__action { grid-column: 2 / -1; display: inline-flex; align-items: center; justify-content: flex-end; gap: 5px; align-self: end; margin-top: 20px; color: #b86350; font-size: 12px; font-weight: 800; }
.skill-card--image .skill-card__action { color: #7059b6; }
.skill-note { display: flex; align-items: flex-start; gap: 11px; margin-top: 24px; padding: 15px 17px; border: 1px solid #d9e5ec; border-radius: 6px; color: #557180; background: #eef6fa; }
.skill-note svg { flex: 0 0 auto; margin-top: 2px; color: #3f91b3; }
.skill-note p { margin: 0; font-size: 13px; line-height: 1.65; }
.skill-routes--embedded .skill-routes__main { padding-top: 30px; }
@media (max-width: 900px) {
}
@media (max-width: 620px) {
  .skill-routes__main { width: min(100% - 24px, 1180px); padding: 35px 0 58px; }
  .board-heading { display: block; }
  .board-note { margin-top: 10px; text-align: left; }
  .skill-grid { grid-template-columns: 1fr; gap: 11px; }
  .skill-card { min-height: 207px; padding: 19px 18px; }
  .skill-card__content strong { font-size: 17px; }
  .skill-note { padding: 13px 14px; }
}
@media (prefers-reduced-motion: reduce) { .skill-card, .skill-card__topline > svg { transition: none; } }
</style>
