<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Check, Copy, Download } from "@lucide/vue";
import { buildVlogPublication, vlogPlatforms, type VlogBrief, type VlogPlatform } from "@/lib/studio-vlog";
import type { VlogDirectorPlan } from "@/lib/studio-vlog-ai";

const props = defineProps<{ brief: VlogBrief; draftId: string; aiPublication?: VlogDirectorPlan }>();
const platform = ref<VlogPlatform>("小红书");
const drafts = reactive(Object.fromEntries(
  vlogPlatforms.map(item => [item, buildVlogPublication(props.brief, item)]),
) as Record<VlogPlatform, ReturnType<typeof buildVlogPublication>>);
const draft = computed(() => drafts[platform.value]);
const feedback = ref("");
const copied = ref(false);
const captionInput = ref<HTMLTextAreaElement>();
const storageKey = `studio.vlog.publication.${props.draftId}`;
watch(() => props.aiPublication, plan => {
  if (!plan) return;
  if (plan.plan.video?.publication) drafts[platform.value] = { ...plan.plan.video.publication };
  feedback.value = "AI 发布文案已填入，可以继续修改。";
});
let loaded = false;
onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? localStorage.getItem("studio.vlog.publication.draft") ?? "null");
    if (!saved?.brief || saved.brief.productName !== props.brief.productName) return;
    for (const item of vlogPlatforms) {
      const original = buildVlogPublication(saved.brief, item);
      for (const key of ["title", "cover", "caption"] as const) {
        const value = saved.drafts?.[item]?.[key];
        if (typeof value === "string" && value !== original[key])
          drafts[item][key] = value.slice(0, 2000);
      }
    }
  } catch { /* Keep publication editing available without storage. */ }
  finally { loaded = true; }
});
watch(drafts, value => {
  if (!loaded) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify({ brief: props.brief, drafts: value }));
  } catch { /* Copy and download remain available. */ }
}, { deep: true, flush: "post" });

// Refresh untouched fields while preserving the buyer's edits on each platform.
watch(() => ({ ...props.brief }), (brief, previous) => {
  for (const item of vlogPlatforms) {
    const before = buildVlogPublication(previous, item);
    const after = buildVlogPublication(brief, item);
    for (const key of ["title", "cover", "caption"] as const) {
      if (drafts[item][key] === before[key]) drafts[item][key] = after[key];
    }
  }
});
watch([platform, () => draft.value.title, () => draft.value.cover, () => draft.value.caption], () => {
  feedback.value = "";
  copied.value = false;
});
const publicationText = computed(() => [
  draft.value.title.trim(), draft.value.caption.trim(),
].filter(Boolean).join("\n\n"));
async function copyPublication() {
  try {
    await navigator.clipboard.writeText(publicationText.value);
    copied.value = true;
    feedback.value = "发布文案已复制";
  } catch {
    captionInput.value?.focus();
    captionInput.value?.select();
    feedback.value = "浏览器未允许复制，可手动复制或下载文案。";
  }
}
function downloadPublication() {
  const content = `${publicationText.value}\n\n封面文案\n${draft.value.cover.trim()}`;
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `服装vlog-${platform.value}-发布文案.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
</script>

<template>
  <section class="vlog-publication" aria-labelledby="vlog-publication-title">
    <div class="vlog-card-heading">
      <h2 id="vlog-publication-title">发布文案</h2>
      <p>根据填写的信息整理，可直接修改。</p>
    </div>
    <div class="vlog-choices" role="group" aria-label="发布平台">
      <button v-for="item in vlogPlatforms" :key="item" type="button" :aria-pressed="platform === item" @click="platform = item">{{ item }}</button>
    </div>
    <label class="studio-field">
      <span>标题</span>
      <input v-model="draft.title" maxlength="120" />
    </label>
    <label class="studio-field">
      <span>配文</span>
      <textarea ref="captionInput" v-model="draft.caption" rows="6" maxlength="2000" />
    </label>
    <label class="studio-field">
      <span>封面短句</span>
      <input v-model="draft.cover" maxlength="80" />
    </label>
    <div class="vlog-publication-actions">
      <button type="button" class="studio-secondary" @click="copyPublication">
        <Check v-if="copied" :size="14" aria-hidden="true" /><Copy v-else :size="14" aria-hidden="true" />{{ copied ? '已复制' : '复制发布文案' }}
      </button>
      <button type="button" class="studio-secondary" aria-label="下载发布文案" @click="downloadPublication"><Download :size="14" aria-hidden="true" />下载</button>
    </div>
    <p v-if="feedback" class="vlog-feedback" role="status">{{ feedback }}</p>
  </section>
</template>
