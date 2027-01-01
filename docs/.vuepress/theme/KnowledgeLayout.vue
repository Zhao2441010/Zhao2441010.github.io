<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { usePageFrontmatter, withBase } from 'vuepress/client'
import ReadingFrame from './components/ReadingFrame.vue'
import VersionLink from './components/VersionLink.vue'
import KnowledgeDirectory from './components/KnowledgeDirectory.vue'
import { knowledge, parentKeys } from './knowledge'
import { useVersion } from './useVersion'
import { read, save } from './useReading'

const { pro } = useVersion()
const meta = usePageFrontmatter<{ domain: string, articleId?: string }>()
const domain = computed(() => knowledge[meta.value.domain])
const id = computed(() => meta.value.articleId)
const index = computed(() => domain.value.articles.findIndex(item => item.id === id.value))
const article = computed(() => domain.value.articles[index.value])
const previous = computed(() => domain.value.articles[index.value - 1])
const next = computed(() => domain.value.articles[index.value + 1])
const image = computed(() => domain.value.panorama ? withBase(domain.value.panorama) : '')
const frame = ref<InstanceType<typeof ReadingFrame>>()
const directory = ref<InstanceType<typeof KnowledgeDirectory>>()
const mobileTree = ref<InstanceType<typeof KnowledgeDirectory>>()
const expanded = ref(new Set<string>())
const parents = computed(() => parentKeys(article.value?.parents ?? []))

function persist() {
  save('branches:' + domain.value.slug, JSON.stringify([...expanded.value]), 'sessionStorage')
}
function toggleFolder(key: string) {
  if (!expanded.value.delete(key)) expanded.value.add(key)
  persist()
}
function restoreTree() {
  let keys: string[] = []
  try {
    const stored = JSON.parse(read('branches:' + domain.value.slug, 'sessionStorage') || '[]')
    if (Array.isArray(stored)) keys = stored
  }
  catch { /* 忽略损坏的会话数据 */ }
  expanded.value = new Set([...keys, ...parents.value])
  persist()
  directory.value?.locate()
}
function reveal(index: number) {
  for (const key of parents.value.slice(0, index + 1)) expanded.value.add(key)
  persist()
  const key = parents.value[index]
  frame.value?.openDirectory()
  if (window.matchMedia('(max-width: 900px)').matches) mobileTree.value?.locate(key)
  else directory.value?.locate(key)
}
onMounted(restoreTree)
watch([id, domain], restoreTree)
</script>

<template>
  <ReadingFrame ref="frame" :image="image" directory-label="领域目录"
                @show-desktop="directory?.locate()" @show-mobile="mobileTree?.locate()">
    <template #mobile>
      <KnowledgeDirectory ref="mobileTree" :domain="domain" :active="id" :expanded="expanded" @toggle="toggleFolder" />
    </template>
    <template #directory>
      <KnowledgeDirectory ref="directory" :domain="domain" :active="id" :expanded="expanded" @toggle="toggleFolder" />
    </template>
    <template #default="{ illustrated }">
      <main class="landscape" :aria-label="domain.name + '概览'">
        <div v-if="!pro && !illustrated" class="overview-entry">
          <h1>{{ domain.name }}</h1>
          <button @click="frame?.openDirectory()">打开目录</button>
        </div>
      </main>
    </template>
    <template #breadcrumbs>
      <VersionLink :to="domain.path">{{ domain.name }}</VersionLink>
      <template v-for="(title, i) in article.parents" :key="parents[i]">
        <span aria-hidden="true">›</span>
        <button @click="reveal(i)">{{ title }}</button>
      </template>
    </template>
    <template #adjacent>
      <nav class="adjacent" aria-label="连续阅读">
        <VersionLink v-if="previous" :to="previous.path"><small>上一篇</small>{{ previous.title }}</VersionLink>
        <VersionLink v-if="next" class="next" :to="next.path"><small>下一篇</small>{{ next.title }}</VersionLink>
      </nav>
    </template>
  </ReadingFrame>
</template>
