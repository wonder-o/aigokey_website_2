<template>
  <div class="min-h-screen overflow-x-hidden bg-white text-[#111b24]">
    <SiteHeader @trial="$router.push('/free-trial/')" />
    <main class="flex flex-col" :data-skill="page.id">
      <section class="relative isolate order-1 min-h-[min(720px,calc(100vh-72px))] overflow-hidden bg-[#0c1017] text-white">
        <div class="skill-hero-collage">
          <img class="skill-hero-main-image" :src="page.images[0].src" :alt="page.images[0].alt" fetchpriority="high" />
          <div class="skill-hero-side-images">
            <img v-for="image in page.images.slice(1)" :key="image.src" :src="image.src" :alt="image.alt" />
          </div>
        </div>
        <div class="skill-hero-overlay"></div>
        <div class="absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(0deg,rgba(8,12,18,0.86),transparent)]"></div>
        <div class="relative mx-auto flex min-h-[min(720px,calc(100vh-72px))] max-w-[1280px] items-center px-6 py-20 max-[760px]:items-end max-[760px]:px-4 max-[760px]:py-12">
          <div class="max-w-[660px]">
            <p class="mb-5 text-[13px] font-black tracking-[0.18em] text-[color:var(--skill-light)]">{{ page.eyebrow }}</p>
            <h1 class="text-[clamp(32px,9.6vw,44px)] min-[761px]:text-[clamp(44px,6vw,82px)] font-black leading-[1.08]">{{ page.headline }}<br /><span class="text-[color:var(--skill-accent)]">{{ page.highlight }}</span></h1>
            <p class="mt-7 max-w-[560px] text-[18px] leading-[1.8] text-white/80 max-[760px]:text-[16px]">{{ page.intro }}</p>
            <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a class="btn gap-2 border-[var(--skill-accent)] bg-[var(--skill-accent)] text-[#25120f] shadow-lg" href="#setup">开始安装配置 <ArrowDown :size="17" aria-hidden="true" /></a>
              <a class="inline-flex items-center gap-2 py-2 text-[14px] font-bold text-white/85 transition-colors hover:text-white hover:underline hover:underline-offset-4" :href="skillRepository" target="_blank" rel="noopener noreferrer">查看 GitHub <ArrowUpRight :size="16" aria-hidden="true" /></a>
            </div>
          </div>
        </div>
      </section>

      <section class="order-2 border-b border-line bg-white px-6 py-5 max-[760px]:px-4">
        <div class="mx-auto flex max-w-[1280px] items-center justify-between gap-6 max-[760px]:items-start">
          <p class="text-[14px] font-bold leading-[1.55] text-[#3f454a]">先安装 Skill、配置 AIGOKEY 密钥，再用一段自然语言描述{{ page.task }}。</p>
          <a href="#setup" class="shrink-0 text-[14px] font-black text-[color:var(--skill-link)] underline decoration-2 underline-offset-4 max-[560px]:text-[12px]">查看配置步骤</a>
        </div>
      </section>

      <section id="setup" class="order-3 scroll-mt-24 max-[820px]:scroll-mt-32 bg-[#eef6ff] px-6 py-[92px] max-[760px]:px-4 max-[760px]:py-16" style="background-image:linear-gradient(rgba(36,104,242,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(36,104,242,0.07) 1px,transparent 1px);background-size:56px 56px">
        <div class="mx-auto max-w-[1280px]">
          <div class="grid grid-cols-[minmax(0,0.92fr)_minmax(420px,1.08fr)] gap-12 max-[1020px]:grid-cols-1">
            <div>
              <p class="text-[13px] font-black tracking-[0.16em] text-[color:var(--skill-link)]">SETUP IN AGENTS</p>
              <h2 class="mt-4 max-w-[560px] text-[clamp(28px,4.3vw,58px)] font-black leading-[1.08]">配置一次，<br />{{ page.setup }}</h2>
              <p class="mt-5 max-w-[510px] text-[17px] leading-[1.8] text-[#586068]">下载 Skill 或从 GitHub 安装。随后在 Agent 对话中完成密钥设置和本地检查。</p>
              <div class="mt-6 grid gap-3 border border-[#b8d1ef] bg-white px-4 py-4 text-[14px] shadow-[0_8px_22px_rgba(36,104,242,0.08)]">
                <span class="font-black text-[#486078]">开始前准备</span>
                <p class="m-0 leading-7 text-[#586068]">{{ supportedAgents }} · Python 3.10+ · 有对应模型权限的 AIGOKEY API Key</p>
                <a class="inline-flex w-fit items-center gap-2 font-bold text-[color:var(--skill-link)] underline decoration-2 underline-offset-4" :href="skillDownload" download>下载 {{ page.id }} Skill 安装包 <Download :size="15" /></a>
                <a class="inline-flex w-fit items-center gap-2 text-[13px] font-bold text-[#486078] underline underline-offset-4" href="https://www.aigokey.com/codex-help/" target="_blank" rel="noopener noreferrer">Agent 安装帮助 <ArrowUpRight :size="14" /></a>
              </div>
            </div>
            <ol class="grid gap-0 border-t border-black/15">
              <li v-for="step in setupSteps" :key="step.number" class="grid grid-cols-[52px_minmax(0,1fr)] gap-4 border-b border-black/15 py-5 max-[560px]:grid-cols-[40px_minmax(0,1fr)] max-[560px]:gap-3">
                <span class="text-[15px] font-black text-[color:var(--skill-link)]">{{ step.number }}</span>
                <div>
                  <h3 class="text-[19px] font-black">{{ step.title }}</h3>
                  <p class="mt-2 text-[15px] leading-[1.7] text-[#586068]">{{ step.text }}</p>
                  <div class="mt-3 border-l-2 border-[var(--skill-link)] pl-4">
                    <p class="text-[15px] font-bold leading-[1.75] text-[#252a2e]">{{ step.prompt }}</p>
                    <button class="mt-2 inline-flex items-center gap-1.5 text-[12px] font-black text-[color:var(--skill-link)] hover:underline" type="button" @click="copyPrompt(step.prompt, step.number)"><Check v-if="copied === step.number" :size="14" /><Copy v-else :size="14" />{{ copied === step.number ? '已复制' : '复制这句指令' }}</button>
                  </div>
                  <div v-if="step.number === '01'" class="mt-4">
                    <p class="text-[15px] leading-[1.7] text-[#586068]">也可以将下载的 ZIP 作为附件发给 Agent，再说下面这句话。</p>
                    <p class="mt-3 border-l-2 border-[#5a9ee8] pl-4 text-[15px] font-bold leading-[1.7] text-[#252a2e]">{{ archiveInstallPrompt }}</p>
                    <button class="mt-2 inline-flex items-center gap-1.5 text-[12px] font-black text-[color:var(--skill-link)] hover:underline" type="button" @click="copyPrompt(archiveInstallPrompt, 'archive')"><Check v-if="copied === 'archive'" :size="14" /><Copy v-else :size="14" />{{ copied === 'archive' ? '已复制' : '复制附件安装指令' }}</button>
                  </div>
                  <a v-if="step.number === '02'" class="mt-3 inline-flex items-center gap-2 text-[14px] font-bold text-[color:var(--skill-link)] underline underline-offset-4" :href="loginUrl" target="_blank" rel="noopener noreferrer">登录 AIGOKEY <ArrowUpRight :size="14" /></a>
                </div>
              </li>
            </ol>
          </div>

          <section class="mt-14 overflow-hidden border border-[#b8d1ef] bg-white shadow-[0_22px_56px_rgba(36,104,242,0.1)]">
            <div class="flex items-center gap-2 border-b border-[#dce8f5] px-5 py-4"><span class="h-2.5 w-2.5 rounded-full bg-blue"></span><span class="h-2.5 w-2.5 rounded-full bg-[#79d478]"></span><span class="h-2.5 w-2.5 rounded-full bg-[#f4c45d]"></span><span class="ml-3 text-[13px] font-black tracking-[0.08em] text-[#486078]">AGENT WORKSPACE</span></div>
            <div class="p-6 max-[760px]:p-5">
              <h3 class="text-[24px] font-black">用自然语言开始{{ page.task }}</h3>
              <p class="mt-3 text-[16px] leading-[1.7] text-[#586068]">{{ page.instructions }}</p>
              <div class="mt-4 grid gap-5 bg-[#f4f8fd] p-5 max-[760px]:p-4">
                <article v-for="sample in page.promptSamples" :key="sample.title" class="border-b border-[#dce8f5] pb-4 last:border-0 last:pb-0">
                  <div class="flex items-center justify-between gap-4"><h4 class="font-sans text-[15px] font-black text-blue">{{ sample.title }}</h4><button class="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-black text-[color:var(--skill-link)] hover:underline" type="button" @click="copyPrompt(sample.prompt, sample.title)"><Check v-if="copied === sample.title" :size="14" /><Copy v-else :size="14" />{{ copied === sample.title ? '已复制' : '复制' }}</button></div>
                  <p class="mt-2 text-[14px] leading-[1.8] text-[#172a3d]">{{ sample.prompt }}</p>
                </article>
              </div>
            </div>
          </section>
          <p class="mt-4 text-[14px] leading-[1.7] text-[#586068]">图片编辑、生成、远程规划与视频任务会提交提示词及素材，可能产生费用。开始前确认账号权限和素材授权，按需要控制生成数量。真实密钥请只在本机安全配置流程中输入。</p>
          <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#b8d1ef] bg-white p-5"><div><h3 class="text-[18px] font-black">{{ page.manualTitle }}</h3><p class="mt-2 text-[15px] leading-[1.7] text-[#586068]">{{ page.manualSummary }}</p></div><router-link class="btn shrink-0 gap-2 border-[var(--skill-link)] bg-[var(--skill-link)] text-[14px] text-white shadow-sm hover:brightness-110" :to="page.manualPath">打开使用手册 <BookOpen :size="17" aria-hidden="true" /></router-link></div>
        </div>
      </section>

      <section class="order-4 px-6 py-[92px] max-[760px]:px-4 max-[760px]:py-16" style="background-image:linear-gradient(rgba(36,104,242,0.06) 1px,transparent 1px),linear-gradient(90deg,rgba(36,104,242,0.06) 1px,transparent 1px);background-size:56px 56px">
        <div class="mx-auto max-w-[1280px]">
          <div class="grid grid-cols-[minmax(0,0.85fr)_minmax(420px,1.15fr)] gap-12 max-[1020px]:grid-cols-1">
            <div><p class="text-[13px] font-black tracking-[0.16em] text-[color:var(--skill-link)]">A WORKROOM FOR EVERY ROLE</p><h2 class="mt-4 max-w-[500px] text-[clamp(28px,4.3vw,58px)] font-black leading-[1.08]">{{ page.rolesTitle }}<br />{{ page.rolesSubtitle }}</h2><p class="mt-5 max-w-[470px] text-[17px] leading-[1.8] text-[#586068]">{{ page.rolesIntro }}</p></div>
            <div class="grid grid-cols-2 gap-x-8 gap-y-10 max-[560px]:grid-cols-1">
              <article v-for="item in page.roles" :key="item.number" class="border-t-2 border-[#151719] pt-4"><div class="flex items-baseline justify-between gap-3"><h3 class="text-[22px] font-black">{{ item.title }}</h3><span class="text-[13px] font-black text-[color:var(--skill-link)]">{{ item.number }}</span></div><p class="mt-3 text-[15px] leading-[1.75] text-[#586068]">{{ item.copy }}</p></article>
            </div>
          </div>
        </div>
      </section>

      <section class="order-5 bg-[#151719] px-6 py-[92px] text-white max-[760px]:px-4 max-[760px]:py-16">
        <div class="mx-auto max-w-[1280px]">
          <div class="grid grid-cols-[minmax(0,1fr)_minmax(360px,0.78fr)] gap-12 max-[1020px]:grid-cols-1"><div><p class="text-[13px] font-black tracking-[0.16em] text-[color:var(--skill-light)]">FROM PROMPT TO OUTPUT</p><h2 class="mt-4 max-w-[720px] text-[clamp(28px,4.2vw,56px)] font-black leading-[1.1]">{{ page.workflowTitle }}<br />{{ page.workflowSubtitle }}</h2></div><p class="self-end text-[17px] leading-[1.8] text-white/70">{{ page.workflowIntro }}</p></div>
          <div class="mt-12 grid grid-cols-3 gap-4 max-[1020px]:grid-cols-1"><article v-for="item in page.benefits" :key="item.label" class="min-h-[230px] border border-white/15 p-6"><div class="text-[13px] font-black text-[color:var(--skill-light)]">{{ item.label }}</div><h3 class="mt-6 text-[22px] font-black leading-[1.35]">{{ item.title }}</h3><p class="mt-3 text-[15px] leading-[1.75] text-white/70">{{ item.copy }}</p></article></div>
          <div class="mt-8 border-l-2 border-[var(--skill-accent)] pl-4 text-[14px] leading-[1.7] text-white/70">{{ page.review }}</div>
        </div>
      </section>

      <section class="order-6 bg-[#132231] px-6 py-[78px] text-white max-[760px]:px-4 max-[760px]:py-14">
        <div class="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)_auto] items-end gap-8 max-[900px]:grid-cols-1"><div><p class="text-[13px] font-black tracking-[0.16em] text-[#9feb8b]">READY TO CREATE</p><h2 class="mt-4 max-w-[780px] text-[clamp(26px,4.4vw,60px)] font-black leading-[1.08]">{{ page.cta }}<br />{{ page.ctaSubtitle }}</h2></div><a class="btn border-green bg-green text-[#123412] shadow-[0_14px_28px_rgba(68,201,40,0.2)]" :href="loginUrl" target="_top">登录并创建 API Key</a></div>
      </section>
    </main>
    <SiteFooter />
    <p v-if="copyStatus" class="fixed bottom-5 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 bg-[#132231] px-5 py-3 text-center text-[14px] font-bold text-white shadow-lg" role="status" aria-live="polite">{{ copyStatus }}</p>
  </div>
</template>

<script setup lang="ts">
import type { IndustrySkill } from '@/data/industry-skill'
import { onBeforeUnmount, ref } from 'vue'
import { useHead } from '@unhead/vue'
import { ArrowDown, ArrowUpRight, BookOpen, Check, Copy, Download } from '@lucide/vue'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import { useHostUrl } from '@/composables/useHostUrl'

const { page } = defineProps<{ page: IndustrySkill }>()
const skillRepository = 'https://github.com/wonder-o/' + page.id
const skillDownload = '/downloads/' + page.id + '.zip'
const supportedAgents = 'Codex、WorkBuddy、千问办公、豆包工作等 Agent'
const archiveInstallPrompt = '把我附上的 ' + page.id + ' 压缩包安装为本机 Skill，检查安装所需的依赖，安装后告诉我是否可以使用。'
const { loginUrl } = useHostUrl()
const copied = ref('')
const copyStatus = ref('')
let copyTimer: ReturnType<typeof setTimeout> | undefined
async function copyPrompt(prompt: string, id: string) {
  clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(prompt)
    copied.value = id
    copyStatus.value = '指令已复制，可以粘贴到 Agent 对话中。'
  } catch {
    copied.value = ''
    copyStatus.value = '复制失败，请选中指令文字手动复制。'
  }
  copyTimer = setTimeout(() => { copied.value = ''; copyStatus.value = '' }, 3000)
}
onBeforeUnmount(() => clearTimeout(copyTimer))
useHead({
  title: page.industry + '行业 Skill 安装配置与工作流 - AIGOKEY',
  meta: [{ name: 'description', content: page.description }],
})

const setupSteps = [
  { number: '01', title: '安装 ' + page.id, text: '复制下面这句到 ' + supportedAgents + '。GitHub 无法访问时，下载上方 Skill 压缩包并作为附件发送。', prompt: skillRepository + '，帮我把这个 Skill 安装到本机。' },
  { number: '02', title: '创建 AIGOKEY API Key', text: '登录 AIGOKEY，在密钥管理中创建能访问所需模型的 API Key。', prompt: '带我打开 AIGOKEY 密钥管理，告诉我如何创建可供 ' + page.id + ' 使用的 API Key，按需开通文本、图像或视频模型。' },
  { number: '03', title: '在本机安全配置密钥', text: '请让 Agent 使用本机交互方式接收密钥。不要把真实密钥粘贴进普通聊天内容。', prompt: '用 ' + page.id + '，帮我在本机运行 configure --prompt-key。让我在终端隐藏输入密钥，不要在聊天中显示、复述或写入项目文件。' },
  { number: '04', title: '检查本机配置', text: '先确认本机依赖和配置。此步骤不会验证账户余额或远程模型权限。', prompt: '用 ' + page.id + '，检查 Python 环境和依赖，运行 doctor 检查本机配置。不要发起模型请求或显示密钥。' },
]
</script>

<style scoped>
main { --skill-link: #db4b32; --skill-accent: #ff8065; --skill-light: #ffb49a; }
[data-skill="agk2merch"] { --skill-link: #116f65; --skill-accent: #63dfc5; --skill-light: #a3efdd; }
[data-skill="agk2desking"] { --skill-link: #1a5d99; --skill-accent: #8acbff; --skill-light: #bbdefb; }
[data-skill="agk2k12"] { --skill-link: #6746ac; --skill-accent: #ffcb67; --skill-light: #ffe09a; }

.skill-hero-collage{position:absolute;inset:0 0 0 auto;width:64%;display:flex;gap:3px;overflow:hidden}
.skill-hero-main-image{width:59%;height:100%;object-fit:cover;object-position:center 34%}
.skill-hero-side-images{width:41%;height:100%;display:flex;flex-direction:column;gap:3px;overflow:hidden}
.skill-hero-side-images img{display:block;width:100%;height:calc(50% - 2px);min-height:0;object-fit:cover;object-position:center}
.skill-hero-overlay{position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,12,18,.98) 0%,rgba(8,12,18,.91) 35%,rgba(8,12,18,.54) 61%,rgba(8,12,18,.14) 100%)}
@media(max-width:760px){.skill-hero-collage{inset:0;width:100%;opacity:.72}.skill-hero-main-image{width:60%;object-position:center 32%}.skill-hero-side-images{width:40%}.skill-hero-overlay{background:linear-gradient(0deg,rgba(8,12,18,.99) 0%,rgba(8,12,18,.86) 43%,rgba(8,12,18,.24) 100%)}}
@media (max-width: 760px) {
  [data-skill="agk2desking"] .skill-hero-main-image { height: 66%; object-position: center 88%; }
  [data-skill="agk2desking"] .skill-hero-side-images { height: 78%; }
  [data-skill="agk2desking"] .skill-hero-overlay { background: linear-gradient(0deg, #080c12 0%, rgba(8,12,18,.95) 36%, rgba(8,12,18,.15) 75%); }
}
</style>
