<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ src: string, width: string, height: string, alt?: string }>()
const failed = ref(false)
</script>

<template>
  <span class="article-image" :style="{ width: width + 'px', aspectRatio: width + '/' + height }">
    <img v-if="!failed" :src="src" :width="width" :height="height" :alt="alt ?? ''"
         loading="lazy" decoding="async" @error="failed = true">
    <button v-else type="button" @click="failed = false">图片加载失败，点击重试</button>
  </span>
</template>

<style scoped>
.article-image { display: inline-block; max-width: 100%; position: relative; vertical-align: middle; }
.article-image > :is(img, button) { position: absolute; inset: 0; width: 100%; height: 100%; }
.article-image button { color: var(--ink); background: var(--vp-c-bg-soft); }
</style>
