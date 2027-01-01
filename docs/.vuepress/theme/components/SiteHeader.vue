<script setup lang="ts">
import VersionLink from './VersionLink.vue'
import SearchPanel from './SearchPanel.vue'
import { nextTick, onMounted, onUnmounted, ref, useSlots, watch, watchPostEffect } from 'vue'
import { requestDirectory, useKnowledgeMenu } from '../useKnowledgeMenu'
import { useVersion } from '../useVersion'
import { useRoute, useRouter, useSiteData } from 'vuepress/client'
import { useDarkMode } from 'vuepress-theme-plume/composables'
import { domains } from '../../navbar'

const props = defineProps<{ blog?: boolean }>()
const site = useSiteData()
const route = useRoute()
const router = useRouter()
const dark = useDarkMode()
const { pro, alternate, versionPath, needsReload } = useVersion()
const {
  expanded, setExpanded, preferredDirectory, setPreferredDirectory, requestedDirectory,
} = useKnowledgeMenu()
const slots = useSlots()
const trigger = ref<HTMLButtonElement>()
const links = ref<HTMLElement>()
const drawer = ref<HTMLDialogElement>()
const search = ref<InstanceType<typeof SearchPanel>>()
const directory = ref(false)
const emit = defineEmits<{ showDirectory: [] }>()

function openDrawer(hasDirectory: boolean) {
  directory.value = hasDirectory && (props.blog || preferredDirectory.value)
  drawer.value?.showModal()
  if (directory.value) emit('showDirectory')
}

function openDirectory() {
  directory.value = true
  drawer.value?.showModal()
}

// 等路由关闭旧弹层、目标目录渲染后再打开。再次点选当前领域时路由不会变化。
watchPostEffect(() => {
  const target = requestedDirectory.value
  if (!target || !slots.directory || route.fullPath !== versionPath(target)) return
  requestedDirectory.value = ''
  openDirectory()
  emit('showDirectory')
})

// 只有手动切换栏目才保存，点选领域和面包屑定位只影响本次显示。
function selectTab(showDirectory: boolean) {
  directory.value = showDirectory
  if (!props.blog) setPreferredDirectory(showDirectory)
  if (showDirectory) emit('showDirectory')
}

// 两版分别加载整页。随这次跳转传递菜单状态，兼容手机浏览器切换后会话存储为空的情况。
function switchMobileVersion() {
  const target = new URL(alternate.value, location.origin)
  const tab = preferredDirectory.value ? 'directory' : 'site'
  target.search += (target.search ? '&' : '?') + '__zhao05Drawer=' + tab + (expanded.value ? '-open' : '-closed')
  location.assign(target.href)
}

onMounted(async () => {
  const { __zhao05Drawer: state, ...query } = route.query
  if (typeof state !== 'string') return
  // Pro 的 404 回到领域需要整页加载，无法沿用内存中的请求。
  const domain = state === 'domain' && domains.find(item => versionPath(item.path) === route.path)
  if (!domain && !/^(site|directory)-(open|closed)$/.test(state)) return
  // 先移除临时参数，避免刷新时再次打开，也避免路由监听器关闭刚恢复的抽屉。
  await router.replace({ path: route.path, query, hash: route.hash })
  if (domain) return requestDirectory(domain.path)
  setPreferredDirectory(state.startsWith('directory-'))
  setExpanded(state.endsWith('-open'))
  if (window.matchMedia('(max-width: 900px)').matches) openDrawer(false)
})

function toggleDomains(event: MouseEvent) {
  setExpanded(!expanded.value)
  // 领域链接排在按钮之前，键盘展开时将焦点移到第一项。
  if (expanded.value && event.detail === 0)
    nextTick(() => links.value?.querySelector('a')?.focus())
}

function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.repeat || search.value?.isOpen() || drawer.value?.open) return
  if (!expanded.value || !trigger.value?.getClientRects().length) return
  if (links.value?.contains(document.activeElement)) trigger.value?.focus()
  setExpanded(false)
}

function openSearch() {
  search.value?.open()
}

function closeDialogs() {
  drawer.value?.close()
  search.value?.close()
}

watch(() => route.fullPath, closeDialogs)
onMounted(() => window.addEventListener('keydown', escape))
onUnmounted(() => window.removeEventListener('keydown', escape))
defineExpose({ openSearch, openDirectory })
</script>

<template>
  <header class="site-header">
    <nav aria-label="全站导航">
      <button class="mobile" aria-label="菜单" aria-haspopup="dialog"
              @click="openDrawer(!!$slots.directory)">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 5h18M3 12h18M3 19h18" />
        </svg>
      </button>
      <div class="domain-menu desktop">
        <VersionLink to="/" class="brand">{{ site.title }}</VersionLink>
        <div v-show="expanded" id="domains" ref="links">
          <VersionLink v-for="item in domains" :key="item.path" :to="item.path">
            {{ item.name }}
          </VersionLink>
        </div>
        <button ref="trigger" class="desktop" aria-controls="domains"
                :aria-expanded="expanded" @click="toggleDomains">知识库</button>
      </div>
      <VersionLink class="desktop" to="/blog/">博客</VersionLink>
      <button class="search-trigger" aria-haspopup="dialog" @click="openSearch">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="7" />
          <path d="m16 16 5 5" />
        </svg>
        搜索
      </button>
      <a class="desktop" :href="alternate">{{ pro ? 'Lite' : 'Pro' }}</a>
      <button class="desktop" @click="dark = !dark">明暗切换</button>
      <VersionLink class="desktop" to="/resume/">个人简历</VersionLink>
      <VersionLink class="mobile" to="/" aria-label="返回首页">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9" />
        </svg>
      </VersionLink>
    </nav>

    <dialog ref="drawer" class="drawer" aria-label="全站导航" @click.self="drawer?.close()">
      <div>
        <button class="close" aria-label="关闭菜单" @click="drawer?.close()">×</button>
        <div v-if="$slots.directory" class="drawer-tabs">
          <button :aria-pressed="directory" @click="selectTab(true)">{{ blog ? '博客' : '目录' }}</button>
          <button :aria-pressed="!directory" @click="selectTab(false)">全站</button>
        </div>
        <div v-show="directory" @click="($event.target as Element).closest('a') && closeDialogs()">
          <slot name="directory" />
        </div>
        <div v-show="!directory">
          <details :open="expanded">
            <summary @click.prevent="setExpanded(!expanded)">知识库</summary>
            <VersionLink v-for="item in domains" :key="item.path"
                         :to="needsReload ? item.path + '?__zhao05Drawer=domain' : item.path"
                         @click.left.exact="requestDirectory(item.path)">{{ item.name }}</VersionLink>
          </details>
          <VersionLink to="/blog/" @click="closeDialogs">博客</VersionLink>
          <a :href="alternate" @click.exact.prevent="switchMobileVersion">{{ pro ? 'Lite' : 'Pro' }}</a>
          <button @click="dark = !dark">明暗切换</button>
          <VersionLink to="/resume/" @click="closeDialogs">个人简历</VersionLink>
        </div>
      </div>
    </dialog>

    <SearchPanel ref="search" />
  </header>
</template>
