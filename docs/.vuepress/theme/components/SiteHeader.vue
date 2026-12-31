<script setup lang="ts">
import VersionLink from './VersionLink.vue'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useKnowledgeMenu } from '../useKnowledgeMenu'
import { useVersion } from '../useVersion'
import { useRoute, useSiteData } from 'vuepress/client'
import { useDarkMode } from 'vuepress-theme-plume/composables'
import { domains } from '../../navbar'

const site = useSiteData()
const route = useRoute()
const dark = useDarkMode()
const { pro, alternate } = useVersion()
const { expanded, setExpanded } = useKnowledgeMenu()
const trigger = ref<HTMLButtonElement>()
const links = ref<HTMLElement>()
const drawer = ref<HTMLDialogElement>()
const search = ref<HTMLDialogElement>()

function toggleDomains(event: MouseEvent) {
  setExpanded(!expanded.value)
  // 六个链接排在按钮之前，键盘展开时将焦点移到第一项。
  if (expanded.value && event.detail === 0)
    nextTick(() => links.value?.querySelector('a')?.focus())
}

function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.repeat || search.value?.open || drawer.value?.open) return
  if (!expanded.value || !trigger.value?.getClientRects().length) return
  if (links.value?.contains(document.activeElement)) trigger.value?.focus()
  setExpanded(false)
}

function openSearch() {
  search.value?.showModal()
}

function closeDialogs() {
  drawer.value?.close()
  search.value?.close()
}

watch(() => route.fullPath, closeDialogs)
onMounted(() => window.addEventListener('keydown', escape))
onUnmounted(() => window.removeEventListener('keydown', escape))
defineExpose({ openSearch })
</script>

<template>
  <header class="site-header">
    <nav aria-label="全站导航">
      <div class="domain-menu">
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
      <button @click="openSearch">搜索</button>
      <a class="desktop" :href="alternate">{{ pro ? 'Lite' : 'Pro' }}</a>
      <button class="desktop" @click="dark = !dark">明暗切换</button>
      <VersionLink class="desktop" to="/resume/">个人简历</VersionLink>
      <button class="mobile" @click="drawer?.showModal()">菜单</button>
    </nav>

    <dialog ref="drawer" class="drawer" aria-label="全站导航" @click.self="drawer?.close()">
      <div>
        <button class="close" aria-label="关闭菜单" @click="drawer?.close()">×</button>
        <details>
          <summary>知识库</summary>
          <VersionLink v-for="item in domains" :key="item.path" :to="item.path"
                      @click="closeDialogs">{{ item.name }}</VersionLink>
        </details>
        <VersionLink to="/blog/" @click="closeDialogs">博客</VersionLink>
        <a :href="alternate">{{ pro ? 'Lite' : 'Pro' }}</a>
        <button @click="dark = !dark">明暗切换</button>
        <VersionLink to="/resume/" @click="closeDialogs">个人简历</VersionLink>
      </div>
    </dialog>

    <dialog ref="search" class="search" aria-label="全站搜索" @click.self="search?.close()">
      <div>
        <button class="close" aria-label="关闭搜索" @click="search?.close()">×</button>
        <input autofocus type="search" aria-label="搜索文章" placeholder="搜索文章">
        <p>暂无文章</p>
        <small>按 Esc 或点击面板外部关闭</small>
      </div>
    </dialog>
  </header>
</template>
