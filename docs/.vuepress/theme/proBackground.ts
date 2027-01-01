import { proBackgrounds } from '@temp/resources.js'

const store = 'zhao05-pro-background'
const backgrounds: Record<string, string> = proBackgrounds
type Picture = { image: string, fade: boolean }
type Early = { url: string, request: Promise<Picture | undefined> }

declare global {
  interface Window { __proBackground?: Early }
}

// 构建时同时内联到 Pro HTML。只使用参数和浏览器 API，避免等应用包加载完才显示首图。
async function loadPicture(url: string, name: string, priority: RequestPriority): Promise<Picture> {
  async function decode(response: Response) {
    if (!response.ok) throw new Error('背景请求失败')
    const blob = await response.blob()
    const image = URL.createObjectURL(blob)
    try {
      const probe = new Image()
      probe.src = image
      await probe.decode()
      return { image, blob }
    }
    catch (error) {
      URL.revokeObjectURL(image)
      throw error
    }
  }

  // 低优先级队列已经检查过缓存。
  if (priority !== 'low') {
    try {
      const hit = await caches.match(url, { cacheName: name })
      if (hit) return { image: (await decode(hit)).image, fade: false }
    }
    catch { /* 禁用存储或缓存损坏时直接下载。 */ }
  }
  const { image, blob } = await decode(await fetch(url, { priority }))
  try {
    void caches.open(name).then(bucket => bucket.put(url, new Response(blob))).catch(() => {})
  }
  catch { /* 无法持久化时仍可显示。 */ }
  return { image, fade: true }
}

export function initialBackground(key: string) {
  return ['script', { 'data-pro-background': backgrounds[key] ?? backgrounds.default }, `
    (function(url){
      const request = (${loadPicture.toString()})(url, '${store}', 'high').catch(() => undefined)
      window.__proBackground = {url, request}
      request.then(picture => {
        if (!picture || window.__proBackground?.request !== request) return
        const root = document.documentElement
        root.style.setProperty('--pro-start', 'url("' + picture.image + '")')
        root.dataset.proStart = picture.fade ? 'fade' : 'cached'
      })
    })(document.currentScript.dataset.proBackground)`]
}

// 每张图仅保留一个对象 URL，供本标签页再次切换使用。不持有十张解码后的位图。
const ready = new Map<string, string>()
const pending = new Map<string, Promise<Picture>>()
let storage: Promise<Cache | undefined> | undefined
function cache() {
  return storage ??= (async () => {
    try {
      const bucket = await caches.open(store)
      const valid = new Set(Object.values(backgrounds))
      for (const request of await bucket.keys()) {
        if (!valid.has(new URL(request.url).pathname)) await bucket.delete(request)
      }
      return bucket
    }
    catch { return undefined }
  })()
}

async function load(url: string, priority: RequestPriority): Promise<Picture> {
  const early = window.__proBackground
  // 挂载后只允许 Vue 修改背景，晚到的首图不得覆盖后续页面。
  if (early) delete window.__proBackground
  const picture = early?.url === url ? await early.request : await loadPicture(url, store, priority)
  if (!picture) throw new Error('首屏背景请求失败')
  ready.set(url, picture.image)
  return picture
}

function request(url: string, priority: RequestPriority) {
  const image = ready.get(url)
  if (image) return Promise.resolve({ image, fade: false })
  let task = pending.get(url)
  if (!task) {
    attempted.add(url)
    task = load(url, priority).finally(() => pending.delete(url))
    pending.set(url, task)
  }
  return task
}

let manifest: Promise<void> | undefined
async function readManifest() {
  const response = await fetch('/Pro/backgrounds.json', { cache: 'no-cache' })
  if (!response.ok) throw new Error('背景清单不可用')
  const map = await response.json()
  if (!map['/404.html'] || !Object.values(map).every(url =>
    typeof url === 'string' && /^\/Pro\/backgrounds\/[\w-]+-[\da-f]{16}\.webp$/.test(url)))
    throw new Error('无效的 Pro 背景清单')
  Object.assign(backgrounds, map)
}

// 等 Vue 接管同一个图层后再清理首屏样式，避免中断正在播放的淡入。
export function clearInitialBackground() {
  const root = document.documentElement
  if (!root.dataset.proStart) return
  delete root.dataset.proStart
  root.style.removeProperty('--pro-start')
}

export async function currentBackground(key: string) {
  // 只有根错误页接管 /Pro/ 深链时才需要额外读取清单。
  if (!backgrounds.default) {
    manifest ??= readManifest().finally(() => { manifest = undefined })
    await manifest
  }
  return request(backgrounds[key] ?? backgrounds.default, 'high')
}

let busy = 0
let active = 0
let timer: number | undefined
let idle: number | undefined
const attempted = new Set<string>()

function pause() {
  clearTimeout(timer)
  if (idle !== undefined) cancelIdleCallback(idle)
  timer = idle = undefined
}

function schedule() {
  pause()
  if (!active || busy || document.hidden) return
  timer = window.setTimeout(() => {
    if (typeof requestIdleCallback === 'function') idle = requestIdleCallback(next)
    else next()
  }, 350)
}

async function next() {
  idle = undefined
  if (!active || busy || document.hidden) return
  const url = Object.values(backgrounds).find(path => !attempted.has(path) && !ready.has(path))
  if (!url) return
  if (document.readyState !== 'complete' || pending.size || [...document.images].some(img => {
    if (img.complete) return false
    const box = img.getBoundingClientRect()
    return box.bottom >= 0 && box.top < window.innerHeight
  })) return schedule()
  attempted.add(url)
  try {
    const bucket = await cache()
    const hit = await bucket?.match(url).catch(() => undefined)
    if (hit) return
    if (!active || busy || document.hidden || pending.size) {
      attempted.delete(url)
      return
    }
    await request(url, 'low')
  }
  catch { /* 静默下载失败后仅在明确访问时重试。 */ }
  finally { schedule() }
}

export function enableWarming() {
  if (++active === 1) document.addEventListener('visibilitychange', schedule)
  schedule()
  return () => {
    if (--active) return
    pause()
    document.removeEventListener('visibilitychange', schedule)
  }
}

export function holdWarming() {
  busy++
  pause()
  return () => {
    busy--
    schedule()
  }
}

export function previewBackground(path: string) {
  const url = backgrounds[path.split('?')[0]]
  if (!url || ready.has(url) || pending.has(url)) return
  const resume = holdWarming()
  void request(url, 'auto').catch(() => {}).finally(resume)
}
