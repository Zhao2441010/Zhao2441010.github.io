<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { usePageFrontmatter, withBase } from 'vuepress/client'
import SiteHeader from './components/SiteHeader.vue'
import VersionLink from './components/VersionLink.vue'
import KnowledgeDirectory from './components/KnowledgeDirectory.vue'
import { knowledge, parentKeys } from './knowledge'
import { read, save, useReading } from './useReading'
import './styles/knowledge.css'

const meta = usePageFrontmatter<{ domain: string, articleId?: string, created: string, updated: string }>()
const domain = computed(() => knowledge[meta.value.domain])
const id = computed(() => meta.value.articleId)
const index = computed(() => domain.value.articles.findIndex(item => item.id === id.value))
const article = computed(() => domain.value.articles[index.value])
const previous = computed(() => domain.value.articles[index.value - 1])
const next = computed(() => domain.value.articles[index.value + 1])
const image = computed(() => domain.value.panorama ? withBase(domain.value.panorama) : '')
const header = ref<InstanceType<typeof SiteHeader>>()
const directory = ref<InstanceType<typeof KnowledgeDirectory>>()
const mobileTree = ref<InstanceType<typeof KnowledgeDirectory>>()
const expanded = ref(new Set<string>())
const parents = computed(() => parentKeys(article.value?.parents ?? []))
const left = ref(true)
const right = ref(true)
const copied = ref('')
const { pane, body, outline, headings, topLevel, current, percent, track, scrollToAnchor } = useReading(id)
const time = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' })

function toggle(side: 'left' | 'right' | 'both') {
  const wasOpen = left.value
  if (side === 'both') left.value = right.value = !(left.value || right.value)
  else if (side === 'left') left.value = !left.value
  else right.value = !right.value
  save('left', String(left.value))
  save('right', String(right.value))
  if (!wasOpen && left.value) directory.value?.locate()
  nextTick(track)
}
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
  if (window.matchMedia('(max-width: 900px)').matches) {
    header.value?.openDirectory()
    mobileTree.value?.locate(key)
  }
  else {
    if (!left.value) toggle('left')
    directory.value?.locate(key)
  }
}
onMounted(() => {
  left.value = read('left') !== 'false'
  right.value = read('right') !== 'false'
  restoreTree()
})
watch([id, domain], () => {
  copied.value = ''
  restoreTree()
})

async function copyLink() {
  const url = location.origin + location.pathname
  try {
    await navigator.clipboard.writeText(url)
    copied.value = '已复制'
    setTimeout(() => { copied.value = '' }, 1800)
  }
  catch { window.prompt('复制文章链接', url) }
}
</script>

<template>
  <div class="site-shell knowledge" :class="{ overview: !article, illustrated: image }">
    <div v-if="image" class="panorama" aria-hidden="true" :style="{ backgroundImage: 'url(' + image + ')' }" />
    <SiteHeader ref="header" @show-directory="mobileTree?.locate()">
      <template #directory>
        <KnowledgeDirectory ref="mobileTree" :domain="domain" :active="id" :expanded="expanded" @toggle="toggleFolder" />
      </template>
    </SiteHeader>
    <div class="knowledge-frame">
      <aside v-show="left" aria-label="领域目录" class="directory">
        <KnowledgeDirectory ref="directory" :domain="domain" :active="id" :expanded="expanded" @toggle="toggleFolder" />
      </aside>
      <button class="side-switch left-switch" :aria-expanded="left" :aria-label="left ? '收起目录' : '展开目录'"
              :title="left ? '收起目录' : '展开目录'" @click="toggle('left')">{{ left ? '‹' : '›' }}</button>
      <main v-if="!article" class="landscape" :aria-label="domain.name + '概览'" />
      <template v-else>
        <main ref="pane" class="reading" @scroll.passive="track">
          <article :key="id">
            <nav class="crumbs" aria-label="面包屑">
              <VersionLink :to="domain.path">{{ domain.name }}</VersionLink>
              <template v-for="(title, i) in article.parents" :key="parents[i]">
                <span aria-hidden="true">›</span>
                <button @click="reveal(i)">{{ title }}</button>
              </template>
              <span aria-hidden="true">›</span>{{ article.title }}
            </nav>
            <h1 class="article-title">{{ article.title }}</h1>
            <div class="metadata">
              <time :datetime="meta.created">创建于 {{ time.format(new Date(meta.created)) }}</time>
              <time :datetime="meta.updated">更新于 {{ time.format(new Date(meta.updated)) }}</time>
            </div>
            <div ref="body" class="vp-doc article-body"><Content /></div>
            <button class="copy-article" aria-live="polite" @click="copyLink">{{ copied || '复制文章链接' }}</button>
            <nav class="adjacent" aria-label="连续阅读">
              <VersionLink v-if="previous" :to="previous.path"><small>上一篇</small>{{ previous.title }}</VersionLink>
              <VersionLink v-if="next" class="next" :to="next.path"><small>下一篇</small>{{ next.title }}</VersionLink>
            </nav>
          </article>
        </main>
        <aside v-show="right" class="outline" aria-label="文章大纲">
          <div class="outline-title">文章大纲 <span>{{ percent }}%</span></div>
          <progress :value="percent" max="100" aria-label="阅读进度" />
          <div ref="outline" class="outline-links">
            <a v-for="h in headings" :key="h.id" :href="'#' + h.id" :aria-current="current === h.id ? 'location' : undefined"
               :style="{ paddingLeft: 12 + 12 * (h.level - topLevel) + 'px' }"
               @click="scrollToAnchor(h.id)">{{ h.text }}</a>
            <button v-if="!headings.length" @click="pane?.scrollTo(0, 0)">{{ article.title }}</button>
          </div>
        </aside>
        <button class="side-switch right-switch" :aria-label="right ? '收起大纲' : '展开大纲'" :aria-expanded="right"
                :title="right ? '收起大纲' : '展开大纲'" @click="toggle('right')">{{ right ? '›' : '‹' }}</button>
        <div class="reading-tools">
          <button class="both" @click="toggle('both')">{{ left || right ? '收起两侧' : '展开两侧' }}</button>
          <button aria-label="返回顶部" title="返回顶部" @click="pane?.scrollTo(0, 0)">↑</button>
        </div>
      </template>
    </div>
  </div>
</template>
