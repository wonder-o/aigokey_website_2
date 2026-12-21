<script setup lang="ts">
import { Check, LoaderCircle, RotateCcw, WandSparkles } from "@lucide/vue";
import { ref } from "vue";
import { vlogPlatforms, type VlogPlatform } from "@/lib/studio-vlog";
import type { VlogDirectorPlan } from "@/lib/studio-vlog-ai";

const props = defineProps<{
  hasLlmKey: boolean;
  modelId: string;
  plan?: VlogDirectorPlan;
  busy: boolean;
  error: string;
  submitting: boolean;
}>();
const emit = defineEmits<{
  connect: [];
  run: [platform: VlogPlatform];
  apply: [plan: VlogDirectorPlan];
}>();
const platform = ref<VlogPlatform>("小红书");
function organize() {
  if (!props.hasLlmKey) emit("connect");
  else emit("run", platform.value);
}
</script>

<template>
  <section class="vlog-ai-assistant" aria-labelledby="vlog-ai-title">
    <div class="vlog-ai-heading">
      <div>
        <h3 id="vlog-ai-title">AI 服装导演</h3>
        <p>上传服装照片后，AI 会查看商品、选模板并整理视频镜头。</p>
      </div>
      <label class="vlog-ai-platform">
        <span>发布到</span>
        <select v-model="platform" :disabled="busy || submitting" aria-label="AI 文案发布平台">
          <option v-for="item in vlogPlatforms" :key="item" :value="item">{{ item }}</option>
        </select>
      </label>
    </div>
    <button class="vlog-ai-button" type="button" :disabled="busy || submitting" @click="organize">
      <LoaderCircle v-if="busy" class="studio-spin" :size="16" aria-hidden="true" />
      <WandSparkles v-else :size="16" aria-hidden="true" />
      {{ busy ? "AI 正在分析照片…" : hasLlmKey ? plan ? "重新分析并策划" : "AI 自动识别并策划" : "连接大语言模型 Key" }}
      <RotateCcw v-if="plan && hasLlmKey && !busy" :size="13" aria-hidden="true" />
    </button>
    <div v-if="plan" class="vlog-ai-result" aria-label="AI 商品识别和视频方案">
      <strong>{{ plan!.plan.title }}</strong>
      <p class="vlog-agent-summary">{{ plan!.analysis.summary }}</p>
      <p v-if="plan.analysis.attributes.length" class="vlog-agent-summary">
        {{ plan!.analysis.attributes.map(item => item.name + "：" + item.value).join(" · ") }}
      </p>
      <p v-if="plan!.plan.templateId" class="vlog-ai-model">推荐模板：{{ plan!.plan.title }}</p>
      <p v-if="plan!.plan.direction?.missing?.length" class="vlog-ai-model">待确认：{{ plan!.plan.direction.missing.join("、") }}</p>
      <ol>
        <li v-for="shot in plan!.plan.video?.shots" :key="shot.title">
          <strong>{{ shot.title }}</strong>
          <p>{{ shot.direction }}</p>
        </li>
      </ol>
      <div v-if="plan!.plan.video?.publication" class="vlog-ai-copy-preview">
        <small>{{ plan!.platform }} 标题</small><p>{{ plan!.plan.video.publication.title }}</p>
        <small>封面</small><p>{{ plan!.plan.video.publication.cover }}</p>
        <small>配文</small><p>{{ plan!.plan.video.publication.caption }}</p>
      </div>
      <button class="studio-secondary vlog-ai-apply" type="button" :disabled="submitting" @click="emit('apply', plan!)">
        <Check :size="14" aria-hidden="true" />采用方案并准备生成
      </button>
      <p class="vlog-ai-model">使用模型 {{ modelId }}</p>
    </div>
    <p v-if="error" class="vlog-ai-feedback" role="alert">{{ error }}</p>
  </section>
</template>`r`n