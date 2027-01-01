import { computed, onMounted, ref } from 'vue'
import { useRoute, useSiteData } from 'vuepress/client'

const prefix = /^(?:\/Pro(?=\/|$))+/

export function useVersion() {
  const route = useRoute()
  const site = useSiteData()
  // 独立 Pro 构建由 Vue Router 处理 base，根路径开发服务保留完整路径。
  // 静态 404 首屏来自当前构建。挂载后才按实际请求识别跨版本路径。
  const ready = ref(__VUEPRESS_DEV__)
  onMounted(() => { ready.value = true })
  const prefixed = computed(() => ready.value && prefix.test(route.path))
  const pro = computed(() => site.value.base === '/Pro/' || prefixed.value)
  const alternate = computed(() => {
    const path = route.path.replace(prefix, '').replace(/^\/+/, '')
    const suffix = route.fullPath.slice(route.path.length)
    return (pro.value ? '/' : '/Pro/') + path + suffix
  })
  function versionPath(path: string) {
    return site.value.base === '/' && prefixed.value ? '/Pro' + path : path
  }
  // 静态托管可能用 Lite 的 404.html 响应 Pro 深链，必须重新加载 Pro 入口。
  const needsReload = computed(() => !__VUEPRESS_DEV__ && site.value.base === '/' && prefixed.value)
  return { pro, alternate, versionPath, needsReload }
}
