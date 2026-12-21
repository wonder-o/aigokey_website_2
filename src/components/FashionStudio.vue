<script setup lang="ts">
import { ArrowRight, Check, Download, Image, LoaderCircle, Pause, Plus, RotateCcw, Sparkles, Upload, X } from "@lucide/vue";
import type { useStudio } from "@/composables/useStudio";
import { useFashionStudio } from "@/composables/useFashionStudio";
import { fashionTargets, fashionModelStyles, fashionScenes, fashionModelAppearances, fashionModelMarkets, fashionPackagePurposes } from "@/lib/studio-fashion";
import type { FashionVlogDraft } from "@/lib/studio-vlog";
import type { StudioRecord } from "@/lib/studio-history";
import { computed } from "vue";

const props = defineProps<{ studio: ReturnType<typeof useStudio> }>();
const emit = defineEmits<{ "send-to-vlog": [draft: FashionVlogDraft] }>();
const {
  brief, photos, modelPhoto, analysis, plans, selectedPlanId, selectedShotIds, selectedPlan, chosenShots,
  products, selectedProductIds, jobs, aiAvailable, aiBusy, feedback, error, storageError, loading, running,
  paused, planMode, editTarget, editInstruction, comparison, showVersions, busy, isConnected, imageModels,
  currentRecord, visibleRecords, productRecords, previousVersion, comparisonOriginals, generatedPrompt, queuedCount, photoRoles,
  pickPhotos, addPhotos, removePhoto, pickModel, removeModel, analyze, plan, choosePlan, toggleShot,
  lockFeature, toggleAllFeatures, selectedFeatureCount, allFeaturesSelected, someFeaturesSelected,
  studioMode, switchStudioMode, direct, directorReady, directorStale, autoReview, prepareVlog,
  updateAttribute, saveProductClick, loadProduct, newProduct, removeProduct, savePreferences,
  generate, runQueue, pauseQueue, removeJob, batchGenerate, review, toggleAccepted, beginEdit, refine, cancelAi,
  openRecord, downloadManifest,
} = useFashionStudio(props.studio);
const { form, isGpt, isGemini, ratioOptions, submitting, polling, mediaSource, stateLabel, download, resume, pause } = props.studio;
const availablePlans = computed(() => plans.value.filter(item => !!item.direction === (studioMode.value === "director")));
const jobLabels = { queued: "待制作", running: "制作中", completed: "已完成", failed: "失败", uncertain: "待确认" };
async function sendToVlog(record: StudioRecord, index: number) {
  const draft = await prepareVlog(record, index);
  if (draft) emit("send-to-vlog", draft);
}
defineExpose({ openRecord });
</script>

<template>
  <section id="fashion-panel" class="fashion-workspace" role="tabpanel" aria-labelledby="fashion-tab">
    <section class="fashion-card fashion-product-card" aria-labelledby="fashion-product-title">
      <div class="fashion-card-heading">
        <div><h2 id="fashion-product-title">商品建档</h2><p>保存实物照片与需要保留的款式细节。</p></div>
        <button type="button" class="fashion-icon-button" aria-label="新建商品" :disabled="busy" @click="newProduct"><Plus :size="17" /></button>
      </div>
      <details v-if="products.length" class="fashion-library">
        <summary>商品库 <span>{{ products.length }} 款 · 此浏览器</span></summary>
        <ul>
          <li v-for="product in products" :key="product.id" :class="{ current: product.id === brief.productId }">
            <input v-model="selectedProductIds" type="checkbox" :value="product.id" :aria-label="`选择商品 ${product.brief.productName || '未命名商品'}`" :disabled="busy" />
            <button type="button" :disabled="busy" @click="loadProduct(product)">{{ product.brief.productName || '未命名商品' }}</button>
            <button type="button" class="fashion-icon-button" :aria-label="`移除商品 ${product.brief.productName || '未命名商品'}`" :disabled="busy" @click="removeProduct(product.id)"><X :size="13" /></button>
          </li>
        </ul>
        <button type="button" class="studio-secondary" :disabled="busy || !selectedProductIds.length" @click="batchGenerate">批量制作所选 {{ selectedProductIds.length }} 款</button>
        <p class="fashion-hint">按各商品已保存的方案和勾选项制作。未策划素材包的商品可沿用原设置。</p>
      </details>
      <label class="studio-field"><span>款式名称</span><input v-model="brief.productName" maxlength="60" placeholder="例如：米白针织开衫 / 款号 2301" :disabled="busy" /></label>
      <div class="studio-field fashion-upload-field" @dragover.prevent @drop.prevent="addPhotos($event.dataTransfer?.files)">
        <span>商品照片 <span class="studio-field-hint">{{ photos.length }} / {{ modelPhoto ? 7 : 8 }} 张 · 同一款商品</span></span>
        <ul v-if="photos.length" class="fashion-photo-list">
          <li v-for="(photo, index) in photos" :key="photo.url" class="fashion-photo-item">
            <img :src="photo.url" :alt="`商品图 ${index + 1} ${photo.role}`" />
            <select v-model="photo.role" :aria-label="`第 ${index + 1} 张商品图用途`" :disabled="busy"><option v-for="role in photoRoles" :key="role">{{ role }}</option></select>
            <button type="button" :aria-label="`移除第 ${index + 1} 张商品图`" :disabled="busy" @click="removePhoto(index)"><X :size="14" /></button>
          </li>
        </ul>
        <label v-if="photos.length + Number(!!modelPhoto) < 8" class="fashion-upload">
          <Upload :size="20" /><strong>{{ photos.length ? '添加商品照片' : '上传或拖入商品照片' }}</strong>
          <small>平铺、挂拍、正背面与细节图<br />JPG、PNG、WebP · 单张最大 20 MB</small>
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple :disabled="busy" aria-label="上传商品照片" @change="pickPhotos" />
        </label>
      </div>
      <button type="button" class="fashion-ai-button" :disabled="busy || !photos.length || aiAvailable === false" @click="analyze">
        <LoaderCircle v-if="aiBusy === '识别商品'" :size="15" class="studio-spin" /><Sparkles v-else :size="15" />{{ analysis ? '重新识别商品' : 'AI 识别商品' }}
      </button>
      <div v-if="analysis" class="fashion-analysis">
        <div class="fashion-analysis-heading">
          <label class="fashion-select-all">
            <input
              type="checkbox"
              :checked="allFeaturesSelected"
              :indeterminate="someFeaturesSelected"
              :disabled="busy || !analysis.attributes.length"
              aria-label="全选商品特征"
              @change="toggleAllFeatures(($event.target as HTMLInputElement).checked)"
            />
            <span>全选特征</span>
          </label>
          <p>{{ analysis.summary }} <small class="fashion-select-count">{{ selectedFeatureCount }}/{{ analysis.attributes.length }} 已选</small></p>
        </div>
        <div v-for="(attribute, index) in analysis.attributes" :key="index" class="fashion-attribute">
          <label class="fashion-attribute-lock">
            <input type="checkbox" :checked="brief.lockedFeatures?.includes(`${attribute.name}：${attribute.value}`)" :disabled="busy" @change="lockFeature(`${attribute.name}：${attribute.value}`, ($event.target as HTMLInputElement).checked)" />
            <span>{{ attribute.name }}</span>
          </label>
          <input :value="attribute.value" :aria-label="`商品特征 ${attribute.name}`" :disabled="busy" maxlength="200" @input="updateAttribute(index, ($event.target as HTMLInputElement).value)" />
          <small>{{ attribute.source === 'visible' ? `参考图 ${attribute.photoIndexes.join('、')}` : '待确认' }}</small>
        </div>
        <p class="fashion-hint">核对后勾选必须保留的特征，可直接修改识别结果。</p>
        <ul v-if="analysis.issues.length" class="fashion-issues"><li v-for="issue in analysis.issues" :key="issue">{{ issue }}</li></ul>
      </div>
      <label class="studio-field"><span>商品事实与关键细节</span><textarea v-model="brief.productFacts" rows="2" maxlength="2000" :disabled="busy" placeholder="补充已确认的面料、版型、纽扣或印花信息" /></label>
      <details class="fashion-advanced">
        <summary>指定模特 <span>{{ modelPhoto ? '已添加' : '可选' }}</span></summary>
        <div v-if="modelPhoto" class="studio-reference"><img :src="modelPhoto.url" alt="模特参考" /><span>{{ modelPhoto.file.name }}</span><button type="button" aria-label="移除模特照片" :disabled="busy" @click="removeModel"><X :size="15" /></button></div>
        <label v-else class="fashion-upload"><Upload :size="18" /><strong>上传成年模特照片</strong><input type="file" accept="image/png,image/jpeg,image/webp" :disabled="busy" aria-label="上传服装视觉模特照片" @change="pickModel" /></label>
      </details>
      <button type="button" class="studio-secondary fashion-full" :disabled="busy || !photos.length" @click="saveProductClick">保存商品与照片</button>
      <p v-if="loading" class="fashion-hint" role="status">正在载入商品库…</p>
    </section>

    <section class="fashion-card fashion-settings-card" aria-labelledby="fashion-settings-title">
      <div class="fashion-card-heading"><div><h2 id="fashion-settings-title">制作视觉</h2></div></div>
      <div class="fashion-choices fashion-mode" role="group" aria-label="制作方式">
        <button type="button" :class="{ active: studioMode === 'director' }" :aria-pressed="studioMode === 'director'" :disabled="busy" @click="switchStudioMode('director')">AI 视觉总监</button>
        <button type="button" :class="{ active: studioMode === 'manual' }" :aria-pressed="studioMode === 'manual'" :disabled="busy" @click="switchStudioMode('manual')">手动制作</button>
      </div>
      <template v-if="studioMode === 'director'">
        <label class="studio-field"><span>制作目的</span><select v-model="brief.packagePurpose" :disabled="busy"><option v-for="purpose in fashionPackagePurposes" :key="purpose.id" :value="purpose.id">{{ purpose.label }}</option></select></label>
        <label class="studio-field fashion-prompt"><span>用一句话说明需求 <span class="studio-field-hint">可选</span></span>
          <textarea v-model="brief.packageRequest" maxlength="1500" :disabled="busy" placeholder="例如：为中东市场做抖音新品视频素材，竖屏 10 秒，重点展示裙摆和领口。" />
        </label>
      </template>
      <div class="fashion-business-fields">
        <label class="studio-field"><span>主要客群</span><input v-model="brief.audience" :disabled="busy" maxlength="300" placeholder="例如：25–35 岁通勤女装客群" /></label>
        <label class="studio-field"><span>渠道与用途</span><input v-model="brief.channel" list="fashion-channels" :disabled="busy" maxlength="300" placeholder="商品详情页 / 抖音商品卡 / 微信看款" /></label>
        <datalist id="fashion-channels"><option>商品详情页</option><option>抖音商品卡</option><option>微信批发看款</option><option>小红书新品宣传</option></datalist>
      </div>
      <details class="fashion-advanced fashion-shop-options">
        <summary>扩展渠道与用途</summary>
        <label class="studio-field"><span>商品定位</span><input v-model="brief.positioning" :disabled="busy" maxlength="300" placeholder="日常基础款、轻商务、设计款" /></label>
        <label class="studio-field"><span>店铺视觉偏好</span><input v-model="brief.brandStyle" :disabled="busy" maxlength="300" placeholder="例如：自然光、浅灰背景、松弛姿态" /></label>
        <template v-if="studioMode === 'director' || brief.target === '模特展示' || brief.target === '场景图'">
          <label class="studio-field"><span>模特形象</span><select v-model="brief.modelAppearance" :disabled="busy"><option value="">自动匹配目标市场</option><option v-for="appearance in fashionModelAppearances" :key="appearance" :value="appearance">{{ appearance }}</option></select><small class="fashion-hint">可指定模特面孔，也可以让 AI 根据面向市场自动匹配。</small></label>
          <label class="studio-field"><span>面向市场</span><select v-model="brief.modelMarket" :disabled="busy"><option value="">暂不指定</option><option v-for="market in fashionModelMarkets" :key="market" :value="market">{{ market }}</option></select><small class="fashion-hint">AI 会结合市场调整模特气质、妆发与造型表达。</small></label>
        </template>
        <button type="button" class="studio-secondary" :disabled="busy" @click="savePreferences">保存为店铺默认设置</button>
      </details>
      <template v-if="studioMode === 'manual'">
      <div class="studio-field">
        <span>视觉目标</span>
        <div class="fashion-choices" role="group" aria-label="视觉目标"><button v-for="target in fashionTargets" :key="target" type="button" :class="{ active: brief.target === target }" :aria-pressed="brief.target === target" :disabled="busy" @click="brief.target = target">{{ target }}</button></div>
      </div>
      <label v-if="brief.target === '多色图'" class="studio-field"><span>目标颜色</span><input v-model="brief.colors" :disabled="busy" maxlength="180" placeholder="米白、浅灰、藏青" /><small class="fashion-hint">每个颜色制作独立图片，最多 6 色。</small></label>
      <label v-if="brief.target === '模特展示'" class="studio-field"><span>模特风格</span><select v-model="brief.modelStyle" :disabled="busy"><option v-for="style in fashionModelStyles" :key="style">{{ style }}</option></select></label>
      <label v-if="brief.target === '场景图'" class="studio-field"><span>展示场景</span><select v-model="brief.scene" :disabled="busy"><option v-for="scene in fashionScenes" :key="scene">{{ scene }}</option></select></label>
      <label class="studio-field fashion-prompt"><span>补充要求</span><textarea v-model="brief.customPrompt" maxlength="4000" :disabled="busy" placeholder="例如：需要正面、背面和纽扣细节三张图，适合通勤穿搭。" /></label>
      <button type="button" class="fashion-ai-button" :disabled="busy || !photos.length || aiAvailable === false" @click="plan"><LoaderCircle v-if="aiBusy === '规划图片'" :size="15" class="studio-spin" /><Sparkles v-else :size="15" />{{ availablePlans.length ? '重新规划图片' : 'AI 推荐图片方案' }}</button>
      </template>
      <button v-else type="button" class="fashion-ai-button" :disabled="busy || !photos.length || aiAvailable === false" @click="direct">
        <LoaderCircle v-if="aiBusy === '策划素材包'" :size="15" class="studio-spin" /><Sparkles v-else :size="15" />{{ availablePlans.length ? '重新策划素材包' : 'AI 策划素材包' }}
      </button>
      <p v-if="aiAvailable === false" class="fashion-hint">当前服务未开通 AI 策划，可切换到手动制作。</p>
      <div v-if="availablePlans.length" class="fashion-plan-options">
        <div v-if="studioMode === 'manual'" class="fashion-plan-tabs" role="group" aria-label="选择图片方案"><button v-for="item in availablePlans" :key="item.id" type="button" :class="{ active: selectedPlanId === item.id && planMode === 'ai' }" :aria-pressed="selectedPlanId === item.id && planMode === 'ai'" :disabled="busy" @click="choosePlan(item)">{{ item.title }}</button><button type="button" :aria-pressed="planMode === 'manual'" :disabled="busy" @click="planMode = 'manual'">使用手动设置</button></div>
        <template v-if="selectedPlan && availablePlans.includes(selectedPlan) && planMode === 'ai'">
          <p v-if="directorStale" class="fashion-hint">制作目的或需求有变，请重新策划素材包。</p>
          <h3 v-if="selectedPlan.direction">{{ selectedPlan.title }}</h3>
          <p class="fashion-plan-reason">{{ selectedPlan.reason }}</p>
          <dl v-if="selectedPlan.direction" class="fashion-direction">
            <template v-if="selectedPlan.direction.sellingPoints.length">
              <dt>展示重点</dt><dd>{{ selectedPlan.direction.sellingPoints.join('；') }}</dd>
            </template>
            <dt>模特</dt><dd>{{ selectedPlan.direction.model }}</dd>
            <dt>搭配</dt><dd>{{ selectedPlan.direction.styling }}</dd>
            <dt>拍法</dt><dd>{{ selectedPlan.direction.photography }}</dd>
          </dl>
          <ul v-if="selectedPlan.direction?.missing.length" class="fashion-issues">
            <li v-for="(issue, index) in selectedPlan.direction.missing" :key="index">{{ issue }}</li>
          </ul>
          <details v-if="selectedPlan.video" class="fashion-advanced">
            <summary>视频镜头 <span>{{ selectedPlan.video.ratio }} · {{ selectedPlan.video.duration }} 秒</span></summary>
            <ol class="fashion-video-beats">
              <li v-for="(beat, index) in selectedPlan.video.shots" :key="index"><strong>{{ beat.title }}</strong> {{ beat.direction }}</li>
            </ol>
          </details>
          <div v-for="shot in selectedPlan.shots" :key="shot.id" class="fashion-shot">
            <label class="fashion-shot-title"><input type="checkbox" :checked="selectedShotIds.includes(shot.id)" :disabled="busy" @change="toggleShot(shot.id, ($event.target as HTMLInputElement).checked)" /><strong>{{ shot.title }}</strong><span>{{ shot.videoAsset ? `${shot.videoAsset} · ` : '' }}{{ shot.ratio }}{{ shot.color ? ` · ${shot.color}` : '' }}</span></label>
            <p>{{ shot.description }}</p>
            <details><summary>调整这张图</summary><label class="studio-field"><span>拍摄要求</span><textarea v-model="shot.prompt" maxlength="3000" :disabled="busy" /></label><label class="studio-field"><span>画面比例</span><select v-model="shot.ratio" :disabled="busy"><option>1:1</option><option>2:3</option><option>3:2</option><option>9:16</option><option>16:9</option></select></label></details>
          </div>
        </template>
      </div>
      <details class="fashion-advanced">
        <summary>图片模型与尺寸 <span>{{ imageModels.length }} 个模型</span></summary>
        <label class="studio-field"><span>图片模型</span><select v-model="form.model" :disabled="!imageModels.length || busy"><option v-if="!imageModels.length" value="">连接图片 API Key 后选择</option><option v-for="model in imageModels" :key="model.id" :value="model.id">{{ model.label }}</option></select></label>
        <label v-if="isGpt" class="studio-field"><span>手动制作尺寸</span><select v-model="form.size" :disabled="busy"><option value="1024x1024">1:1 · 1024 × 1024</option><option value="1024x1536">2:3 · 1024 × 1536</option><option value="1536x1024">3:2 · 1536 × 1024</option></select></label>
        <label v-if="isGemini" class="studio-field"><span>手动制作比例</span><select v-model="form.ratio" :disabled="busy"><option v-for="ratio in ratioOptions" :key="ratio">{{ ratio }}</option></select></label>
        <label v-if="isGpt || isGemini" class="studio-field"><span>质量</span><select v-model="form.quality" :disabled="busy"><option value="auto">自动</option><option value="high">高</option></select></label>
      </details>
      <p v-if="isConnected && !imageModels.length" class="fashion-hint">当前图片 Key 没有可用模型，请管理 Key 并检查模型权限。</p>
      <div v-if="error || studio.error.value" class="studio-error" role="alert"><span>{{ error || studio.error.value }}</span><button type="button" aria-label="关闭错误" @click="error = ''; studio.error.value = ''"><X :size="14" /></button></div>
      <p v-if="storageError" class="studio-error" role="alert">{{ storageError }}</p>
      <div v-if="aiBusy" class="fashion-ai-status" role="status"><LoaderCircle :size="14" class="studio-spin" />正在{{ aiBusy }}…<button type="button" @click="cancelAi">取消</button></div>
      <label v-if="studioMode === 'director' && directorReady && aiAvailable !== false" class="fashion-review-option">
        <input v-model="autoReview" type="checkbox" :disabled="busy" />生成后自动检查款式
      </label>
      <button type="button" class="studio-generate fashion-generate" :disabled="busy || (isConnected && (!imageModels.length || (studioMode === 'director' && !directorReady)))" @click="generate"><LoaderCircle v-if="running || submitting" :size="17" class="studio-spin" /><Sparkles v-else :size="17" />{{ !isConnected ? '连接图片 API Key' : studioMode === 'director' && (!selectedPlan?.direction || directorStale) ? '先策划素材包' : planMode === 'ai' ? `制作所选 ${chosenShots.length} 张图片` : '生成服装视觉' }}<ArrowRight :size="16" /></button>
      <p class="fashion-billing">逐张提交图片任务，费用以实际账单为准。</p>
      <details class="fashion-plan"><summary>查看图片制作要求</summary><p class="fashion-prompt-preview">{{ generatedPrompt }}</p></details>
      <p v-if="feedback" class="fashion-feedback" role="status">{{ feedback }}</p>
      <details v-if="jobs.length" class="fashion-queue" open>
        <summary>制作任务 <span>{{ queuedCount }} 张待制作</span></summary>
        <div class="fashion-toolbar"><button v-if="running && !paused" type="button" class="studio-secondary" @click="pauseQueue"><Pause :size="13" />暂停后续任务</button><button v-else type="button" class="studio-secondary" :disabled="busy || !queuedCount" @click="runQueue">继续待制作任务</button></div>
        <ol><li v-for="job in jobs" :key="job.id"><span>{{ job.productName }} · {{ job.brief.shot?.title || job.brief.target }}<small v-if="job.error">{{ job.error }}</small></span><strong :data-state="job.state">{{ jobLabels[job.state] }}</strong><button type="button" class="fashion-icon-button" :disabled="job.state === 'running' || running" :aria-label="`移除任务 ${job.productName}`" @click="removeJob(job)"><X :size="12" /></button></li></ol>
      </details>
    </section>

    <section class="fashion-card fashion-output-card" aria-labelledby="fashion-output-title">
      <div class="fashion-card-heading"><div><h2 id="fashion-output-title">视觉成果</h2><p>{{ brief.productName || '当前商品' }} · 图片检查与修改</p></div><button v-if="productRecords.length" type="button" class="fashion-icon-button" aria-label="下载商品成果清单" @click="downloadManifest"><Download :size="15" /></button></div>
      <div v-if="productRecords.length > 1" class="fashion-toolbar"><label><input v-model="showVersions" type="checkbox" />显示全部任务与版本（{{ productRecords.length }}）</label></div>
      <div v-for="record in visibleRecords" :key="record.id" class="fashion-record">
        <p class="fashion-result-caption">{{ record.fashion?.shot?.title || record.fashion?.target }}<span v-if="record.fashion?.revision"> · 修改版本</span></p>
        <div v-if="record.media.length" class="fashion-results" :class="{ single: record.media.length === 1 }">
          <article v-for="(item, index) in record.media" :key="index" class="fashion-result">
            <a :href="mediaSource(item)" target="_blank" rel="noopener noreferrer" aria-label="打开服装视觉原图"><img :src="mediaSource(item)" :alt="`${record.fashion?.productName || '服装'} ${record.fashion?.shot?.title || record.fashion?.target}`" /></a>
            <div class="fashion-result-tools"><button type="button" @click="download(record, index)"><Download :size="13" />下载</button><button type="button" :disabled="busy || aiAvailable === false" @click="review(record, index)">检查款式</button><button type="button" :disabled="busy" @click="beginEdit(record, index)">修改这张</button></div>
            <div class="fashion-result-tools"><button type="button" :aria-pressed="record.fashionAccepted?.includes(index) || false" :class="{ accepted: record.fashionAccepted?.includes(index) }" @click="toggleAccepted(record, index)"><Check :size="13" />{{ record.fashionAccepted?.includes(index) ? '已采用' : '标记采用' }}</button><button type="button" @click="comparison = { record, index }">对比原图</button></div>
            <div v-if="record.fashionAccepted?.includes(index)" class="fashion-result-tools">
              <button type="button" :disabled="busy" @click="sendToVlog(record, index)">发送至服装 vlog <ArrowRight :size="13" /></button>
            </div>
            <div v-if="record.fashionReviews?.[index]" class="fashion-review"><strong>{{ record.fashionReviews[index]!.summary }}</strong><ul v-if="record.fashionReviews[index]!.issues.length"><li v-for="issue in record.fashionReviews[index]!.issues" :key="issue.feature"><b>{{ issue.feature }}</b> {{ issue.detail }}</li></ul><small>AI 检查供参考，采用前请核对实物。</small></div>
          </article>
        </div>
        <div v-else class="fashion-task" role="status"><LoaderCircle v-if="record.state === 'submitting' || polling.has(record.id)" :size="20" class="studio-spin" /><strong>{{ stateLabel(record) }}</strong><p v-if="record.error">{{ record.error }}</p><button v-if="record.taskId && record.state !== 'completed' && record.state !== 'failed'" type="button" class="studio-secondary" @click="polling.has(record.id) ? pause(record) : resume(record)">{{ polling.has(record.id) ? '暂停查询' : '继续查询' }}</button><a v-if="record.state === 'uncertain'" :href="`${studio.CONSOLE_ORIGIN}/usage`" target="_blank" rel="noopener noreferrer">前往控制台确认任务</a></div>
      </div>
      <div v-if="!currentRecord" class="fashion-output-empty"><Image :size="28" /><strong>商品图片会显示在这里</strong><p>上传商品图后，可让 AI 规划一套图片，再选择需要制作的内容。</p></div>
      <div v-if="editTarget" class="fashion-edit">
        <div class="fashion-card-heading"><h3>修改所选图片</h3><button type="button" class="fashion-icon-button" aria-label="关闭图片修改" :disabled="busy" @click="editTarget = undefined"><X :size="14" /></button></div>
        <img :src="mediaSource(editTarget.record.media[editTarget.index]!)" alt="待修改图片" />
        <label class="studio-field"><span>修改要求</span><textarea v-model="editInstruction" maxlength="1500" :disabled="busy" placeholder="例如：保留模特与姿势，背景换成咖啡店，修正袖口条纹。" /></label>
        <button type="button" class="fashion-ai-button" :disabled="busy || !editInstruction.trim() || aiAvailable === false" @click="refine"><Sparkles :size="14" />生成修改版本</button>
      </div>
      <div v-if="comparison" class="fashion-comparison">
        <div class="fashion-card-heading"><h3>{{ previousVersion ? '修改前后' : '原图与成果' }}</h3><button type="button" class="fashion-icon-button" aria-label="关闭图片对比" @click="comparison = undefined"><X :size="14" /></button></div>
        <div>
          <figure v-if="previousVersion"><img :src="mediaSource(previousVersion)" alt="修改前" /><figcaption>修改前</figcaption></figure>
          <template v-else><figure v-for="(photo, index) in comparisonOriginals" :key="index"><img :src="photo.url" :alt="photo.role" /><figcaption>原图 · {{ photo.role }}</figcaption></figure></template>
          <figure><img :src="mediaSource(comparison.record.media[comparison.index]!)" alt="生成结果" /><figcaption>{{ previousVersion ? '修改后' : '生成结果' }}</figcaption></figure>
        </div>
      </div>
    </section>
  </section>
</template>

<style src="../styles/studio-fashion.css"></style>
