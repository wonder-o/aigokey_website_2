<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { X } from "@lucide/vue";
import FashionSceneCard from "@/components/FashionSceneCard.vue";
import type { ClothingEffect } from "@/lib/studio-fashion";
import type { FashionScene, FashionSceneCategory } from "@/data/studio-fashion-scenes";

const props = defineProps<{ categories: FashionSceneCategory[]; selected?: FashionScene; video: boolean; disabled: boolean }>();
const emit = defineEmits<{ select: [scene: FashionScene] }>();
const dialog = ref<HTMLDialogElement>();
const sceneList = ref<HTMLElement>();
const visible = ref(false);
const activeCategory = ref(props.categories[0].id);
const category = computed(() => props.categories.find(item => item.id === activeCategory.value)!);
let previousOverflow: string | undefined;

async function open() {
  if (props.disabled || dialog.value?.open) return;
  activeCategory.value = props.selected?.category ?? activeCategory.value;
  visible.value = true;
  await nextTick();
  if (!dialog.value) return;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  dialog.value.showModal();
  dialog.value.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus();
  sceneList.value?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
}
function restoreScroll() {
  visible.value = false;
  if (previousOverflow === undefined) return;
  document.body.style.overflow = previousOverflow;
  previousOverflow = undefined;
}
function close() {
  dialog.value?.close();
  restoreScroll();
}
function select(effect: ClothingEffect) {
  if (props.disabled) return;
  const scene = category.value.scenes.find(item => item.id === effect.id);
  if (!scene) return;
  emit("select", scene);
  close();
}
function changeCategory(id: typeof activeCategory.value) {
  activeCategory.value = id;
  if (sceneList.value) sceneList.value.scrollTop = 0;
}
async function navigateCategories(event: KeyboardEvent) {
  const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  const { categories } = props;
  const index = categories.findIndex(item => item.id === activeCategory.value);
  const next = event.key === "Home" ? 0 : event.key === "End" ? categories.length - 1
    : (index + (event.key === "ArrowRight" ? 1 : -1) + categories.length) % categories.length;
  changeCategory(categories[next].id);
  await nextTick();
  dialog.value?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus();
}
onBeforeUnmount(close);
defineExpose({ open });
</script>

<template>
  <dialog ref="dialog" class="look-scene-dialog" aria-labelledby="look-scene-title" aria-describedby="look-scene-description"
    @click.self="close" @close="restoreScroll">
    <div v-if="visible" class="look-scene-picker" :class="{ 'look-vlog-picker': video }">
      <header class="look-scene-header">
        <div>
          <p class="look-scene-eyebrow">{{ video ? "服装 Vlog" : "服装视觉" }} · 场景库</p>
          <h2 id="look-scene-title">更多场景</h2>
          <p id="look-scene-description">按服装类别挑选，每类 30 个场景。点击场景即可使用。</p>
        </div>
        <button type="button" class="look-scene-close" aria-label="关闭场景选择" @click="close"><X :size="20" /></button>
      </header>
      <div class="look-scene-tabs" role="tablist" aria-label="服装类别" @keydown="navigateCategories">
        <button v-for="item in categories" :id="'scene-category-' + item.id" :key="item.id"
          type="button" role="tab" :aria-selected="item.id === activeCategory" :tabindex="item.id === activeCategory ? 0 : -1"
          aria-controls="look-scene-list" @click="changeCategory(item.id)">
          {{ item.label }}<span>{{ item.scenes.length }}</span>
        </button>
      </div>
      <div id="look-scene-list" ref="sceneList" class="look-options look-scene-list" role="tabpanel"
        :aria-labelledby="'scene-category-' + category.id" tabindex="0">
        <FashionSceneCard v-for="scene in category.scenes" :key="scene.id" :scene="scene"
          :selected="scene.id === selected?.id" :disabled="disabled" description @select="select" />
      </div>
      <footer class="look-scene-footer">
        <span>{{ selected ? '当前选择 ' + selected.categoryLabel + ' · ' + selected.title : video ? '当前使用快捷拍法' : '当前选择为面板中的快捷场景' }}</span>
        <span>{{ video ? '视频将按所选场景和拍法生成' : '场景说明会用于生成' }}</span>
      </footer>
    </div>
  </dialog>
</template>
