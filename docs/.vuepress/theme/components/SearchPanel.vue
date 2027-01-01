<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { match, type Entry } from '../search'
import { holdWarming } from '../proBackground'
import { searchUrl } from '@temp/resources.js'
import VersionLink from './VersionLink.vue'

const dialog = ref<HTMLDialogElement>()
const entries = shallowRef<Entry[]>()
const query = ref('')
const expanded = ref<string[]>([])
const failed = ref(false)
const results = computed(() => match(entries.value ?? [], query.value))
watch(query, () => { expanded.value = [] })

async function open() {
  query.value = ''
  dialog.value?.showModal()
  if (entries.value) return
  failed.value = false
  const resume = holdWarming()
  try {
    const response = await fetch(searchUrl)
    if (!response.ok) throw new Error('搜索索引不可用')
    entries.value = await response.json()
  }
  catch { failed.value = true }
  finally { resume() }
}
function close() { dialog.value?.close() }
function split(text: string) {
  const escaped = query.value.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.split(new RegExp('(' + escaped + ')', 'ig'))
}
defineExpose({ open, close, isOpen: () => dialog.value?.open })
</script>

<template>
  <dialog ref="dialog" class="search" aria-label="全站搜索" @click.self="close">
    <div>
      <button class="close" aria-label="关闭搜索" @click="close">×</button>
      <input v-model="query" autofocus type="search" aria-label="搜索文章" placeholder="搜索文章">
      <p v-if="failed">搜索暂不可用，请稍后重试</p>
      <p v-else-if="!entries">正在加载…</p>
      <p v-else-if="!entries.length">暂无文章</p>
      <p v-else-if="query.trim() && !results.length">没有匹配的文章</p>
      <section v-for="item in results" :key="item.id">
        <VersionLink :to="item.path" @click="close">
          <strong><span v-for="(part, i) in split(item.title)" :key="i" :class="{ hit: i % 2 }">{{ part }}</span></strong>
        </VersionLink>
        <VersionLink v-for="(line, lineIndex) in item.lines.slice(0, expanded.includes(item.id) ? undefined : 2)"
                     :key="lineIndex" :to="item.path + '?block=' + line.block + '&q=' + encodeURIComponent(query.trim())"
                     :class="{ 'single-line': !expanded.includes(item.id) }"
                     @click="close">
          <span v-for="(part, i) in split(line.text)" :key="i" :class="{ hit: i % 2 }">{{ part }}</span>
        </VersionLink>
        <button v-if="item.lines.length > 2 && !expanded.includes(item.id)" @click="expanded.push(item.id)">
          展开其余 {{ item.lines.length - 2 }} 条
        </button>
      </section>
      <small>按 Esc 或点击面板外部关闭</small>
    </div>
  </dialog>
</template>

<style scoped>
.search { max-height: 80dvh; overscroll-behavior: contain; }
section { border-bottom: 1px solid var(--vp-c-divider); padding: 12px 0; }
.search section a { line-height: 1.7; padding: 6px 0; overflow-wrap: anywhere; }
.search section a.single-line {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.search section button { color: var(--vp-c-brand-1); }
.search section .hit { color: #b32129; font-weight: 600; }
[data-theme="dark"] .search section .hit { color: #ff9494; }
small { display: block; margin-top: 12px; }
</style>
