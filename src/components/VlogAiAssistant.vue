<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { Check, LoaderCircle, RotateCcw, WandSparkles } from "@lucide/vue";
import { vlogPlatforms, type VlogBrief, type VlogPlatform } from "@/lib/studio-vlog";
import { buildVlogAiPlan, type VlogAiPlan } from "@/lib/studio-vlog-ai";

const props = defineProps<{
  brief: VlogBrief;
  photoRoles: string[];
  hasModel: boolean;
  duration: number;
  ratio: string;
  templatePrompt?: string;
  apiKey: string;
  submitting: boolean;
}>();
const emit = defineEmits<{ applyPrompt: [prompt: string]; applyPublication: [plan: VlogAiPlan] }>();
const platform = ref<VlogPlatform>("小红书");
const plan = ref<VlogAiPlan>();
const feedback = ref("");
const busy = ref(false);
let controller: AbortController | undefined;

async function organize() {
  if (busy.value || props.submitting) return;
  if (!props.apiKey) {
    feedback.value = "请先连接视频 API Key，再使用 AI 整理。";
    return;
  }
  busy.value = true;
  feedback.value = "";
  plan.value = undefined;
  controller = new AbortController();
  try {
    plan.value = await buildVlogAiPlan({
      brief: { ...props.brief },
      photoRoles: [...props.photoRoles],
      hasModel: props.hasModel,
      duration: props.duration,
      ratio: props.ratio,
      templatePrompt: props.templatePrompt,
      platform: platform.value,
    }, `Bearer ${props.apiKey}`, controller.signal);
    feedback.value = `已用 ${plan.value.modelId} 整理，可预览后再采用。`;
  } catch (cause) {
    if (!(cause instanceof DOMException && cause.name === "AbortError"))
      feedback.value = cause instanceof Error ? cause.message : "AI 暂时无法整理，请使用默认方案。";
  } finally {
    controller = undefined;
    busy.value = false;
  }
}
function usePrompt() {
  if (!plan.value) return;
  emit("applyPrompt", plan.value.generationPrompt);
  feedback.value = "AI 镜头提示词已采用，可在更多设置中修改。";
}
function usePublication() {
  if (!plan.value) return;
  emit("applyPublication", { ...plan.value, publication: { ...plan.value.publication } });
  feedback.value = "已采用 AI 发布文案，可编辑标题、配文和封面。";
}
onBeforeUnmount(() => controller?.abort());
</script>

<template>
  <section class="vlog-ai-assistant" aria-labelledby="vlog-ai-title">
    <div class="vlog-ai-heading">
      <div><h3 id="vlog-ai-title">AI 整理方案</h3><p>根据款式资料、展示重点和平台生成建议。</p></div>
      <label class="vlog-ai-platform"><span>发布到</span><select v-model="platform" :disabled="busy || submitting" aria-label="AI 文案发布平台"><option v-for="item in vlogPlatforms" :key="item" :value="item">{{ item }}</option></select></label>
    </div>
    <button class="vlog-ai-button" type="button" :disabled="busy || submitting" @click="organize">
      <LoaderCircle v-if="busy" class="studio-spin" :size="16" aria-hidden="true" />
      <WandSparkles v-else :size="16" aria-hidden="true" />
      {{ busy ? 'AI 正在整理…' : plan ? '重新整理' : 'AI 帮我整理方案' }}
      <RotateCcw v-if="plan && !busy" :size="13" aria-hidden="true" />
    </button>
    <div v-if="plan" class="vlog-ai-result" aria-label="AI 建议镜头方案">
      <strong>{{ plan.headline }}</strong>
      <ol><li v-for="(shot, index) in plan.shots" :key="`${index}-${shot.time}`"><span>{{ shot.time }} · {{ shot.purpose }}</span><p>{{ shot.direction }}</p></li></ol>
      <div class="vlog-ai-copy-preview"><small>{{ platform }} 标题</small><p>{{ plan.publication.title }}</p><small>封面</small><p>{{ plan.publication.cover }}</p><small>配文</small><p>{{ plan.publication.caption }}</p></div>
      <div class="vlog-ai-actions"><button type="button" class="studio-secondary" @click="usePrompt"><Check :size="14" aria-hidden="true" />采用镜头方案</button><button type="button" class="studio-secondary" @click="usePublication"><Check :size="14" aria-hidden="true" />采用发布文案</button></div>
    </div>
    <p v-if="feedback" class="vlog-ai-feedback" role="status">{{ feedback }}</p>
  </section>
</template>
