import { onMounted, onUnmounted, ref } from 'vue'

const storageKey = 'zhao05:knowledge-menu'
const drawerTabKey = 'zhao05:drawer-tab'
const expanded = ref(false)
const preferredDirectory = ref(true)
// 只在点选领域时传递一次目标路径，不写入栏目偏好或浏览器历史。
const requestedDirectory = ref('')
let storageAvailable = true

export function requestDirectory(path: string) {
  if (window.matchMedia('(max-width: 900px)').matches) requestedDirectory.value = path
}

function restore() {
  if (!storageAvailable) return
  try {
    expanded.value = sessionStorage.getItem(storageKey) === 'open'
    preferredDirectory.value = sessionStorage.getItem(drawerTabKey) !== 'site'
  }
  catch {
    storageAvailable = false
  }
}

function persist(key: string, value: string | null) {
  if (!storageAvailable) return
  try {
    if (value === null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, value)
  }
  catch {
    // 写入失败后沿用内存状态，避免换页时读回旧值。
    storageAvailable = false
  }
}

function setExpanded(open: boolean) {
  expanded.value = open
  persist(storageKey, open ? 'open' : null)
}

function setPreferredDirectory(directory: boolean) {
  preferredDirectory.value = directory
  persist(drawerTabKey, directory ? 'directory' : 'site')
}

export function useKnowledgeMenu() {
  onMounted(() => {
    restore()
    // 浏览器从前进后退缓存恢复页面时，重新读取本标签页的最新选择。
    window.addEventListener('pageshow', restore)
  })
  onUnmounted(() => window.removeEventListener('pageshow', restore))
  return { expanded, setExpanded, preferredDirectory, setPreferredDirectory, requestedDirectory }
}
