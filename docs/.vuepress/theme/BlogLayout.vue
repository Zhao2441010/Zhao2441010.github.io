<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { usePageFrontmatter, useRoute } from 'vuepress/client'
import { blogTitle, listPath, pageCount, pagePosts } from './blog'
import ArticleDates from './components/ArticleDates.vue'
import BlogSidebar from './components/BlogSidebar.vue'
import ReadingFrame from './components/ReadingFrame.vue'
import VersionLink from './components/VersionLink.vue'

const meta = usePageFrontmatter<{ blogPage?: number, articleId?: string }>()
const route = useRoute()
const page = computed(() => meta.value.blogPage ?? 1)
const id = computed(() => meta.value.articleId)
const list = ref<HTMLElement>()
const origin = ref({ blogPage: page.value, blogTop: 0 })
const sidebar = ref<InstanceType<typeof BlogSidebar>>()
const mobile = ref<InstanceType<typeof BlogSidebar>>()

// 来源跟随当前浏览历史条目。独立打开的链接不会继承上一次阅读的页码。
function restore() {
  const { blogPage, blogTop } = history.state ?? {}
  const valid = Number.isInteger(blogPage) && blogPage >= 1 && blogPage <= pageCount
  origin.value = {
    blogPage: id.value ? (valid ? blogPage : 1) : page.value,
    blogTop: valid && (id.value || blogPage === page.value) ? Number(blogTop) || 0 : 0,
  }
  nextTick(() => list.value?.scrollTo(0, origin.value.blogTop))
}
function remember() {
  if (!list.value) return
  origin.value = { blogPage: page.value, blogTop: list.value.scrollTop }
}
function saveList() {
  if (list.value) history.replaceState({ ...history.state, ...origin.value }, '')
}
onMounted(restore)
watch(() => route.path, restore)
</script>

<template>
  <ReadingFrame blog directory-label="博客文章" @show-mobile="mobile?.locate()" @show-desktop="sidebar?.locate()">
    <template #mobile>
      <BlogSidebar ref="mobile" :active="id" :origin="origin" @open-post="saveList" />
    </template>
    <template #directory>
      <BlogSidebar ref="sidebar" :active="id" :origin="origin" @open-post="saveList" />
    </template>
    <template #breadcrumbs>
      <VersionLink :to="listPath(origin.blogPage)" :state="origin">{{ blogTitle }}</VersionLink>
    </template>
    <main ref="list" :key="page" class="blog-list" @scroll.passive="remember">
      <div class="blog-content">
        <h1>{{ blogTitle }}</h1>
        <ol>
          <li v-for="post in pagePosts(page)" :key="post.id">
            <VersionLink :to="post.path" :state="origin" @click.left.exact="saveList">
              <h2>{{ post.title }}</h2>
              <ArticleDates :created="post.created" :updated="post.updated" />
            </VersionLink>
          </li>
        </ol>
        <nav v-if="pageCount > 1" class="pagination" aria-label="博客分页">
          <VersionLink v-if="page > 1" :to="listPath(page - 1)">上一页</VersionLink>
          <VersionLink v-for="n in pageCount" :key="n" :to="listPath(n)"
                       :aria-current="n === page ? 'page' : undefined">{{ n }}</VersionLink>
          <VersionLink v-if="page < pageCount" :to="listPath(page + 1)">下一页</VersionLink>
        </nav>
      </div>
    </main>
  </ReadingFrame>
</template>

<style scoped>
.blog-list { flex: 1; min-width: 0; overflow: auto; }
.blog-content { max-width: 938px; margin: auto; padding: 52px clamp(40px, 5vw, 72px) 76px; }
.blog-content h1 {
  font: 600 clamp(30px, 3vw, 38px)/1.4 "STKaiti", "KaiTi", serif;
  letter-spacing: .12em;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--vp-c-divider);
}
.blog-content h1::after { content: ""; display: block; width: 2em; height: 3px; background: var(--ink); margin: 22px 0 -26px; }
.blog-content ol { list-style: none; padding: 0; margin: 0; }
.blog-content li { border-bottom: 1px solid var(--vp-c-divider); }
.blog-content li a { display: block; padding-block: 26px; text-decoration: none; }
.blog-content h2 { font-size: clamp(19px, 1.6vw, 23px); font-weight: 600; line-height: 1.55; overflow-wrap: anywhere; }
.blog-content li a:is(:hover,:focus-visible) h2 { color: var(--ink); }
.blog-content .metadata { margin: 10px 0 0; border: 0; padding: 0; gap: 4px 24px; }
.pagination { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 32px; }
.pagination a { min-width: 38px; line-height: 38px; padding-inline: 8px; text-align: center; border-radius: 6px; }
.pagination a[aria-current] { background: var(--ink); color: var(--vp-c-bg); }
@media (max-width: 900px) {
  .blog-content { padding: 32px 22px 48px; }
  .blog-content li a { padding-block: 20px; }
  .blog-content .metadata { flex-direction: column; }
}
</style>
