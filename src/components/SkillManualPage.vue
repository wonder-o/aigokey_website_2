<template>
  <div class="manual-page" :data-manual="manual.slug">
    <SiteHeader @trial="$router.push('/free-trial/')" />
    <main id="manual-top">
      <header class="manual-heading">
        <div class="manual-container">
          <nav class="manual-breadcrumb" aria-label="当前位置">
            <router-link :to="'/' + manual.slug + '-skill/'"><ArrowLeft :size="14" />{{ industryLabel }} Skill</router-link>
            <span aria-hidden="true">/</span><span>使用手册</span>
          </nav>
          <p class="manual-eyebrow">{{ manual.skill }} · 使用手册</p>
          <h1>{{ manual.title }}</h1>
          <p class="manual-description">{{ manual.description }}</p>
          <div class="manual-meta"><BookOpen :size="16" /><span>完整内容在线阅读</span><span>目录跳转</span><span>指令可复制</span></div>
        </div>
      </header>
      <div class="manual-container manual-layout">
        <aside class="manual-sidebar">
          <div class="manual-sidebar-top">
            <h2>手册目录</h2>
            <a class="manual-top-link" href="#manual-top" @click.prevent="goTop">回到顶部 <ArrowUp :size="13" /></a>
          </div>
          <label for="manual-search">搜索本手册</label>
          <div class="manual-search"><Search :size="16" aria-hidden="true" /><input id="manual-search" v-model="query" type="search" placeholder="输入场景、任务或关键词" /><button v-if="query" type="button" aria-label="清除搜索" @click="query = ''"><X :size="15" /></button></div>
          <p class="manual-result-count" role="status">{{ query.trim() ? '找到 ' + visibleSections.length + ' 个相关章节' : '共 ' + manual.sections.length + ' 个章节' }}</p>
          <nav class="manual-toc" aria-label="手册章节">
            <a v-for="item in visibleSections" :key="item.id" :href="'#' + item.id" :class="{ 'is-current': currentSection === item.id }" :aria-current="currentSection === item.id ? 'location' : undefined" @click.prevent="goSection(item.id)"><small>{{ item.category }}</small><span>{{ item.title }}</span></a>
          </nav>
        </aside>
        <div class="manual-reading">
          <p class="manual-reading-note">查找当前任务，替换示例中的材料后再发送。复制和搜索只在当前网页进行，执行生成任务请回到已配置 Skill 的 Agent。</p>
          <div v-if="!visibleSections.length" class="manual-empty"><Search :size="28" /><h2>没有找到相关内容</h2><p>试试更短的关键词，或清除搜索继续阅读。</p><button class="manual-button" type="button" @click="query = ''">清除搜索</button></div>
          <section v-for="item in visibleSections" :id="item.id" :key="item.id" class="manual-section" :aria-labelledby="item.id + '-title'">
            <header class="manual-section-heading"><p>{{ item.category }}</p><h2 :id="item.id + '-title'" tabindex="-1">{{ item.title }}</h2><a :href="'#' + item.id" :aria-label="'定位到' + item.title" @click.prevent="goSection(item.id)"><Link2 :size="16" /></a></header>
            <div class="manual-content" @click="handleContentClick" v-html="item.html"></div>
          </section>
          <nav class="manual-other" aria-label="其他行业手册"><h2>其他行业使用手册</h2><div><router-link v-for="item in otherManuals" :key="item.slug" :to="'/' + item.slug + '-skill/manual/'">{{ item.label }} <ArrowUpRight :size="15" /></router-link></div></nav>
        </div>
      </div>
    </main>
    <SiteFooter />
    <p v-if="copyStatus" class="manual-toast" role="status" aria-live="polite">{{ copyStatus }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { ArrowLeft, ArrowUp, ArrowUpRight, BookOpen, Link2, Search, X } from '@lucide/vue'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import { manualLinks, type SkillManual } from '@/data/skill-manual'

const { manual } = defineProps<{ manual: SkillManual }>()
const router = useRouter()
const route = useRoute()
const query = ref('')
const copyStatus = ref('')
const currentSection = computed(() => route.hash.slice(1))
const industryLabel = computed(() => manualLinks.find(item => item.slug === manual.slug)?.label || '')
const otherManuals = computed(() => manualLinks.filter(item => item.slug !== manual.slug))
const visibleSections = computed(() => {
  const words = query.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  return manual.sections.filter(item => words.every(word => (item.title + ' ' + item.category + ' ' + item.text).toLocaleLowerCase().includes(word)))
})
let copyTimer: ReturnType<typeof setTimeout> | undefined
let lastCopyButton: HTMLButtonElement | undefined
function resetCopy() {
  if (lastCopyButton?.isConnected) lastCopyButton.textContent = '复制指令'
  lastCopyButton = undefined
  copyStatus.value = ''
}
async function goSection(id: string) {
  query.value = ''
  await nextTick()
  await router.replace({ hash: '#' + id })
  document.getElementById(id)?.scrollIntoView()
  document.getElementById(id + '-title')?.focus({ preventScroll: true })
}
async function goTop() {
  query.value = ''
  await router.replace({ hash: '' })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
async function handleContentClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) return
  const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]')
  if (link) {
    event.preventDefault()
    await goSection(link.hash.slice(1))
    return
  }
  const button = event.target.closest<HTMLButtonElement>('button[data-copy]')
  if (!button) return
  const target = button.closest('.copy-block')?.querySelector<HTMLElement>('[data-copy-text]')
  if (!target) return
  clearTimeout(copyTimer)
  resetCopy()
  try {
    await navigator.clipboard.writeText(target.innerText.trim())
    button.textContent = '已复制'
    lastCopyButton = button
    copyStatus.value = '指令已复制，可以粘贴到 Agent 中使用。'
  } catch {
    copyStatus.value = '复制失败，请选中指令文字手动复制。'
  }
  copyTimer = setTimeout(resetCopy, 3000)
}
onBeforeUnmount(() => { clearTimeout(copyTimer) })
useHead(() => ({
  title: manual.title + ' - AIGOKEY',
  meta: [{ name: 'description', content: manual.description }],
}))
</script>

<style scoped>
.manual-page { --manual-accent: #bc563c; --manual-tint: #fff4ed; color: #183044; background: #fff; }
.manual-page[data-manual="merch"] { --manual-accent: #116f65; --manual-tint: #edf9f5; }
.manual-page[data-manual="desking"] { --manual-accent: #1a5d99; --manual-tint: #edf6ff; }
.manual-page[data-manual="k12"] { --manual-accent: #6746ac; --manual-tint: #f5f0fc; }
.manual-container { width: min(1280px, calc(100% - 64px)); margin: 0 auto; }
.manual-heading { padding: 32px 0 42px; border-bottom: 1px solid #dce5ec; background: linear-gradient(120deg, var(--manual-tint), #fff 80%); }
.manual-breadcrumb { display: flex; align-items: center; gap: 12px; font-size: 13px; color: #5b6874; }
.manual-breadcrumb a { display: inline-flex; align-items: center; gap: 7px; color: var(--manual-accent); font-weight: 750; }
.manual-eyebrow { margin: 36px 0 12px; font: 700 12px/1.6 'Cascadia Code', Consolas, monospace; letter-spacing: .08em; color: var(--manual-accent); }
.manual-heading h1 { margin: 0; font-size: clamp(28px, 3.5vw, 44px); font-weight: 850; line-height: 1.25; letter-spacing: -.035em; }
.manual-description { max-width: 800px; margin: 18px 0 0; color: #526779; font-size: 16px; line-height: 1.9; }
.manual-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 18px; margin-top: 24px; color: #62788a; font-size: 12px; }
.manual-meta svg { color: var(--manual-accent); }
.manual-layout { display: grid; grid-template-columns: 260px minmax(0, 1fr); align-items: start; gap: 64px; padding-top: 40px; padding-bottom: 80px; }
.manual-sidebar { position: sticky; top: 100px; min-width: 0; }
.manual-sidebar-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 22px; }
.manual-sidebar h2 { font-size: 16px; font-weight: 800; }
.manual-top-link { display: flex; align-items: center; gap: 4px; color: #6a7a89; font-size: 11px; }
.manual-sidebar label { display: block; font-size: 12px; font-weight: 700; margin-bottom: 8px; }
.manual-search { display: flex; align-items: center; gap: 8px; padding: 10px; border: 1px solid #c8d8e5; border-radius: 6px; color: #7a8d9b; background: #fff; }
.manual-search:focus-within { border-color: var(--manual-accent); box-shadow: 0 0 0 2px var(--manual-tint); }
.manual-search input { min-width: 0; width: 100%; color: #183044; font-size: 13px; outline: none; background: transparent; }
.manual-search button { display: grid; place-items: center; border: 0; cursor: pointer; background: none; }
.manual-search input::-webkit-search-cancel-button { display: none; }
.manual-result-count { margin: 10px 0 15px; font-size: 11px; color: #637b8d; }
.manual-toc { display: grid; gap: 3px; max-height: calc(100dvh - 285px); overflow-y: auto; padding-right: 8px; scrollbar-width: thin; }
.manual-toc a { display: grid; gap: 3px; padding: 10px 12px; border-left: 2px solid transparent; border-radius: 0 5px 5px 0; line-height: 1.55; font-size: 13px; }
.manual-toc small { font-size: 10px; color: #718291; }
.manual-toc a:hover, .manual-toc a.is-current { color: var(--manual-accent); background: var(--manual-tint); border-left-color: var(--manual-accent); }
.manual-reading { min-width: 0; max-width: 880px; }
.manual-reading-note { margin: 0 0 30px; border: 1px solid #d8e5ef; padding: 15px 18px; border-radius: 6px; background: #f7fbff; color: #536b7d; font-size: 13px; line-height: 1.85; }
.manual-section { scroll-margin-top: 100px; padding: 0 0 48px; margin-bottom: 36px; border-bottom: 1px solid #dce5ec; }
.manual-section-heading { position: relative; padding-right: 30px; margin-bottom: 25px; }
.manual-section-heading p { color: var(--manual-accent); font-size: 11px; font-weight: 750; margin-bottom: 8px; }
.manual-section-heading h2 { font-size: clamp(23px, 2.4vw, 30px); line-height: 1.45; font-weight: 800; letter-spacing: -.025em; }
.manual-section-heading > a { position: absolute; right: 0; top: 30px; padding: 4px; color: #8295a4; }
.manual-other h2 { font-size: 19px; font-weight: 800; margin-bottom: 20px; }
.manual-other > div { display: flex; flex-wrap: wrap; gap: 12px; }
.manual-other a, .manual-button { display: inline-flex; align-items: center; justify-content: center; gap: 16px; border: 1px solid #d2e0eb; border-radius: 6px; padding: 12px 16px; color: var(--manual-accent); background: #fff; font-size: 13px; font-weight: 750; cursor: pointer; }
.manual-empty { display: grid; justify-items: center; gap: 18px; padding: 64px 16px; color: #5b6874; text-align: center; }
.manual-empty h2 { color: #183044; font-size: 23px; font-weight: 800; }
.manual-toast { position: fixed; bottom: 24px; left: 50%; z-index: 100; transform: translateX(-50%); width: max-content; max-width: 90vw; padding: 13px 20px; border-radius: 7px; background: #132231; color: white; font-size: 13px; box-shadow: 0 5px 25px #13223133; }
:deep(.manual-content) { font-size: 15px; line-height: 1.95; color: #354f62; overflow-wrap: anywhere; }
:deep(.manual-content p) { margin: 13px 0; }
:deep(.manual-content h3) { margin: 32px 0 14px; font-size: 20px; font-weight: 800; color: #183044; line-height: 1.5; }
:deep(.manual-content h4) { margin: 25px 0 12px; font-size: 17px; font-weight: 800; color: #183044; }
:deep(.manual-content a) { color: var(--manual-accent); text-decoration: underline; text-underline-offset: 3px; }
:deep(.manual-content ul), :deep(.manual-content ol) { padding-left: 24px; margin: 15px 0; }
:deep(.manual-content ul) { list-style: disc; }
:deep(.manual-content ol) { list-style: decimal; }
:deep(.manual-content li + li) { margin-top: 8px; }
:deep(.manual-content .lead), :deep(.manual-content .note), :deep(.manual-content aside) { padding: 16px 20px; margin: 20px 0; border-radius: 6px; background: var(--manual-tint); }
:deep(.manual-content .check) { color: #5b6874; font-size: 13px; border-top: 1px dashed #d2dfe9; padding-top: 12px; }
:deep(.manual-content .check b) { margin-right: 10px; color: var(--manual-accent); }
:deep(.manual-content article) { padding-bottom: 16px; margin-bottom: 24px; }
:deep(.manual-content .head) { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
:deep(.manual-content .head h3) { flex: 1; min-width: 150px; }
:deep(.manual-content .head em), :deep(.manual-content .head small), :deep(.manual-content .meta) { font-size: 12px; font-style: normal; color: var(--manual-accent); }
:deep(.manual-content .meta) { margin-top: 30px; }
:deep(.manual-content .table-scroll) { max-width: 100%; overflow-x: auto; margin: 24px 0; border: 1px solid #d5e1eb; border-radius: 6px; scrollbar-width: thin; }
:deep(.manual-content table) { width: 100%; min-width: 420px; border-collapse: collapse; text-align: left; font-size: 14px; }
:deep(.manual-content th), :deep(.manual-content td) { border-bottom: 1px solid #e1eaf1; padding: 13px 16px; vertical-align: top; }
:deep(.manual-content th) { background: #f2f7fb; color: #234259; font-weight: 750; min-width: 130px; }
:deep(.manual-content tr:last-child td), :deep(.manual-content tr:last-child th) { border-bottom: 0; }
:deep(.manual-content code) { font: .88em/1.8 'Cascadia Code', Consolas, monospace; color: #234a65; }
:deep(.manual-content pre), :deep(.manual-content blockquote), :deep(.manual-content .prompt), :deep(.manual-content .sample) { white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; margin: 0; }
:deep(.manual-content .copy-block) { position: relative; border: 1px solid #d8e4ed; border-left: 3px solid var(--manual-accent); border-radius: 0 6px 6px 0; padding: 50px 20px 20px; margin: 18px 0; background: #f5f9fc; }
:deep(.manual-copy) { position: absolute; top: 10px; right: 12px; border: 1px solid #cfdee8; border-radius: 4px; padding: 3px 10px; font-size: 11px; font-weight: 750; color: var(--manual-accent); background: white; cursor: pointer; }
:deep(.manual-copy:hover) { border-color: var(--manual-accent); }
:deep(.manual-content .directory), :deep(.manual-content .jumps) { display: grid; gap: 12px; }
:deep(.manual-content .directory a), :deep(.manual-content .jumps a) { display: grid; padding: 12px 16px; border: 1px solid #d8e4ed; border-radius: 5px; text-decoration: none; }
:deep(.manual-content .directory span) { color: #60768a; font-size: 13px; }
:deep(.manual-content svg) { display: block; max-width: 440px; width: 100%; height: auto; margin: 28px auto; }
:deep(.manual-content .label) { font-size: 12px; color: var(--manual-accent); font-weight: 750; }
:deep(.manual-content .groupdesc) { color: #657b8e; font-size: 14px; }
.manual-page a:focus-visible, .manual-page button:focus-visible, :deep(.manual-copy:focus-visible) { outline: 2px solid var(--manual-accent); outline-offset: 4px; }
@media (max-width: 1000px) { .manual-layout { grid-template-columns: 225px minmax(0, 1fr); gap: 36px; } }
@media (max-width: 820px) {
  .manual-container { width: calc(100% - 32px); }
  .manual-heading { padding: 24px 0 30px; }
  .manual-eyebrow { margin-top: 28px; }
  .manual-layout { display: block; padding-top: 24px; }
  .manual-sidebar { position: static; padding-bottom: 20px; margin-bottom: 30px; border-bottom: 1px solid #dce5ec; }
  .manual-sidebar-top { margin-bottom: 18px; }
  .manual-toc { max-height: 190px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .manual-toc a { font-size: 12px; }
  .manual-section { scroll-margin-top: 138px; padding-bottom: 32px; }
  :deep(.manual-content) { font-size: 14px; }
  :deep(.manual-content .copy-block) { padding: 48px 14px 16px; }
}
@media (prefers-reduced-motion: reduce) { .manual-page { scroll-behavior: auto; } }
@media print { .manual-sidebar, .manual-other, .manual-toast, :deep(.manual-copy) { display: none; } .manual-layout { display: block; } .manual-section { break-inside: auto; } }
</style>
