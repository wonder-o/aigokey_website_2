<script setup lang="ts">
import { Check } from "@lucide/vue";
import type { ClothingEffect } from "@/lib/studio-fashion";

defineProps<{ scene: ClothingEffect; selected: boolean; disabled: boolean; description?: boolean }>();
defineEmits<{ select: [scene: ClothingEffect] }>();
</script>

<template>
  <button type="button" class="look-option" :aria-pressed="selected" :disabled="disabled" @click="$emit('select', scene)">
    <img :src="scene.photo" alt="" :loading="description ? 'lazy' : 'eager'" decoding="async" />
    <span>{{ scene.title }}</span>
    <small v-if="description" class="look-option-caption">{{ scene.caption }}</small>
    <i v-if="selected"><Check :size="13" :stroke-width="3" /></i>
  </button>
</template>
