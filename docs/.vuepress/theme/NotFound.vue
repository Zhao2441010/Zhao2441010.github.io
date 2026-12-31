<script setup lang="ts">
import VersionLink from './components/VersionLink.vue'
import { ref } from 'vue'
import { useRouter } from 'vuepress/client'
import SiteHeader from './components/SiteHeader.vue'
import { useVersion } from './useVersion'

const header = ref<InstanceType<typeof SiteHeader>>()
const router = useRouter()
const { versionPath, needsReload } = useVersion()
function goBack() {
  if (window.history.state?.back) router.back()
  else if (needsReload.value) window.location.replace(versionPath('/'))
  else router.replace(versionPath('/'))
}
</script>

<template>
  <div class="site-shell">
    <SiteHeader ref="header" />
    <main>
      <h1>404 · 页面不存在</h1>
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
