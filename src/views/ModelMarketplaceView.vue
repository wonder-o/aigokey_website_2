<template>
  <div class="market-page">
    <SiteHeader @trial="$router.push('/free-trial/')" />

    <main>
      <h1 class="sr-only">{{ copy.pageTitle }}</h1>
      <section class="market-shell market-catalog" :aria-label="copy.catalog">
        <div class="market-tools">
          <div class="market-topline">
            <div class="market-categories" role="group" :aria-label="copy.filterByType">
              <button
                v-for="category in categories"
                :key="category.id"
                type="button"
                :aria-pressed="selectedCategory === category.id"
                :class="{ active: selectedCategory === category.id }"
                @click="selectedCategory = category.id"
              >
                {{ category.label }}<span>{{ category.count }}</span>
              </button>
            </div>

            <div class="market-actions">
              <label class="market-search">
                <Search :size="17" aria-hidden="true" />
                <span class="sr-only">{{ copy.searchLabel }}</span>
                <input v-model="query" type="search" :placeholder="copy.searchPlaceholder" />
              </label>
              <label class="market-sort">
                <span class="sr-only">{{ copy.sortBy }}</span>
                <select v-model="sortBy">
                  <option value="featured">{{ copy.featured }}</option>
                  <option value="name">{{ copy.sortByName }}</option>
                </select>
                <ChevronDown :size="14" aria-hidden="true" />
              </label>
            </div>
          </div>

          <div class="market-provider-row">
            <span class="provider-label">{{ copy.providers }}</span>
            <div class="provider-options" role="group" :aria-label="copy.filterByProvider">
              <button
                v-for="provider in providers"
                :key="provider.id"
                type="button"
                :aria-pressed="selectedProvider === provider.id"
                :class="{ active: selectedProvider === provider.id }"
                @click="selectedProvider = provider.id"
              >
                {{ provider.label }}<span>{{ provider.count }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="market-results-head">
          <p>{{ copy.showing }} <strong>{{ filteredModels.length }}</strong> {{ copy.modelsUnit }}</p>
          <button v-if="hasActiveFilters" class="market-clear" type="button" @click="clearFilters">
            <RotateCcw :size="14" aria-hidden="true" />{{ copy.clearFilters }}
          </button>
        </div>

        <div v-if="filteredModels.length" class="market-grid">
          <article
            v-for="model in filteredModels"
            :key="model.id"
            class="model-card"
            :style="{ '--model-accent': providerAccent(model.providerId) }"
          >
            <div class="model-card-top">
              <span class="model-logo" aria-hidden="true">{{ providerMark(model.displayProvider) }}</span>
              <div class="model-card-title">
                <span class="model-provider">{{ model.displayProvider }}</span>
                <h2>{{ model.name }}</h2>
              </div>
              <span class="model-kind">{{ model.displayType }}</span>
            </div>

            <div class="model-id-block">
              <span class="model-field-label">{{ copy.modelId }}</span>
              <div class="model-id-list">
                <code v-for="modelId in model.apiIds" :key="modelId">{{ modelId }}</code>
              </div>
            </div>

            <div class="model-price-block">
              <span class="model-field-label">{{ copy.price }}</span>
              <p v-if="model.quotedPricing && (model.quotedPricing.modelId !== model.apiIds[0] || model.apiIds.length > 1)" class="quote-model">{{ copy.quotedModel }} {{ model.quotedPricing.modelId }}</p>
              <template v-if="model.quotedPricing">
                <table class="price-comparison" :aria-label="copy.priceComparison">
                  <thead>
                    <tr>
                      <th scope="col">{{ copy.billingItem }}</th>
                      <th scope="col">{{ model.officialPricing?.partner ? copy.providerListedPrice : copy.officialPrice }}</th>
                      <th scope="col">{{ copy.ourPrice }}</th>
                      <th scope="col">{{ copy.priceRatio }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="price in model.comparisonPrices" :key="price.label">
                      <th scope="row">{{ price.label }}</th>
                      <td>
                        <template v-if="price.officialCny !== undefined">
                          <span v-if="price.alternateCny !== undefined" class="compare-detail">{{ comparisonBaseLabel(model.officialPricing) }}</span>
                          <span class="compare-amount">{{ formatOfficialPrice(price.officialCny, model.officialPricing) }}</span>
                          <template v-if="price.alternateCny !== undefined && model.officialPricing?.alternate">
                            <span class="compare-detail compare-alternate">{{ copy[model.officialPricing.alternate.label] }}</span>
                            <span class="compare-amount">{{ formatOfficialPrice(price.alternateCny, model.officialPricing) }}</span>
                          </template>
                        </template>
                        <span v-else class="compare-detail">{{ copy.noComparablePrice }}</span>
                      </td>
                      <td>
                        <strong v-if="price.amountCny !== undefined" class="compare-amount compare-ours">{{ formatPrice(price.amountCny, 9) }}</strong>
                        <span v-if="price.credits !== undefined" class="compare-detail">{{ formatNumber(price.credits, 9) }} {{ copy.credits }}</span>
                      </td>
                      <td>
                        <span v-if="price.amountCny === undefined || price.officialCny === undefined" class="compare-detail">{{ copy.noRatio }}</span>
                        <template v-else>
                          <span v-if="price.alternateCny !== undefined" class="compare-detail">{{ comparisonBaseLabel(model.officialPricing) }}</span>
                          <span :class="['compare-ratio', { savings: price.amountCny < price.officialCny }]">
                            {{ formatRatio(price.amountCny, price.officialCny, model.officialPricing) }}
                          </span>
                          <template v-if="price.alternateCny !== undefined && model.officialPricing?.alternate">
                            <span class="compare-detail compare-alternate">{{ copy[model.officialPricing.alternate.label] }}</span>
                            <span :class="['compare-ratio', { savings: price.amountCny < price.alternateCny }]">
                              {{ formatRatio(price.amountCny, price.alternateCny, model.officialPricing) }}
                            </span>
                          </template>
                        </template>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p class="compare-basis">{{ model.quotedPricing.prices[0]?.unit === '/1M' ? copy.perMillion : copy.perSecond }}</p>
                <p v-if="model.officialPricing" class="quote-note">
                  {{ officialPricingNote(model.officialPricing) }}
                  <template v-if="model.officialPricing.usd">
                    <a :href="usdToCny.url" target="_blank" rel="noopener noreferrer">{{ copy.exchangeRate }} {{ usdToCny.date }} · US$1 ≈ ¥{{ usdToCny.rate }}</a>
                  </template>
                  <span class="compare-sources">
                    <a :href="model.officialPricing.url" target="_blank" rel="noopener noreferrer">{{ copy.officialSource }}</a>
                    <a v-if="model.officialPricing.additionalUrl" :href="model.officialPricing.additionalUrl" target="_blank" rel="noopener noreferrer">{{ copy.additionalSource }}</a>
                    <time :datetime="officialPricingCheckedOn">{{ copy.checkedOn }} {{ officialPricingCheckedOn }}</time>
                  </span>
                </p>
              </template>
              <div v-else-if="model.priceItems.length" class="model-price-list">
                <div v-for="price in model.priceItems.slice(0, 2)" :key="`${price.label}-${price.unit}`" class="model-price-row">
                  <span class="price-label">{{ price.label }}</span>
                  <span class="price-values">
                    <del v-if="price.discounted !== null">{{ formatPrice(price.original) }}</del>
                    <strong>{{ formatPrice(price.discounted ?? price.original) }}</strong>
                    <small>{{ price.unit }}</small>
                  </span>
                </div>
                <span v-if="model.priceItems.length > 2" class="price-more">+{{ model.priceItems.length - 2 }} {{ copy.morePrices }}</span>
              </div>
              <span v-else class="price-unavailable">{{ model.billingInvalid ? copy.unavailable : copy.priceNotListed }}</span>
              <p v-if="model.quotedPricing?.unsupportedResolutions.length" class="quote-note">{{ copy.unsupported }} {{ model.quotedPricing.unsupportedResolutions.join(' / ') }}</p>
            </div>
          </article>
        </div>

        <div v-else class="market-empty">
          <SearchX :size="27" aria-hidden="true" />
          <p>{{ copy.empty }}</p>
          <button type="button" @click="clearFilters">{{ copy.clearFilters }}</button>
        </div>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useHead } from '@unhead/vue'
import { ChevronDown, RotateCcw, Search, SearchX } from '@lucide/vue'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import { toTraditionalText, useI18n } from '@/composables/useI18n'
import marketplaceCatalog from '@/data/marketplace-models.json'
import { marketplaceOfficialPricing, officialPricingCheckedOn, usdToCny } from '@/data/marketplace-official-pricing'
import { SITE_ORIGIN } from '@/config/site'

type CategoryId = number | 'all'
type Billing = {
  billing_type?: string
  billing_rule?: string
  prompt_rate?: number
  completion_rate?: number
  cached_rate?: number
  claude_cache_read_rate?: number
  claude_cache_creation_rate?: number
  fixed_rate?: number
  duration_rate?: number
  extended_config?: string
  pricing_tiers?: string
}
type MarketplaceModel = {
  id: number
  sortOrder: number
  name: string
  modelId: string
  apiIds: string[]
  mids: string[]
  provider: string
  providerEn: string
  providerId: number
  type: string
  typeEn: string
  typeId: number
  billing?: Billing
  billingInvalid: boolean
  globalDiscount?: number | null
  globalDiscountEnabled?: number | null
  baseGlobalDiscount?: number | null
  cacheReadGlobalDiscount?: number | null
  resolutionDiscounts?: Record<string, number> | null
  quotedPricing?: {
    modelId: string
    source: { file: string; sheet: string; range: string }
    prices: Array<{ label: string; amount: number; unit: string; amountCny?: number }>
    unsupportedResolutions: string[]
  }
}
type PriceItem = { label: string; original: number; discounted: number | null; unit: string }
type OfficialPricing = (typeof marketplaceOfficialPricing)[string]
type ComparisonPrice = {
  label: string
  amountCny?: number
  credits?: number
  officialCny?: number
  alternateCny?: number
}
type DisplayModel = MarketplaceModel & {
  displayProvider: string
  displayType: string
  priceItems: PriceItem[]
  officialPricing: OfficialPricing
  comparisonPrices: ComparisonPrice[]
}

const { lang } = useI18n()
const selectedCategory = ref<CategoryId>('all')
const selectedProvider = ref('all')
const query = ref('')
const sortBy = ref<'featured' | 'name'>('featured')
const marketplaceModels = marketplaceCatalog as MarketplaceModel[]
const typeOrder = [3, 2, 1, 8, 54, 53, 201]
const providerOrder = [1, 347, 355, 348, 5, 354, 39, 172, 194, 67, 86, 173, 220, 346, 351, 352, 359]
const providerAccents = ['#176fc1', '#199d8a', '#a254c7', '#e5723e', '#c47745', '#d14e69', '#2474d8']
const typeLabels: Record<number, { zh: string; en: string }> = {
  3: { zh: '视频', en: 'Video' },
  2: { zh: '图像', en: 'Image' },
  1: { zh: '聊天', en: 'Chat' },
  8: { zh: '音频', en: 'Audio' },
  54: { zh: '排序', en: 'Rerank' },
  53: { zh: '向量', en: 'Embedding' },
  201: { zh: '媒体工具', en: 'Media tools' },
}

const copyByLang = {
  zh: {
    pageTitle: '模型服务', catalog: '模型目录', all: '全部',
    filterByType: '按模型类型筛选', providers: '模型品牌', filterByProvider: '按模型品牌筛选', allProviders: '全部品牌',
    searchLabel: '搜索模型', searchPlaceholder: '搜索模型名称、模型 ID 或品牌', sortBy: '排序方式', featured: '推荐排序', sortByName: '按名称排序',
    showing: '共找到', modelsUnit: '款模型', clearFilters: '清除筛选', modelId: '模型 ID', price: '价格', morePrices: '项价格', unavailable: '暂不可用', priceNotListed: '价格暂未显示', empty: '没有找到匹配的模型', unsupported: '不支持', quotedModel: '报价型号',
    titleMeta: '模型广场 · AIGOKEY', descriptionMeta: '浏览模型广场中的模型、API 模型 ID 和价格。',
    priceComparison: '官方与 AIGOKEY 价格对比', billingItem: '计费项', officialPrice: '官方价', providerListedPrice: '厂商公示价',
    ourPrice: 'AIGOKEY 价', priceRatio: '价格比例', peak: '高峰', offPeak: '空闲', listPrice: '目录价', promotionalPrice: '活动价',
    noComparablePrice: '暂无同规格价', noRatio: '—', credits: '站内额度', perMillion: '人民币 / 百万 Token · 缓存命中', perSecond: '人民币 / 秒',
    officialSource: '官方价格来源', additionalSource: '更多计费说明', exchangeRate: '汇率', checkedOn: '核对日期',
  },
  en: {
    pageTitle: 'Model services', catalog: 'Model catalog', all: 'All models',
    filterByType: 'Filter by model type', providers: 'Providers', filterByProvider: 'Filter by provider', allProviders: 'All providers',
    searchLabel: 'Search models', searchPlaceholder: 'Search model, model ID, or provider', sortBy: 'Sort models', featured: 'Recommended', sortByName: 'Name',
    showing: 'Showing', modelsUnit: 'models', clearFilters: 'Clear filters', modelId: 'Model ID', price: 'Price', morePrices: 'more prices', unavailable: 'Unavailable', priceNotListed: 'Price not listed', empty: 'No models match your filters', unsupported: 'Unsupported', quotedModel: 'Quoted model',
    titleMeta: 'Model Marketplace · AIGOKEY', descriptionMeta: 'Browse models in the marketplace with API model IDs and pricing.',
    priceComparison: 'Official and AIGOKEY price comparison', billingItem: 'Billing item', officialPrice: 'Official', providerListedPrice: 'Vendor listed',
    ourPrice: 'AIGOKEY', priceRatio: 'Price ratio', peak: 'Peak', offPeak: 'Off-peak', listPrice: 'List', promotionalPrice: 'Offer',
    noComparablePrice: 'No matching rate', noRatio: '—', credits: 'credits', perMillion: 'CNY / million tokens · cache hits', perSecond: 'CNY / second',
    officialSource: 'Official price source', additionalSource: 'More billing details', exchangeRate: 'FX rate', checkedOn: 'Checked',
  },
} as const

function localizeTraditional<T>(value: T): T {
  if (typeof value === 'string') return toTraditionalText(value) as T
  if (Array.isArray(value)) return value.map((item) => localizeTraditional(item)) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, localizeTraditional(nested)])) as T
  return value
}

const copy = computed(() => {
  if (lang.value === 'en') return copyByLang.en
  return lang.value === 'zh-TW' ? localizeTraditional(copyByLang.zh) : copyByLang.zh
})

function parseJson<T>(value: string | undefined, fallback: T): T {
  if (!value) return fallback
  try { return JSON.parse(value) as T } catch { return fallback }
}

function priceFactor(model: MarketplaceModel) {
  const discount = Number(model.globalDiscount)
  return model.globalDiscountEnabled === 1 && Number.isFinite(discount) && discount >= 0 ? discount : 1
}

function makePrice(label: string, originalValue: unknown, unit: string, factor: number): PriceItem | null {
  const original = Number(originalValue)
  if (!Number.isFinite(original) || original <= 0) return null
  const discounted = Math.round(original * factor * 10000) / 10000
  return { label, original, discounted: Math.abs(discounted - original) < 0.0000001 ? null : discounted, unit }
}

function cheapestPrice(values: unknown[], label: string, unit: string, factor: number) {
  const prices = values.map(Number).filter((value) => Number.isFinite(value) && value > 0)
  return prices.length ? makePrice(label, Math.min(...prices), unit, factor) : null
}

function priceItems(model: MarketplaceModel): PriceItem[] {
  const billing = model.billing
  if (!billing) return []

  const factor = priceFactor(model)
  const rule = billing.billing_rule ?? ''
  const extended = parseJson<Record<string, any>>(billing.extended_config, {})
  const tiers = parseJson<Array<Record<string, any>>>(billing.pricing_tiers, [])
  const enabledTiers = tiers.filter((tier) => tier.enabled !== false)
  const lines: PriceItem[] = []

  if (billing.billing_type === 'tokens') {
    if (rule === 'seedance2.0' && extended.resolution_rates) {
      const rates: Array<{ original: number; factor: number }> = []
      for (const [resolution, values] of Object.entries(extended.resolution_rates as Record<string, Record<string, number>>)) {
        const resolutionFactor = model.globalDiscountEnabled === 1
          ? Number(model.resolutionDiscounts?.[resolution.toLowerCase()] ?? model.baseGlobalDiscount ?? factor)
          : 1
        for (const value of Object.values(values)) {
          const original = Number(value)
          if (Number.isFinite(original) && original > 0) rates.push({ original, factor: resolutionFactor })
        }
      }
      if (rates.length) {
        rates.sort((left, right) => left.original * left.factor - right.original * right.factor)
        const cheapest = rates[0]
        const price = makePrice('起价', cheapest.original, '/1M', cheapest.factor)
        if (price) lines.push(price)
      }
    } else if (rule === 'tiered' || rule === 'doubao_chat' || rule === 'gpt_chat' || rule === 'claude' || rule === 'gemini') {
      const firstTier = enabledTiers[0]
      const input = makePrice('输入', firstTier?.prompt_rate ?? billing.prompt_rate, '/1M', factor)
      const output = makePrice('输出', firstTier?.completion_rate ?? billing.completion_rate, '/1M', factor)
      if (input) lines.push(input)
      if (output) lines.push(output)
    } else if (rule === 'multimodal') {
      const input = makePrice('文本入', billing.prompt_rate, '/1M', factor)
      const imageInput = makePrice('图片入', extended.image_prompt_rate, '/1M', factor)
      const output = makePrice('文本出', billing.completion_rate, '/1M', factor)
      const imageOutput = makePrice('图片出', extended.image_completion_rate, '/1M', factor)
      lines.push(...[input, imageInput, output, imageOutput].filter((item): item is PriceItem => item !== null))
    } else if (rule === 'seedance1.5pro' || rule === 'seedance1.0' || rule === 'volcengine') {
      const values = rule === 'seedance1.5pro'
        ? [extended.base_rate, extended.audio_rate]
        : rule === 'seedance1.0' ? [extended.online_rate, extended.offline_rate] : [extended.volc_base_rate, extended.volc_audio_rate, extended.volc_video_rate]
      const item = cheapestPrice(values, '起价', '/1M', factor)
      if (item) lines.push(item)
    } else {
      const input = makePrice('输入', billing.prompt_rate, '/1M', factor)
      const output = makePrice('输出', billing.completion_rate, '/1M', factor)
      const cacheDiscount = Number(model.cacheReadGlobalDiscount)
      const cacheFactor = model.globalDiscountEnabled === 1 && Number.isFinite(cacheDiscount) ? cacheDiscount : factor
      const cached = makePrice('读缓', billing.cached_rate || billing.claude_cache_read_rate, '/1M', cacheFactor)
      const cacheWrite = makePrice('写缓', billing.claude_cache_creation_rate, '/1M', factor)
      lines.push(...[input, output, cached, cacheWrite].filter((item): item is PriceItem => item !== null))
    }
    return lines
  }

  if (billing.billing_type === 'requests') {
    const unit = rule === 'volc_image_enhance' ? '/千次' : rule === 'characters' ? '/万字符' : rule === 'standard' && extended.request_unit === 'per_1k' ? '/千次' : '/张'
    let values: unknown[] = []
    if (rule === 'image_resolution' || rule === 'image_size_pixel' || rule === 'vidu_image') {
      values = enabledTiers.map((tier) => tier.quality_pricing ? tier.rate_low : tier.rate)
    } else if (rule === 'image_resolution_io') {
      values = enabledTiers.flatMap((tier) => [tier.input_rate, tier.rate])
    } else if (rule === 'volc_seedream_pro') {
      values = enabledTiers.flatMap((tier) => [tier.rate, tier.layer_rate])
    } else if (rule === 'volc_image_enhance') {
      values = Object.values(extended.price_table ?? {})
    } else {
      values = [billing.fixed_rate]
    }
    const item = cheapestPrice(values, '起价', unit, factor)
    return item ? [item] : []
  }

  if (billing.billing_type === 'duration') {
    const durationUnit = rule === 'volc_audio_gen' || extended.duration_unit === 'minute' ? '/分钟' : '/秒'
    let values: unknown[] = []
    if (rule === 'video_resolution' || rule === 'minimax_h3' || rule === 'video_quality') {
      values = enabledTiers.map((tier) => tier.rate)
    } else if (rule === 'video_seconds_io' || rule === 'video_seconds_ref') {
      values = enabledTiers.flatMap((tier) => [tier.input_rate, tier.rate, tier.rate_no_ref, tier.rate_ref, tier.input_rate_ref])
    } else if (rule === 'kling_video' || rule === 'vidu_video' || rule === 'volc_enhance_cascade' || rule === 'volc_audio_gen') {
      const disabled = new Set<string>(extended.price_table_disabled ?? [])
      values = Object.entries(extended.price_table ?? {}).filter(([key]) => !disabled.has(key)).map(([, value]) => value)
    } else if (rule === 'kling4_video' || rule === 'video_res_ref') {
      values = Object.values(extended.resolution_rates ?? {}).flatMap((entry: any) => [entry.with_input, entry.no_input])
    } else {
      values = [billing.duration_rate]
    }
    const item = cheapestPrice(values, '起价', durationUnit, factor)
    return item ? [item] : []
  }

  const fallback = makePrice('起价', billing.fixed_rate, '/次', factor)
  return fallback ? [fallback] : []
}

function displayProvider(model: MarketplaceModel) {
  const provider = lang.value === 'en' && model.providerEn ? model.providerEn : model.provider
  return lang.value === 'zh-TW' ? toTraditionalText(provider) : provider
}

function displayType(model: MarketplaceModel) {
  const type = lang.value === 'en' ? typeLabels[model.typeId]?.en ?? model.typeEn ?? model.type : typeLabels[model.typeId]?.zh ?? model.type
  return lang.value === 'zh-TW' ? toTraditionalText(type) : type
}

const displayModels = computed<DisplayModel[]>(() => marketplaceModels
  .map((model) => {
    const quote = model.quotedPricing
    const officialPricing = quote && marketplaceOfficialPricing[quote.modelId]
    const exchangeRate = officialPricing?.usd ? usdToCny.rate : 1
    const comparisonPrices = (quote?.prices ?? []).map((price) => {
      const key = price.label.replace(/k$/i, 'K')
      const officialAmount = officialPricing?.amounts[key]
      const alternateAmount = officialPricing?.alternate?.amounts[key]
      return {
        label: localizePriceLabel(price.label),
        amountCny: price.unit === '/1M' ? price.amountCny : price.amount,
        credits: price.unit === '/1M' ? price.amount : undefined,
        officialCny: officialAmount === undefined ? undefined : officialAmount * exchangeRate,
        alternateCny: alternateAmount === undefined ? undefined : alternateAmount * exchangeRate,
      }
    })
    return {
      ...model,
      displayProvider: displayProvider(model),
      displayType: displayType(model),
      priceItems: quote ? [] : priceItems(model),
      officialPricing,
      comparisonPrices,
    }
  })
  .sort((left, right) => {
    const providerDifference = providerOrder.indexOf(left.providerId) - providerOrder.indexOf(right.providerId)
    if (providerDifference !== 0) return providerDifference
    const typeDifference = typeOrder.indexOf(left.typeId) - typeOrder.indexOf(right.typeId)
    if (typeDifference !== 0) return typeDifference
    return left.sortOrder - right.sortOrder
  }))

const categories = computed(() => [
  { id: 'all' as const, label: copy.value.all, count: displayModels.value.length },
  ...Array.from(new Set(displayModels.value.map((model) => model.typeId)))
    .sort((a, b) => typeOrder.indexOf(a) - typeOrder.indexOf(b))
    .map((typeId) => {
      const model = displayModels.value.find((item) => item.typeId === typeId)!
      return { id: typeId, label: displayType(model), count: displayModels.value.filter((item) => item.typeId === typeId).length }
    }),
])

const providers = computed(() => [
  { id: 'all', label: copy.value.allProviders, count: displayModels.value.length },
  ...Array.from(new Set(displayModels.value.map((model) => model.providerId)))
    .sort((a, b) => providerOrder.indexOf(a) - providerOrder.indexOf(b))
    .map((providerId) => {
    const model = displayModels.value.find((item) => item.providerId === providerId)!
    return { id: String(providerId), label: model.displayProvider, count: displayModels.value.filter((item) => item.providerId === providerId).length }
  }),
])

const filteredModels = computed(() => {
  const searchTerm = query.value.trim().toLocaleLowerCase()
  const filtered = displayModels.value.filter((model) => {
    const matchesCategory = selectedCategory.value === 'all' || model.typeId === selectedCategory.value
    const matchesProvider = selectedProvider.value === 'all' || String(model.providerId) === selectedProvider.value
    const searchable = [model.name, model.modelId, model.apiIds.join(' '), model.quotedPricing?.modelId, model.displayProvider, model.displayType].join(' ').toLocaleLowerCase()
    return matchesCategory && matchesProvider && (!searchTerm || searchable.includes(searchTerm))
  })

  if (sortBy.value === 'name') return filtered.sort((a, b) => a.name.localeCompare(b.name, lang.value))
  return filtered
})

const hasActiveFilters = computed(() => selectedCategory.value !== 'all' || selectedProvider.value !== 'all' || query.value.trim().length > 0)

function clearFilters() {
  selectedCategory.value = 'all'
  selectedProvider.value = 'all'
  query.value = ''
}

watch(lang, () => { selectedProvider.value = 'all' })

function providerAccent(providerId: number) {
  const providerIds = Array.from(new Set(marketplaceModels.map((model) => model.providerId)))
  return providerAccents[providerIds.indexOf(providerId) % providerAccents.length]
}

function providerMark(provider: string) {
  return provider.replace(/\s+/g, '').slice(0, 2).toUpperCase()
}

function localizePriceLabel(label: string) {
  if (lang.value === 'en') {
    const labels: Record<string, string> = { 输入: 'Input', 输出: 'Output', 缓存: 'Cache hit' }
    return labels[label] ?? label
  }
  return lang.value === 'zh-TW' ? toTraditionalText(label) : label
}

function officialPricingNote(pricing: NonNullable<OfficialPricing>) {
  if (lang.value === 'en') return pricing.note.en
  return lang.value === 'zh-TW' ? toTraditionalText(pricing.note.zh) : pricing.note.zh
}

function comparisonBaseLabel(pricing: OfficialPricing) {
  return pricing?.alternate?.label === 'offPeak' ? copy.value.peak : copy.value.listPrice
}

function formatNumber(value: number, maximumFractionDigits: number) {
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits }).format(value)
}

function formatPrice(value: number, maximumFractionDigits = 4) {
  return `¥${formatNumber(value, maximumFractionDigits)}`
}

function formatOfficialPrice(value: number, pricing: OfficialPricing) {
  return `${pricing?.usd || pricing?.estimated ? '≈' : ''}${formatPrice(value)}`
}

function formatRatio(ours: number, official: number, pricing: OfficialPricing) {
  const ratio = ours / official
  const approximate = pricing?.usd || pricing?.estimated ? '≈' : ''
  if (lang.value === 'en' || ratio > 1) return `${approximate}${formatNumber(ratio * 100, 1)}%`
  return `${approximate}${formatNumber(ratio * 10, 2)}折`
}

useHead(() => ({
  title: copy.value.titleMeta,
  meta: [
    { name: 'description', content: copy.value.descriptionMeta },
    { property: 'og:title', content: copy.value.titleMeta },
    { property: 'og:description', content: copy.value.descriptionMeta },
  ],
  link: [{ rel: 'canonical', href: `${SITE_ORIGIN}/models/` }],
}))
</script>

<style scoped>
.market-page { min-height: 100vh; color: #172d40; background: #fff; }
.market-page :where(h1, h2, p) { margin: 0; }
.market-shell { width: min(1180px, calc(100% - 48px)); margin: 0 auto; }
.market-catalog { padding-top: 20px; padding-bottom: 92px; }
.market-tools { border: 1px solid #dce5ec; border-radius: 10px; background: #fbfdff; box-shadow: 0 9px 25px rgba(28,64,97,.035); }
.market-topline { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 16px 17px; border-bottom: 1px solid #e6edf2; }
.market-categories { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.market-categories button, .provider-options button { display: inline-flex; align-items: center; gap: 8px; min-height: 35px; padding: 0 11px; border: 1px solid transparent; border-radius: 6px; color: #5a6e80; background: transparent; font: inherit; font-size: 12px; font-weight: 760; cursor: pointer; transition: color .16s ease, border-color .16s ease, background .16s ease; }
.market-categories button span, .provider-options button span { color: #899aa8; font-family: "IBM Plex Mono", "Cascadia Code", monospace; font-size: 10px; }
.market-categories button:hover, .provider-options button:hover { border-color: #d6e4ef; color: #2468f2; background: #fff; }
.market-categories button.active, .provider-options button.active { border-color: #cfe0f4; color: #1d5fcb; background: #edf5ff; }
.market-actions { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.market-search { display: flex; align-items: center; gap: 8px; width: min(330px, 31vw); min-height: 38px; padding: 0 10px; border: 1px solid #dce5ec; border-radius: 6px; color: #7890a0; background: #fff; }
.market-search:focus-within { border-color: #79a9ed; box-shadow: 0 0 0 3px rgba(36,104,242,.1); }
.market-search input { width: 100%; min-width: 0; border: 0; outline: 0; color: #21384b; background: transparent; font: inherit; font-size: 12px; }
.market-search input::placeholder { color: #93a1ac; }
.market-sort { position: relative; display: flex; align-items: center; min-height: 38px; padding: 0 10px; border: 1px solid #dce5ec; border-radius: 6px; color: #506579; background: #fff; }
.market-sort select { max-width: 108px; padding-right: 15px; appearance: none; border: 0; outline: 0; color: inherit; background: transparent; font: inherit; font-size: 12px; cursor: pointer; }
.market-sort svg { position: absolute; right: 8px; pointer-events: none; }
.market-provider-row { display: flex; align-items: flex-start; gap: 18px; padding: 13px 17px 15px; }
.provider-label { flex: 0 0 auto; padding-top: 10px; color: #718496; font-size: 11px; font-weight: 820; }
.provider-options { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
.provider-options button { min-height: 31px; padding: 0 9px; font-size: 11px; }
.provider-options button span { font-size: 9px; }
.market-results-head { display: flex; align-items: center; justify-content: space-between; min-height: 58px; }
.market-results-head p { color: #6e8191; font-size: 12px; }
.market-results-head strong { color: #1b3448; font-family: "IBM Plex Mono", "Cascadia Code", monospace; font-size: 14px; }
.market-clear { display: inline-flex; align-items: center; gap: 6px; padding: 6px 0 6px 10px; border: 0; color: #55718a; background: transparent; font: inherit; font-size: 11px; font-weight: 750; cursor: pointer; }
.market-clear:hover { color: #2468f2; }
.market-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.model-card { --model-accent: #2468f2; position: relative; display: flex; min-height: 220px; flex-direction: column; padding: 17px 17px 14px; overflow: hidden; border: 1px solid #dce5ec; border-radius: 9px; background: #fff; transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease; }
.model-card::before { position: absolute; inset: 0 auto 0 0; width: 3px; background: var(--model-accent); content: ''; transform: scaleY(.16); transform-origin: center; opacity: .6; transition: transform .2s ease, opacity .2s ease; }
.model-card:hover { border-color: color-mix(in srgb, var(--model-accent) 35%, #dce5ec); box-shadow: 0 15px 35px rgba(24,56,87,.09); transform: translateY(-2px); }
.model-card:hover::before { transform: scaleY(1); opacity: 1; }
.model-card-top { display: flex; align-items: center; min-width: 0; gap: 12px; }
.model-logo { display: grid; width: 42px; height: 42px; flex: 0 0 auto; place-items: center; border: 1px solid color-mix(in srgb, var(--model-accent) 21%, #dce5ec); border-radius: 8px; color: var(--model-accent); background: color-mix(in srgb, var(--model-accent) 9%, white); font-family: "IBM Plex Mono", "Cascadia Code", monospace; font-size: 12px; font-weight: 850; }
.model-card-title { min-width: 0; }
.model-provider { display: block; overflow: hidden; color: #8191a0; font-size: 10px; font-weight: 750; text-overflow: ellipsis; white-space: nowrap; }
.model-card-title h2 { margin-top: 3px; overflow: hidden; color: #1b3448; font-size: 17px; font-weight: 880; letter-spacing: -.02em; text-overflow: ellipsis; white-space: nowrap; }
.model-kind { flex: 0 0 auto; margin-left: auto; padding: 5px 7px; border: 1px solid #e1e9ef; border-radius: 5px; color: #677d8e; background: #fbfdff; font-size: 9px; font-weight: 800; }
.model-id-block { margin-top: 15px; padding: 11px 0 12px; border-top: 1px solid #e8eef2; border-bottom: 1px solid #e8eef2; }
.model-field-label { display: block; margin-bottom: 7px; color: #8191a0; font-size: 10px; font-weight: 800; }
.model-id-list { display: flex; flex-wrap: wrap; gap: 5px; }
.model-id-list code { max-width: 100%; padding: 4px 6px; overflow-wrap: anywhere; border-radius: 4px; color: var(--model-accent); background: color-mix(in srgb, var(--model-accent) 8%, white); font-family: "IBM Plex Mono", "Cascadia Code", monospace; font-size: 10px; line-height: 1.4; }
.model-price-block { padding-top: 12px; }
.model-price-block .model-field-label { margin-bottom: 5px; }
.model-price-list { display: grid; gap: 5px; }
.model-price-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; min-width: 0; }
.price-label { overflow: hidden; color: #64798a; font-size: 10px; font-weight: 750; text-overflow: ellipsis; white-space: nowrap; }
.price-values { display: inline-flex; flex: 0 0 auto; align-items: baseline; gap: 5px; color: #e34f5f; font-size: 12px; font-weight: 850; white-space: nowrap; }
.price-values del { color: #8494a1; font-size: 10px; font-weight: 600; }
.price-values small { color: #7d8d99; font-size: 9px; font-weight: 650; }
.price-more, .price-unavailable { color: #788b9a; font-size: 10px; }
.price-comparison { width: 100%; border-collapse: collapse; text-align: left; font-size: 11px; line-height: 1.45; font-variant-numeric: tabular-nums; }
.price-comparison thead { color: #526a7c; background: #f3f7fb; }
.price-comparison th, .price-comparison td { padding: 6px 5px; vertical-align: top; }
.price-comparison tbody tr + tr { border-top: 1px solid #e8eef2; }
.price-comparison tbody th { color: #526a7c; }
.compare-amount, .compare-ratio { display: block; color: #21384b; white-space: nowrap; }
.compare-ours { color: #a72943; }
.compare-ratio.savings { color: #07665a; font-weight: 800; }
.compare-detail, .compare-basis { display: block; color: #596e81; font-size: 10px; }
.compare-alternate { margin-top: 4px; }
.market-page .compare-basis { margin-top: 5px; }
.compare-sources { display: flex; flex-wrap: wrap; gap: 2px 9px; margin-top: 4px; }
.quote-note a { color: #2163ad; text-decoration: underline; text-underline-offset: 2px; }
.quote-note { margin-top: 7px !important; color: #788b9a; font-size: 10px; line-height: 1.5; }
.quote-model { margin-bottom: 7px !important; color: #788b9a; font-size: 10px; line-height: 1.5; overflow-wrap: anywhere; }
.market-empty { display: grid; justify-items: center; gap: 12px; padding: 65px 20px; border: 1px dashed #cbd9e3; border-radius: 9px; color: #8294a2; text-align: center; }
.market-empty p { color: #5e7485; font-size: 14px; font-weight: 750; }
.market-empty button { min-height: 34px; padding: 0 12px; border: 1px solid #d3e1ec; border-radius: 5px; color: #2468f2; background: #fff; font: inherit; font-size: 11px; font-weight: 800; cursor: pointer; }
.market-page :where(button, a, select, input):focus-visible { outline: 3px solid rgba(36,104,242,.3); outline-offset: 2px; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }

@media (max-width: 960px) {
  .market-topline { align-items: stretch; flex-direction: column; }
  .market-actions { justify-content: flex-end; }
  .market-search { width: min(100%, 430px); }
  .market-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 680px) {
  .market-shell { width: min(100% - 32px, 1180px); }
  .market-catalog { padding-top: 19px; padding-bottom: 60px; }
  .market-topline { padding: 12px; }
  .market-categories { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 3px; }
  .market-categories button { flex: 0 0 auto; }
  .market-actions { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
  .market-search { width: 100%; }
  .market-provider-row { gap: 10px; padding: 11px 12px 13px; }
  .provider-options { gap: 2px; }
  .provider-options button { padding: 0 7px; }
  .market-grid { grid-template-columns: 1fr; gap: 10px; }
  .model-card { min-height: 220px; }
}
@media (max-width: 420px) {
  .market-provider-row { align-items: flex-start; flex-direction: column; gap: 4px; }
  .provider-label { padding-top: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .model-card, .model-card::before { transition: none; }
}
</style>
