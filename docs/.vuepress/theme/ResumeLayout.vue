<script setup lang="ts">
import { usePageData } from 'vuepress/client'
import SiteHeader from './components/SiteHeader.vue'

const page = usePageData()
</script>

<template>
  <div class="site-shell">
    <SiteHeader />
    <main class="resume">
      <h1 class="article-title">{{ page.title }}</h1>
      <div class="vp-doc article-body">
        <Content />
      </div>
    </main>
  </div>
</template>

<style scoped>
.resume {
  box-sizing: border-box;
  width: min(100%, 800px);
  margin-inline: auto;
  padding: clamp(24px, 5vw, 56px) clamp(16px, 4vw, 32px);
  overflow-wrap: anywhere;
}

.resume :deep([id]) {
  scroll-margin-top: calc(var(--header-height) + 16px);
}
</style>
