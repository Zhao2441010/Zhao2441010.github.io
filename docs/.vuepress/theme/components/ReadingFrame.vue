<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { usePageFrontmatter } from 'vuepress/client'
import SiteHeader from './SiteHeader.vue'
import ArticleDates from './ArticleDates.vue'
import { read, save, useReading } from '../useReading'
import { useBackground } from '../useBackground'
import '../styles/knowledge.css'

const props = defineProps<{ backgroundKey?: string, directoryLabel: string, blog?: boolean }>()
const { image, fade, pro } = useBackground(computed(() => props.blog ? '/blog/' : props.backgroundKey ?? 'default'))
const emit = defineEmits<{ showMobile: [], showDesktop: [] }>()
const meta = usePageFrontmatter<{ title: string, articleId?: string, created: string, updated: string }>()
const id = computed(() => meta.value.articleId)
const header = ref<InstanceType<typeof SiteHeader>>()
const left = ref(true)
const right = ref(true)
const copied = ref('')
const { pane, body, outline, headings, topLevel, current, percent, track, scrollToAnchor } = useReading(id)

function toggle(side: 'left' | 'right' | 'both') {
  const wasOpen = left.value
  if (side === 'both') left.value = right.value = !(left.value || right.value)
  else if (side === 'left') left.value = !left.value
  else right.value = !right.value
  save('left', String(left.value))
  save('right', String(right.value))
  if (!wasOpen && left.value) emit('showDesktop')
  nextTick(track)
}
function openDirectory() {
  if (window.matchMedia('(max-width: 900px)').matches) header.value?.openDirectory()
  else if (!left.value) toggle('left')
}
defineExpose({ openDirectory })

onMounted(() => {
  left.value = read('left') !== 'false'
  right.value = read('right') !== 'false'
})
watch(id, () => { copied.value = '' })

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
  <div class="site-shell knowledge" :class="{ overview: !blog && !id, blog, illustrated: image }">
    <div v-if="image || pro" class="panorama" :class="{ fade, empty: !image }" aria-hidden="true" :style="image ? { backgroundImage: 'url(' + image + ')' } : undefined" />
    <SiteHeader ref="header" :blog="blog" @show-directory="emit('showMobile')">
      <template #directory><slot name="mobile" /></template>
    </SiteHeader>
    <div class="knowledge-frame">
      <aside v-show="left" :aria-label="directoryLabel" class="directory">
        <slot name="directory" />
      </aside>
      <button class="side-switch left-switch" :aria-expanded="left" :aria-label="left ? '收起目录' : '展开目录'"
              :title="left ? '收起目录' : '展开目录'" @click="toggle('left')">{{ left ? '‹' : '›' }}</button>
      <slot v-if="!id" :illustrated="!!image" />
      <template v-else>
        <main ref="pane" class="reading" @scroll.passive="track">
          <article :key="id">
            <nav class="crumbs" aria-label="面包屑">
              <slot name="breadcrumbs" />
              <span aria-hidden="true">›</span>{{ meta.title }}
            </nav>
            <h1 class="article-title">{{ meta.title }}</h1>
            <ArticleDates :created="meta.created" :updated="meta.updated" />
            <div ref="body" class="vp-doc article-body"><Content /></div>
            <button class="copy-article" aria-live="polite" @click="copyLink">{{ copied || '复制文章链接' }}</button>
            <slot name="adjacent" />
          </article>
        </main>
        <aside v-show="right" class="outline" aria-label="文章大纲">
          <div class="outline-title">文章大纲 <span>{{ percent }}%</span></div>
          <progress :value="percent" max="100" aria-label="阅读进度" />
          <div ref="outline" class="outline-links">
            <a v-for="h in headings" :key="h.id" :href="'#' + h.id" :aria-current="current === h.id ? 'location' : undefined"
               :style="{ paddingLeft: 12 + 12 * (h.level - topLevel) + 'px' }"
               @click="scrollToAnchor(h.id)">{{ h.text }}</a>
            <button v-if="!headings.length" @click="pane?.scrollTo(0, 0)">{{ meta.title }}</button>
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
