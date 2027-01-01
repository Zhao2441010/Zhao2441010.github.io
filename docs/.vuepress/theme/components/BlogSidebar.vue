<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { blogTitle, pagePosts, pageSize, posts, windowPosts } from '../blog'
import VersionLink from './VersionLink.vue'

const props = defineProps<{ active?: string, origin: { blogPage: number, blogTop: number } }>()
const emit = defineEmits<{ openPost: [] }>()
const panel = ref<HTMLElement>()
const initial = computed(() => {
  const index = posts.findIndex(post => post.id === props.active)
  return index < 0 ? 0 : index - 4
})
const start = ref(initial.value)
const items = computed(() => props.active ? windowPosts(start.value) : pagePosts(props.origin.blogPage))
const earlier = computed(() => !!props.active && start.value > 0)
const later = computed(() => !!props.active && start.value + pageSize < posts.length)

function locate() {
  nextTick(() => {
    const el = panel.value
    if (!el?.clientHeight) return
    el.scrollTop = 0
    el.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' })
  })
}
watch([() => props.active, () => props.origin.blogPage], () => {
  start.value = initial.value
  locate()
})
onMounted(locate)
defineExpose({ locate })

function move(direction: number) {
  if (direction < 0 ? !earlier.value : !later.value) return
  start.value += direction
  nextTick(() => {
    const el = panel.value!
    el.scrollTop = direction < 0 ? 0 : el.scrollHeight
  })
}
// 矮屏先让原生滚动显示窗口内的标题，到边界才移动十篇窗口。
function atEdge(delta: number) {
  const el = panel.value!
  return delta < 0 ? el.scrollTop <= 0 : el.scrollTop + el.clientHeight >= el.scrollHeight - 1
}
let distance = 0
let lastWheel = 0
function wheel(event: WheelEvent) {
  if (!props.active || event.ctrlKey || !atEdge(event.deltaY)) return
  if (event.timeStamp - lastWheel > 180 || event.deltaY * distance < 0) distance = 0
  lastWheel = event.timeStamp
  distance += event.deltaY * (event.deltaMode ? 16 : 1)
  if (Math.abs(distance) >= 40) {
    move(Math.sign(distance))
    distance = 0
  }
}
let touch = 0
function swipe(event: TouchEvent) {
  const delta = touch - event.changedTouches[0].clientY
  if (Math.abs(delta) >= 40 && atEdge(delta)) move(Math.sign(delta))
}
</script>

<template>
  <nav class="blog-sidebar knowledge-directory" aria-label="选择博客文章">
    <VersionLink class="domain-root" to="/blog/">{{ blogTitle }}</VersionLink>
    <button v-if="earlier" aria-label="向上滚动文章列表" @click="move(-1)">⌃</button>
    <div ref="panel" class="blog-window" @wheel.passive="wheel"
         @touchstart.passive="touch = $event.touches[0].clientY" @touchend.passive="swipe">
      <VersionLink v-for="post in items" :key="post.id" class="directory-entry" :to="post.path"
                   :state="origin" :aria-current="active === post.id ? 'page' : undefined"
                   @click.left.exact="emit('openPost')">{{ post.title }}</VersionLink>
    </div>
    <button v-if="later" aria-label="向下滚动文章列表" @click="move(1)">⌄</button>
  </nav>
</template>

<style scoped>
.blog-sidebar { display: flex; flex-direction: column; --depth: 0; }
.blog-sidebar .domain-root, .blog-sidebar button { flex: none; }
.blog-window { overflow: auto; overscroll-behavior: contain; }
.site-shell .blog-sidebar button { justify-content: center; color: var(--ink); font-size: 19px; }
</style>
