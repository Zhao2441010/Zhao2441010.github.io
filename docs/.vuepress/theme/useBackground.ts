import { computed, onMounted, ref, watch, type Ref } from 'vue'
import { useRoute } from 'vuepress/client'
import { backgroundUrl } from '@temp/resources.js'
import { useVersion } from './useVersion'

const store = 'zhao05-lite-background'
let unavailable = false
let pending: Promise<void> | undefined

async function download(cache: Cache) {
  // 其他标签页可能已写入。同一时刻只让一个标签页发起请求。
  if (await cache.match(backgroundUrl)) return
  const response = await fetch(backgroundUrl, { priority: 'low' })
  if (!response.ok) return
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
  }
  finally { URL.revokeObjectURL(url) }
  try {
    await cache.put(backgroundUrl, new Response(blob))
    for (const request of await cache.keys()) {
      if (new URL(request.url).pathname !== backgroundUrl) await cache.delete(request)
    }
  }
  catch { unavailable = true }
}

function warm(cache: Cache) {
  if (pending || unavailable) return
  const task = navigator.locks
    ? navigator.locks.request(store, { ifAvailable: true }, async lock => { if (lock) await download(cache) })
    : download(cache)
  pending = task.catch(() => {}).finally(() => { pending = undefined })
}

export function useBackground(original?: Ref<string>) {
  const route = useRoute()
  const { pro } = useVersion()
  const cached = ref('')
  onMounted(() => {
    watch([() => route.path, pro], async ([, isPro], _, cleanup) => {
      cached.value = ''
      if (isPro || !backgroundUrl || unavailable) return
      let active = true
      let url = ''
      let cancel = () => {}
      cleanup(() => {
        active = false
        cancel()
        if (url) URL.revokeObjectURL(url)
      })
      try {
        const cache = await caches.open(store)
        const hit = await cache.match(backgroundUrl)
        if (!active) return
        // 只显示进入路径时的缓存快照，后台写入不会改变正在阅读的页面。
        if (hit) {
          const blob = await hit.blob()
          if (active) cached.value = url = URL.createObjectURL(blob)
          return
        }
        if (pending) {
          const inFlight = pending
          void inFlight.then(async () => {
            if (!active || unavailable) return
            if (!await cache.match(backgroundUrl)) scheduleWarm(cache)
          }).catch(() => { unavailable = true })
          return
        }
        scheduleWarm(cache)
      }
      catch { unavailable = true }

      function scheduleWarm(cache: Cache) {
        const frame = requestAnimationFrame(() => {
          if (typeof requestIdleCallback === 'function') {
            const idle = requestIdleCallback(() => warm(cache))
            cancel = () => cancelIdleCallback(idle)
          }
          else {
            const timer = window.setTimeout(() => warm(cache), 100)
            cancel = () => clearTimeout(timer)
          }
        })
        cancel = () => cancelAnimationFrame(frame)
      }
    }, { immediate: true, flush: 'post' })
  })
  return computed(() => pro.value ? original?.value ?? '' : cached.value)
}
