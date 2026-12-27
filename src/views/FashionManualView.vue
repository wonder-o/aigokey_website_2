<template>
  <SkillManualPage :manual="manual" />
</template>

<script setup lang="ts">
import SkillManualPage from '@/components/SkillManualPage.vue'
import manual from '@/data/skill-manuals/fashion.json'
</script>
