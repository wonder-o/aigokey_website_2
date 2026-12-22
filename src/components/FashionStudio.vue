<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from "vue";
import { Check, CircleAlert, Download, ImagePlus, LoaderCircle, MapPin, Pause, Plus, RotateCcw, Video, X } from "@lucide/vue";
import FashionScenePicker from "@/components/FashionScenePicker.vue";
import FashionSceneCard from "@/components/FashionSceneCard.vue";
import { fashionSceneCategories } from "@/data/studio-fashion-scenes";
import { createVlogCategories } from "@/data/studio-vlog-scenes";
import { referenceImageError, type useStudio } from "@/composables/useStudio";
import { videoReferenceLimit } from "@/lib/studio-api";
import { FASHION_IMAGE_MODEL, fashionImageRatios, fashionScenes, fashionSettings, vlogDurations, vlogModelId, vlogSettings, vlogStyles, type ClothingEffect, type VlogDuration } from "@/lib/studio-fashion";
import type { StudioRecord } from "@/lib/studio-history";

const props = defineProps<{
  studio: ReturnType<typeof useStudio>;
  panel: "vlog" | "fashion";
  active: boolean;
}>();
const {
  connected, models, vlogModels, form, submitting, error, polling, selected,
  openKeyDialog, generate, pause, resume, stateLabel, mediaSource, download,
  clearSelectedRecord, ensureVideoPlayable, playbackErrors, mediaKey,
} = props.studio;

const video = computed(() => props.panel === "vlog");
const kind = computed(() => video.value ? "video" : "image");
const effects = computed(() => video.value ? vlogStyles : fashionScenes);
const choices = reactive({ vlog: vlogStyles[0], fashion: fashionScenes[0] });
const choice = computed(() => choices[props.panel]);
const vlogCategories = createVlogCategories(fashionSceneCategories);
const categories = computed(() => video.value ? vlogCategories : fashionSceneCategories);
const catalog = computed(() => categories.value.flatMap(category => category.scenes));
const selectedCatalogScene = computed(() => catalog.value.find(scene => scene.id === choice.value.id));
const scenePicker = ref<InstanceType<typeof FashionScenePicker>>();
const selectedDuration = ref<VlogDuration>(10);
const available = computed(() => video.value ? vlogModels.value : models.value);
const model = computed(() => video.value
  ? available.value.find(item => item.id === vlogModelId(selectedDuration.value))
  : available.value.find(item => item.id === FASHION_IMAGE_MODEL));
const seconds = computed(() => selectedDuration.value);
const record = computed(() => selected.value?.[props.panel] ? selected.value : undefined);
const generating = computed(() => record.value && (record.value.state === "submitting" || polling.has(record.value.id)));
type UploadedPhoto = { file: File; url: string };
const photosByPanel = reactive({ vlog: [] as UploadedPhoto[], fashion: [] as UploadedPhoto[] });
const photos = computed(() => photosByPanel[props.panel]);
const photoError = ref("");
const photoLimit = computed(() => video.value && model.value ? Math.max(0, videoReferenceLimit(model.value) - 1) : undefined);
const photoLimitError = computed(() => photoLimit.value !== undefined && photos.value.length > photoLimit.value
  ? `当前视频模型最多支持 ${photoLimit.value} 张服装照片，另有 1 张场景模特参考图，请移除多余照片后生成。` : "");
const supplementalPrompts = reactive({ vlog: "", fashion: "" });
const fashionRatio = ref("2:3");
const fashionRatioOption = computed(() => fashionImageRatios.find(item => item.id === fashionRatio.value) ?? fashionImageRatios[2]);
const output = ref<HTMLElement>();
const sampleError = ref(false);
const showSampleVideo = computed(() => !!choice.value.video && !sampleError.value);
const player = ref<HTMLVideoElement>();
const coverFeedback = ref("");

function removePhoto(index?: number) {
  if (typeof index === "number") {
    if (submitting.value) return;
    const [photo] = photos.value.splice(index, 1);
    if (photo) URL.revokeObjectURL(photo.url);
  } else {
    for (const photo of photos.value) URL.revokeObjectURL(photo.url);
    photosByPanel[props.panel] = [];
  }
  photoError.value = "";
}
onBeforeUnmount(() => {
  for (const panel of ["vlog", "fashion"] as const)
    for (const photo of photosByPanel[panel]) URL.revokeObjectURL(photo.url);
});

function addPhoto(files?: FileList | null) {
  if (!files?.length || submitting.value) return;
  const valid: UploadedPhoto[] = [];
  const invalid: string[] = [];
  for (const file of Array.from(files)) {
    const problem = referenceImageError(file);
    if (problem) invalid.push(`${file.name}：${problem}`);
    else valid.push({ file, url: URL.createObjectURL(file) });
  }
  photos.value.push(...valid);
  photoError.value = invalid.join(" ");
  if (!valid.length) return;
  error.value = "";
  for (const media of ["image", "video"] as const) {
    const previous = props.studio.selectedWork(media);
    if ((previous?.fashion || previous?.vlog) && previous.state === "completed")
      clearSelectedRecord(media);
  }
  if (record.value?.state === "failed") clearSelectedRecord(kind.value);
}
function pickPhoto(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  addPhoto(input.files);
  input.value = "";
}
function selectEffect(effect: ClothingEffect) {
  sampleError.value = false;
  choices[props.panel] = effect;
  error.value = "";
  if (record.value && ["completed", "failed"].includes(record.value.state)) clearSelectedRecord(kind.value);
}
watch([() => record.value?.id, () => props.active, () => props.panel], () => {
  sampleError.value = false;
  coverFeedback.value = "";
  player.value?.pause();
  player.value = undefined;
});

function showOutput() {
  if (props.active && window.matchMedia("(max-width: 760px)").matches)
    output.value?.scrollIntoView({ block: "start" });
}
async function create() {
  if (submitting.value || generating.value || !photos.value.length || photoLimitError.value) return;
  if (!connected.value || !model.value) return openKeyDialog(kind.value);
  let sceneModelReference: File | undefined;
  if (video.value && choice.value.photo) {
    try {
      const response = await fetch(choice.value.photo);
      if (response.ok) {
        const blob = await response.blob();
        if (blob.type.startsWith("image/")) {
          const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg") || "png";
          sceneModelReference = new File([blob], `scene-model-${choice.value.id}.${extension}`, { type: blob.type });
        }
      }
    } catch {
      sceneModelReference = undefined;
    }
  }
  const settings = video.value
    ? vlogSettings(choice.value, seconds.value, supplementalPrompts.vlog, !!sceneModelReference)
    : fashionSettings(choice.value, supplementalPrompts.fashion, fashionRatio.value);
  const references = photos.value.map(photo => photo.file);
  if (sceneModelReference) references.unshift(sceneModelReference);
  void generate({ ...settings, modelId: model.value.id, referenceImages: references });
  await nextTick();
  showOutput();
}
function openRecord(item: StudioRecord, edit: boolean) {
  const id = item.vlog?.templateId ?? item.fashion?.scene;
  const options = [...effects.value, ...catalog.value];
  const effect = options.find(option => option.id === id || option.title === id);
  choices[props.panel] = effect ?? effects.value[0];
  if (props.panel === "vlog" && vlogDurations.includes(item.settings.duration as VlogDuration))
    selectedDuration.value = item.settings.duration as VlogDuration;
  supplementalPrompts[props.panel] = item[props.panel]?.supplementalPrompt ?? "";
  if (props.panel === "fashion" && item.settings?.ratio) fashionRatio.value = item.settings.ratio;
  if (edit) {
    if (!generating.value) clearSelectedRecord(kind.value);
    props.studio.notice.value = (effect ? "已选中「" + effect.title + "」。" : "原效果已下线，已选用默认效果。") +
      (photos.value.length ? "请确认当前照片。" : "请重新上传服装照片。");
  } else {
    window.requestAnimationFrame(showOutput);
  }
}
defineExpose({ openRecord });

function setCoverSource(event: Event, index: number) {
  if (index !== 0) return;
  player.value = event.target as HTMLVideoElement;
}
function saveCover() {
  const el = player.value;
  if (!el || !el.videoWidth) return;
  el.pause();
  try {
    const canvas = document.createElement("canvas");
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext("2d")!.drawImage(el, 0, 0);
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/jpeg", 0.94);
    link.download = "服装Vlog-封面.jpg";
    link.click();
    coverFeedback.value = "已保存当前画面。";
  } catch {
    coverFeedback.value = "暂时无法保存封面，请下载视频后截取。";
  }
}
</script>

<template>
  <section :id="panel + '-panel'" class="look-workspace" role="tabpanel" :aria-labelledby="panel + '-tab'">
    <div class="look-controls">
      <h2>{{ video ? "用一张或多张照片做穿搭视频" : "给衣服换个场景" }}</h2>
      <p class="look-intro">{{ video ? "选择拍法或场景，生成可直接发布的竖屏短片。" : "选一个场景，生成模特穿上这件衣服的效果图。" }}</p>

      <div class="look-step look-upload-step">
      <h3><span>1</span>上传服装照片</h3>
      <div class="look-upload" @dragover.prevent @drop.prevent="addPhoto($event.dataTransfer?.files)">
        <label>
          <input type="file" aria-label="上传服装照片" accept="image/jpeg,image/png,image/webp" multiple :disabled="!!submitting" @change="pickPhoto" />
          <template v-if="photos.length">
            <strong>点击添加更多照片</strong>
            <small>已选择 {{ photos.length }} 张 · 可继续上传</small>
          </template>
          <template v-else>
            <ImagePlus :size="26" :stroke-width="1.6" />
            <strong>点击上传或拖入一张或多张清晰的服装照</strong>
            <small>平铺、挂拍或上身照均可 · JPG / PNG / WebP · 单张 20 MB 以内</small>
          </template>
        </label>
        <div v-if="photos.length" class="look-photo-grid">
          <div v-for="(photo, index) in photos" :key="photo.url" class="look-photo-card">
            <img :src="photo.url" :alt="`已上传的服装照片 ${index + 1}`" :title="photo.file.name" />
            <button class="look-photo-remove" type="button" :aria-label="`移除第 ${index + 1 } 张服装照片`" :disabled="!!submitting" @click="removePhoto(index)"><X :size="14" /></button>
          </div>
        </div>
      </div>
      <p v-if="photoError" role="alert" class="studio-error">{{ photoError }}</p>
      <p v-if="photoLimitError" role="alert" class="studio-error">{{ photoLimitError }}</p>
      </div>

      <div class="look-step look-scene-step">
      <div class="look-choice-heading">
        <h3 id="look-choice"><span>2</span>{{ video ? "选择拍法或场景" : "选择场景" }}</h3>
        <button class="look-more-scenes" type="button" aria-haspopup="dialog" :disabled="!!submitting" @click="scenePicker?.open()">
          <Plus :size="15" />更多场景
        </button>
      </div>
      <div class="look-options" role="group" aria-labelledby="look-choice">
        <FashionSceneCard v-for="item in effects" :key="item.id" :scene="item"
          :selected="item.id === choice.id" :disabled="!!submitting" @select="selectEffect" />
      </div>
      <div v-if="selectedCatalogScene" class="look-selected-scene" aria-live="polite">
        <MapPin :size="17" />
        <span><small>{{ selectedCatalogScene.categoryLabel }}</small><strong>{{ choice.title }}</strong></span>
        <Check :size="17" />
      </div>
      <p class="look-caption" aria-live="polite">{{ choice.caption }}</p>
      </div>
      <div v-if="video" class="look-step look-duration-control">
        <h3 id="vlog-duration-label"><span>3</span>生成时长</h3>
        <div class="look-duration-options" role="radiogroup" aria-labelledby="vlog-duration-label" :aria-disabled="!!submitting">
          <button v-for="duration in vlogDurations" :key="duration" type="button" role="radio"
            :aria-checked="duration === selectedDuration" :disabled="!!submitting"
            @click="selectedDuration = duration">
            {{ duration }}s
          </button>
        </div>
      </div>
      <div v-if="!video" class="look-step look-ratio-control">
        <h3><span>3</span>图片比例</h3>
        <div class="look-ratio-options" role="radiogroup" aria-label="图片比例">
          <button v-for="item in fashionImageRatios" :key="item.id" type="button" role="radio"
            :aria-checked="item.id === fashionRatio" :disabled="!!submitting" @click="fashionRatio = item.id">
            <i :style="{ aspectRatio: item.id.replace(':', ' / ') }" aria-hidden="true" />
            <strong>{{ item.id }}</strong><small>{{ item.label }}</small>
          </button>
        </div>
        <p>2K · 生成尺寸 {{ fashionRatioOption.size }}，可按电商、社交媒体或横幅场景选择。</p>
      </div>
      <div class="look-step look-supplement">
        <h3><span>4</span><label :for="panel + '-supplement'">补充提示词<small>（可选）</small></label></h3>
        <textarea :id="panel + '-supplement'" v-model="supplementalPrompts[panel]" rows="3" :disabled="!!submitting"
          :aria-describedby="panel + '-supplement-hint'"
          :placeholder="video ? '例如，镜头缓慢推近，用柔和的侧光突出面料纹理。' : '例如，希望模特扎低马尾，搭配白色运动鞋，画面更明亮。'" />
        <p :id="panel + '-supplement-hint'">可补充{{ video ? "动作、运镜或光线" : "模特、搭配或画面细节" }}，留空也可直接生成。</p>
      </div>
      <div class="look-submit">
        <p v-if="connected && !model" class="studio-error" role="alert">
          {{ video ? '当前 Key 没有可用的 ' + selectedDuration + ' 秒视频模型，请更换 Key。' : '当前 Key 无法使用 ' + FASHION_IMAGE_MODEL + '，请更换支持该模型的图片 Key。' }}
        </p>
        <p v-if="error && error !== record?.error" class="studio-error" role="alert"><CircleAlert :size="15" />{{ error }}</p>
        <button class="studio-generate" type="button" :disabled="!photos.length || !!submitting || generating || !!photoLimitError" @click="create">
          <LoaderCircle v-if="submitting || generating" class="studio-spin" :size="17" />
          <Video v-else-if="video" :size="17" /><ImagePlus v-else :size="17" />
          {{ submitting ? "正在提交…" : generating ? "生成中…" : photos.length && (!connected || !model) ? (video ? "连接视频 Key" : "连接图片 Key") : video ? "生成展示视频" : "生成场景图" }}
        </button>
        <p>{{ video ? seconds + ' 秒 · 9:16 竖屏' : '单张竖版图片' }}{{ !video && connected && model ? ' · ' + model.label : '' }} · 按实际生成计费</p>
      </div>
    </div>

    <div ref="output" class="look-output" aria-live="polite">
      <template v-if="active && !record">
        <p class="look-badge">{{ showSampleVideo ? '视频示例' : video ? '图片预览' : '场景示例' }} · {{ choice.title }}</p>
        <video v-if="showSampleVideo" :key="choice.id" :poster="choice.photo" :src="choice.video"
          :aria-label="choice.title + '示例视频'" controls playsinline muted preload="none" @error="sampleError = true" />
        <img v-else-if="choice.photo" :src="choice.photo" :alt="choice.title + '示例'" class="look-example" :class="{ 'look-vlog-poster': video && selectedCatalogScene }" />
        <div v-else class="look-scene-preview">
          <MapPin :size="36" :stroke-width="1.3" />
          <small>{{ selectedCatalogScene?.categoryLabel }}</small>
          <h3>{{ choice.title }}</h3>
          <p>{{ choice.caption }}</p>
          <p class="look-scene-direction">{{ choice.direction }}</p>
          <small>上传服装照片后，按此场景生成{{ video ? '视频' : '效果图' }}。</small>
        </div>
        <p v-if="sampleError" class="look-caption">示例视频暂时无法播放，仍可生成自己的视频。</p>
        <p v-else-if="video && !choice.video" class="look-caption">图片仅展示场景，生成结果为竖屏视频。</p>
      </template>
      <template v-else-if="active && record?.media.length">
        <p class="look-badge">{{ video ? "我的视频" : "我的场景图" }} · {{ record.vlog?.title || record.fashion?.target || '已完成' }}</p>
        <div v-for="(item, index) in record.media" :key="record.id + index" class="look-result">
          <video v-if="video" :src="mediaSource(item)" controls playsinline
            @loadeddata="setCoverSource($event, index)"
            @error="ensureVideoPlayable(record, index)" />
          <img v-else :src="mediaSource(item)" alt="生成的服装场景图" />
          <p v-if="video && playbackErrors.has(mediaKey(record, index))">{{ playbackErrors.get(mediaKey(record, index)) }}</p>
          <div class="look-actions">
            <button class="studio-secondary" @click="download(record, index)"><Download :size="15" />{{ video ? "下载视频" : "下载图片" }}</button>
            <button v-if="video && index === 0" class="studio-secondary" :disabled="!player" @click="saveCover">保存当前帧作封面</button>
          </div>
          <p v-if="!item.blob"><a :href="item.url" target="_blank" rel="noopener noreferrer">打开原文件</a></p>
        </div>
        <p v-if="coverFeedback">{{ coverFeedback }}</p>
      </template>
      <template v-else-if="active && record">
        <LoaderCircle v-if="generating" class="studio-spin" :size="28" />
        <strong>{{ stateLabel(record) }}</strong>
        <p v-if="record.error">{{ record.error }}</p>
        <p v-else-if="generating">完成后会在这里显示，也可以在创作历史中查看。</p>
        <button v-if="polling.has(record.id)" class="studio-secondary" @click="pause(record)"><Pause :size="14" />暂停查询</button>
        <button v-else-if="record.taskId && ['processing', 'uncertain'].includes(record.state)" class="studio-secondary" @click="resume(record)"><RotateCcw :size="14" />继续查询</button>
      </template>
    </div>
    <FashionScenePicker v-if="active" :key="panel" ref="scenePicker" :categories="categories" :video="video"
      :selected="selectedCatalogScene" :disabled="!!submitting" @select="selectEffect" />
  </section>
</template>

<style src="../styles/studio-fashion.css"></style>
