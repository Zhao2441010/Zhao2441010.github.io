<script setup lang="ts">
import { useBackground } from './useBackground'
import VersionLink from './components/VersionLink.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { articles } from '@temp/history.js'
import { historicalRoute } from './history'
import { useRoute, useRouter } from 'vuepress/client'
import SiteHeader from './components/SiteHeader.vue'
import { useVersion } from './useVersion'

const header = ref<InstanceType<typeof SiteHeader>>()
const router = useRouter()
const route = useRoute()
const ready = ref(false)
onMounted(() => { ready.value = true })
const invalidPage = computed(() => ready.value && /^\/(?:Pro\/)?blog\/page(?:\/|$)/.test(route.path))
const { versionPath, needsReload } = useVersion()
const target = computed(() => ready.value ? historicalRoute(route.path, articles) : undefined)
watch([ready, () => route.fullPath], () => {
  if (!target.value) return
  const url = versionPath(target.value) + route.fullPath.slice(route.path.length)
  if (needsReload.value) window.location.replace(url)
  else router.replace(url)
}, { flush: 'post' })
function goBack() {
  if (window.history.state?.back) router.back()
  else if (needsReload.value) window.location.replace(versionPath('/'))
  else router.replace(versionPath('/'))
}
const { image, fade, pro } = useBackground('/404.html')
</script>

<template>
  <div class="site-shell" :class="{ illustrated: image }">
    <div v-if="image || pro" class="panorama" :class="{ fade, empty: !image }" aria-hidden="true" :style="image ? { backgroundImage: 'url(' + image + ')' } : undefined" />
    <SiteHeader ref="header" />
    <main>
      <h1>404 · {{ invalidPage ? '当前分页不存在' : target === null ? '该文章已移除' : '页面不存在' }}</h1>
      <VersionLink v-if="invalidPage" to="/blog/">返回博客列表</VersionLink>
      <button @click="goBack">返回上一页</button>
      <VersionLink to="/">返回首页</VersionLink>
      <button @click="header?.openSearch()">搜索</button>
    </main>
  </div>
</template>

<style scoped>
main { margin: auto; text-align: center; }
h1 { margin-bottom: 24px; }
a { margin: 0 16px; }
</style>
