<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Heart, RotateCcw, Search, SlidersHorizontal, X } from "@lucide/vue";
import { vlogAudiences, vlogCategories, vlogTemplates, type VlogTemplate } from "@/data/studio-vlog-templates";

const props = defineProps<{
  selectedId?: string;
  submitting: boolean;
  unavailableVideos: ReadonlySet<string>;
}>();
const emit = defineEmits<{
  select: [template: VlogTemplate];
  videoError: [id: string];
}>();

const audience = ref<VlogTemplate["audiences"][number] | "">("");
const category = ref<VlogTemplate["categories"][number] | "">("");
const style = ref("");
const sort = ref<"recommended" | "latest" | "frequent">("recommended");
const favoritesOnly = ref(false);
const query = ref("");
const showSearch = ref(false);
const searchInput = ref<HTMLInputElement>();
const list = ref<HTMLDivElement>();
const videoRatios = ref<Record<string, string>>({});
const favorites = ref(new Set<string>());
const uses = ref<Record<string, number>>({});
const storageKey = "studio.vlog.template-preferences.v1";

// Store only catalog IDs and local selection counts, never prompts or uploads.
onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (!saved) return;
    for (const { id } of vlogTemplates) {
      if (Array.isArray(saved.favorites) && saved.favorites.includes(id)) favorites.value.add(id);
      const count = saved.uses?.[id];
      if (Number.isSafeInteger(count) && count > 0) uses.value[id] = count;
    }
  } catch { /* Storage can be unavailable in private browsing. */ }
});
function savePreferences() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ favorites: [...favorites.value], uses: uses.value }));
  } catch { /* Keep the gallery usable in memory. */ }
}
function toggleFavorite(id: string) {
  if (favorites.value.has(id)) favorites.value.delete(id);
  else favorites.value.add(id);
  savePreferences();
}
function selectTemplate(template: VlogTemplate) {
  if (props.selectedId !== template.id) {
    uses.value[template.id] = (uses.value[template.id] ?? 0) + 1;
    savePreferences();
  }
  emit("select", template);
}
function updateRatio(id: string, event: Event) {
  const video = event.currentTarget as HTMLVideoElement;
  if (video.videoWidth && video.videoHeight)
    videoRatios.value[id] = `${video.videoWidth} / ${video.videoHeight}`;
}

const audienceMatches = computed(() => vlogTemplates.filter(
  item => !audience.value || item.audiences.includes(audience.value),
));
const audiences = vlogAudiences.filter(value => vlogTemplates.some(item => item.audiences.includes(value)));
const categories = computed(() => vlogCategories.filter(
  value => audienceMatches.value.some(item => item.categories.includes(value)),
));
const categoryMatches = computed(() => audienceMatches.value.filter(
  item => !category.value || item.categories.includes(category.value),
));
const styles = computed(() => [...new Set(categoryMatches.value.flatMap(item => item.styles))]);
watch(categories, options => {
  if (category.value && !options.includes(category.value)) category.value = "";
});
watch(styles, options => {
  if (!options.includes(style.value)) style.value = "";
});
const filteredTemplates = computed(() => {
  const words = query.value.trim().toLowerCase().split(/\s+/);
  const matches = categoryMatches.value.filter(item => {
    if (style.value && !item.styles.includes(style.value)) return false;
    if (favoritesOnly.value && !favorites.value.has(item.id)) return false;
    const text = [item.title, item.description, ...item.audiences, ...item.categories, ...item.styles, ...item.keywords]
      .join(" ").toLowerCase();
    return words.every(word => text.includes(word));
  });
  return matches.sort((a, b) => {
    if (sort.value === "latest") return b.addedOn.localeCompare(a.addedOn);
    if (sort.value === "frequent") {
      const diff = (uses.value[b.id] ?? 0) - (uses.value[a.id] ?? 0);
      if (diff) return diff;
    }
    return Number(!!b.featured) - Number(!!a.featured);
  });
});
const canReset = computed(() => Boolean(
  audience.value || category.value || style.value || favoritesOnly.value || query.value || sort.value !== "recommended",
));
watch([audience, category, style, favoritesOnly, query, sort], () => {
  list.value?.scrollTo(0, 0);
}, { flush: "post" });
async function toggleSearch() {
  showSearch.value = !showSearch.value;
  if (!showSearch.value) query.value = "";
  await nextTick();
  searchInput.value?.focus();
}
function resetFilters() {
  audience.value = category.value = style.value = query.value = "";
  sort.value = "recommended";
  favoritesOnly.value = showSearch.value = false;
}
</script>

<template>
  <section class="vlog-card vlog-templates" aria-labelledby="vlog-templates-title">
    <div class="vlog-card-heading vlog-gallery-heading">
      <h2 id="vlog-templates-title" tabindex="-1">视频模板</h2>
      <span class="vlog-match-count" role="status">{{ filteredTemplates.length }} 款</span>
      <button type="button" class="vlog-search-toggle" aria-label="搜索模板" :aria-expanded="showSearch" @click="toggleSearch">
        <X v-if="showSearch" :size="16" /><Search v-else :size="16" />
      </button>
      <label class="vlog-dropdown vlog-sort">
        <select v-model="sort" aria-label="模板排序" title="“我的常用”按此浏览器中选用模板的次数排序">
          <option value="recommended">推荐排序</option>
          <option value="latest">最近上新</option>
          <option value="frequent">我的常用</option>
        </select>
        <ChevronDown :size="13" />
      </label>
    </div>
    <div class="vlog-filters">
      <input v-if="showSearch" ref="searchInput" v-model="query" type="search" class="vlog-search" aria-label="搜索模板名称、品类或风格" placeholder="搜索模板名称、品类或风格" @keydown.esc.prevent="toggleSearch" />
      <div v-if="audiences.length > 1" class="vlog-audiences" role="group" aria-label="服装人群">
        <button type="button" :aria-pressed="!audience" @click="audience = ''">全部</button>
        <button v-for="item in audiences" :key="item" type="button" :aria-pressed="audience === item" @click="audience = item">{{ item }}</button>
      </div>
      <div class="vlog-categories" role="group" aria-label="服装品类">
        <span>品类</span>
        <button type="button" :aria-pressed="!category" @click="category = ''">全部</button>
        <button v-for="item in categories" :key="item" type="button" :aria-pressed="category === item" @click="category = item">{{ item }}</button>
      </div>
      <div class="vlog-filter-tools">
        <label class="vlog-dropdown vlog-style-filter" :class="{ active: style }">
          <SlidersHorizontal :size="13" />
          <select v-model="style" aria-label="拍摄风格">
            <option value="">{{ style ? '全部风格' : '拍摄风格' }}</option>
            <option v-for="item in styles" :key="item" :value="item">{{ item }}</option>
          </select>
          <ChevronDown :size="13" />
        </label>
        <button type="button" class="vlog-saved-filter" :aria-pressed="favoritesOnly" @click="favoritesOnly = !favoritesOnly">
          <Heart :size="13" :fill="favoritesOnly ? 'currentColor' : 'none'" /> 只看收藏
        </button>
        <button type="button" class="vlog-reset" aria-label="重置筛选" :disabled="!canReset" @click="resetFilters">
          <RotateCcw :size="13" /> 重置
        </button>
      </div>
    </div>
    <div v-if="!filteredTemplates.length" class="vlog-gallery-empty">
      <template v-if="audience && !audienceMatches.length">
        <strong>暂无{{ audience }}视频模板</strong>
        <p>更多模板将在后续更新。</p>
      </template>
      <template v-else-if="favoritesOnly && !favorites.size">
        <Heart :size="24" />
        <strong>还没有收藏的模板</strong>
        <p>点击视频右上角的爱心，即可在这里找到它。</p>
      </template>
      <template v-else>
        <Search :size="24" />
        <strong>没有符合条件的模板</strong>
        <p>试试其他关键词，或放宽筛选条件。</p>
      </template>
      <button type="button" @click="resetFilters">查看全部模板</button>
    </div>
    <div v-else ref="list" class="vlog-template-list">
      <article
        v-for="template in filteredTemplates"
        :key="template.id"
        class="vlog-template"
        :class="{ selected: selectedId === template.id }"
      >
        <div class="vlog-template-preview" :style="{ aspectRatio: videoRatios[template.id] ?? template.ratio.replace(':', ' / ') }">
          <video
            v-if="!unavailableVideos.has(template.id)"
            :src="template.videoUrl"
            :aria-label="`预览：${template.title}`"
            controls
            playsinline
            preload="metadata"
            @loadedmetadata="updateRatio(template.id, $event)"
            @error="emit('videoError', template.id)"
          />
          <a v-else :href="template.videoUrl" target="_blank" rel="noopener noreferrer">
            打开原视频 <ArrowUpRight :size="14" aria-hidden="true" />
          </a>
          <span v-if="sort === 'frequent' && uses[template.id]" class="vlog-badge">选用 {{ uses[template.id] }} 次</span>
          <span v-else-if="sort === 'latest'" class="vlog-badge">{{ template.addedOn.slice(5).replace('-', '/') }} 上新</span>
          <span v-else-if="template.featured" class="vlog-badge">精选</span>
          <button
            type="button"
            class="vlog-favorite"
            :aria-label="`收藏：${template.title}`"
            :aria-pressed="favorites.has(template.id)"
            :title="favorites.has(template.id) ? '取消收藏' : '收藏到此浏览器'"
            @click="toggleFavorite(template.id)"
          >
            <Heart :size="15" :fill="favorites.has(template.id) ? 'currentColor' : 'none'" />
          </button>
        </div>
        <div class="vlog-template-copy">
          <div class="vlog-template-heading">
            <h3>{{ template.title }}</h3>
            <span>{{ template.duration }} 秒</span>
          </div>
          <p>{{ template.description }}</p>
          <button
            type="button"
            class="vlog-template-action"
            :aria-label="`做同款：${template.title}`"
            :aria-pressed="selectedId === template.id"
            :disabled="submitting"
            @click="selectTemplate(template)"
          >
            <Check v-if="selectedId === template.id" :size="15" aria-hidden="true" />
            {{ selectedId === template.id ? "已选用" : "做同款" }}
            <ArrowRight v-if="selectedId !== template.id" :size="15" aria-hidden="true" />
          </button>
        </div>
      </article>
    </div>
  </section>
</template>
