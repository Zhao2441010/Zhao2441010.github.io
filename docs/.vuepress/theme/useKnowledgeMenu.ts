import { onMounted, onUnmounted, ref } from 'vue'

const storageKey = 'zhao05:knowledge-menu'
const expanded = ref(false)
let storageAvailable = true

function restore() {
  if (!storageAvailable) return
  try {
    expanded.value = sessionStorage.getItem(storageKey) === 'open'
  }
  catch {
    storageAvailable = false
  }
}

function setExpanded(open: boolean) {
  expanded.value = open
  if (!storageAvailable) return
  try {
    if (open) sessionStorage.setItem(storageKey, 'open')
    else sessionStorage.removeItem(storageKey)
  }
  catch {
    // 写入失败后沿用内存状态，避免换页时读回旧值。
    storageAvailable = false
  }
}

export function useKnowledgeMenu() {
  onMounted(() => {
    restore()
    // 浏览器从前进后退缓存恢复页面时，重新读取本标签页的最新选择。
    window.addEventListener('pageshow', restore)
  })
  onUnmounted(() => window.removeEventListener('pageshow', restore))
  return { expanded, setExpanded }
}
