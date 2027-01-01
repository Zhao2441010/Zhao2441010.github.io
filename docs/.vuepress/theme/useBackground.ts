import { computed, nextTick, onMounted, ref, toValue, useSSRContext, watch, type MaybeRef } from 'vue'
import { clearInitialBackground, currentBackground, enableWarming, initialBackground } from './proBackground'
import { useRoute } from 'vuepress/client'
import { backgroundUrl } from '@temp/resources.js'
import { useVersion } from './useVersion'

const store = 'zhao05-lite-background'
let unavailable = false
// Lite 全站只用一个对象地址，跨布局复用，离开文档时由浏览器释放。
let liteImage = ''
let pending: Promise<void> | undefined

async function readCached(cache: Cache) {
  const hit = await cache.match(backgroundUrl)
  if (!hit) return false
  const blob = await hit.blob()
  liteImage ||= URL.createObjectURL(blob)
  return true
}

async function download(cache: Cache) {
  // 其他标签页可能已写入。同一时刻只让一个标签页发起请求。
  if (await readCached(cache)) return
  const response = await fetch(backgroundUrl, { priority: 'low' })
  if (!response.ok) return
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
  }
  catch {
    URL.revokeObjectURL(url)
    return
  }
  try {
    await cache.put(backgroundUrl, new Response(blob))
  }
  catch {
    URL.revokeObjectURL(url)
    unavailable = true
    return
  }
  liteImage = url
  for (const request of await cache.keys()) {
    if (new URL(request.url).pathname !== backgroundUrl) await cache.delete(request)
  }
}

function warm(cache: Cache) {
  if (pending || unavailable || liteImage) return pending
  const task = navigator.locks
    ? navigator.locks.request(store, () => download(cache))
    : download(cache)
  pending = task.catch(() => {}).finally(() => { pending = undefined })
  return pending
}

export function useBackground(key: MaybeRef<string> = 'default') {
  const route = useRoute()
  const { pro } = useVersion()
  const image = ref('')
  const fade = ref(false)
  const target = computed(() => pro.value ? toValue(key) : '')
  if (__VUEPRESS_SSR__ && target.value)
    useSSRContext()!.head.push(initialBackground(target.value))

  onMounted(() => {
    // 只跟踪实际背景键，同领域连续阅读和页面内操作均不重播。
    watch(target, async (page, _, cleanup) => {
      image.value = ''
      fade.value = false
      if (!page) return
      let active = true
      const stop = enableWarming()
      cleanup(() => {
        active = false
        clearInitialBackground()
        stop()
      })
      try {
        const picture = await currentBackground(page)
        if (!active) return
        fade.value = picture.fade
        image.value = picture.image
        await nextTick()
      }
      catch { /* 底色与导航保持可用。 */ }
      finally { if (active) clearInitialBackground() }
    }, { immediate: true, flush: 'post' })

    // Lite 空闲时只取一张图。切页后的新监听器可以接手尚未完成的请求。
    watch([() => route.path, pro], async ([, isPro], _, cleanup) => {
      if (isPro || !backgroundUrl || unavailable) return
      if (liteImage) {
        if (image.value !== liteImage) {
          fade.value = false
          image.value = liteImage
        }
        return
      }
      let active = true
      let cancel = () => {}
      cleanup(() => {
        active = false
        cancel()
      })
      function show(animate: boolean) {
        if (!active || !liteImage) return
        fade.value = animate
        image.value = liteImage
      }
      try {
        const cache = await caches.open(store)
        if (!active) return
        if (pending) {
          await pending
          return show(true)
        }
        if (await readCached(cache)) return show(false)
        if (!active) return
        const start = async () => {
          await warm(cache)
          show(true)
        }
        const frame = requestAnimationFrame(() => {
          if (typeof requestIdleCallback === 'function') {
            const idle = requestIdleCallback(start)
            cancel = () => cancelIdleCallback(idle)
          }
          else {
            const timer = window.setTimeout(start, 100)
            cancel = () => clearTimeout(timer)
          }
        })
        cancel = () => cancelAnimationFrame(frame)
      }
      catch { unavailable = true }
    }, { immediate: true, flush: 'post' })
  })
  return { image, fade, pro }
}
