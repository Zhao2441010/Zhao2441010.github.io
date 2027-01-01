import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { useRoute } from 'vuepress/client'
import { blocks } from './search'

type StorageType = 'localStorage' | 'sessionStorage'
export function read(key: string, storage: StorageType = 'localStorage') {
  try { return window[storage].getItem('zhao05:' + key) }
  catch { return null }
}
export function save(key: string, value: string, storage: StorageType = 'localStorage') {
  try { window[storage].setItem('zhao05:' + key, value) }
  catch { /* 浏览器禁用存储时保留本页交互。 */ }
}

function highlight(target: Element, query: string) {
  if (!('highlights' in CSS) || typeof Highlight === 'undefined') return
  const matches = new Highlight()
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
  const word = query.toLowerCase()
  while (walker.nextNode()) {
    const node = walker.currentNode
    const value = node.textContent!.toLowerCase()
    for (let i = value.indexOf(word); i >= 0; i = value.indexOf(word, i + word.length)) {
      const range = new Range()
      range.setStart(node, i)
      range.setEnd(node, i + word.length)
      matches.add(range)
    }
  }
  CSS.highlights.set('search-match', matches)
  window.setTimeout(() => {
    if (CSS.highlights.get('search-match') === matches) CSS.highlights.delete('search-match')
  }, 3500)
}

export function useReading(articleId: Ref<string | undefined>) {
  const route = useRoute()
  const pane = ref<HTMLElement>()
  const body = ref<HTMLElement>()
  const outline = ref<HTMLElement>()
  const headings = ref<{ id: string, text: string, level: number }[]>([])
  const current = ref('')
  const percent = ref(0)
  const topLevel = computed(() => Math.min(...headings.value.map(h => h.level)))
  let elements: HTMLElement[] = []
  let activeId = ''
  let revision = 0

  function track() {
    const el = pane.value
    if (!el || !activeId) return
    const max = el.scrollHeight - el.clientHeight
    const fraction = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 1
    percent.value = Math.round(fraction * 100)
    if (max > 0) save('progress:' + activeId, String(fraction))
    const threshold = el.getBoundingClientRect().top + 65
    const heading = fraction === 1 ? elements.at(-1)
      : elements.findLast(h => h.getBoundingClientRect().top <= threshold) ?? elements[0]
    current.value = heading?.id ?? ''
  }
  watch(current, async () => {
    await nextTick()
    outline.value?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  })

  function goTo(target: Element) {
    const el = pane.value!
    el.scrollTop += target.getBoundingClientRect().top - el.getBoundingClientRect().top - 28
    track()
  }

  async function restore() {
    const request = ++revision
    activeId = ''
    await nextTick()
    const el = pane.value
    const content = body.value
    if (!articleId.value || !content || !el) return
    // 等正文插图具有实际尺寸后再按比例或锚点定位。切换文章时丢弃旧请求。
    const images = Array.from(content.querySelectorAll('img'))
    if (images.length) await Promise.allSettled(images.map(image => image.decode()))
    if (request !== revision || content !== body.value) return
    activeId = articleId.value
    elements = Array.from(content.querySelectorAll<HTMLElement>('h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]'))
    headings.value = elements.map(h => ({
      id: h.id, level: Number(h.tagName[1]), text: h.innerText.replace(/^#\s*/, '').trim(),
    }))
    const { block, q } = route.query
    const anchor = route.hash && document.getElementById(route.hash.slice(1))
    const match = typeof q === 'string' && q && typeof block === 'string' && /^\d+$/.test(block)
      ? content.querySelectorAll(blocks)[Number(block)] : null
    if (anchor && content.contains(anchor)) goTo(anchor)
    else if (match) {
      goTo(match)
      highlight(match, String(q))
    }
    else {
      const fraction = Number(read('progress:' + activeId)) || 0
      el.scrollTop = fraction * (el.scrollHeight - el.clientHeight)
      track()
    }
  }
  function scrollToAnchor(id: string) {
    const target = document.getElementById(id)
    if (target && body.value?.contains(target)) goTo(target)
  }
  onMounted(() => {
    restore()
    window.addEventListener('resize', track)
    window.addEventListener('pagehide', track)
  })
  watch(() => [articleId.value, route.fullPath], restore)
  onBeforeUnmount(() => {
    window.removeEventListener('resize', track)
    window.removeEventListener('pagehide', track)
  })
  return { pane, body, outline, headings, topLevel, current, percent, track, scrollToAnchor }
}
