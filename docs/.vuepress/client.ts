import { watch } from 'vue'
import { defineClientConfig, useRoutes } from 'vuepress/client'
import ArticleImage from './theme/components/ArticleImage.vue'
import HomeLayout from './theme/HomeLayout.vue'
import BlogLayout from './theme/BlogLayout.vue'
import KnowledgeLayout from './theme/KnowledgeLayout.vue'
import NotFound from './theme/NotFound.vue'
import ResumeLayout from './theme/ResumeLayout.vue'
import './theme/styles/navigation.css'
import './theme/styles/article.css'

export default defineClientConfig({
  enhance({ app, siteData }) {
    app.component('ArticleImage', ArticleImage)
    if (!__VUEPRESS_DEV__ || siteData.value.base !== '/') return
    // 同一个开发服务预览两版，热更新替换路由表后重新建立别名。
    watch(app.runWithContext(useRoutes), routes => {
      for (const [path, page] of Object.entries(routes)) {
        if (!path.startsWith('/Pro/')) routes['/Pro' + path] ??= page
      }
    }, { immediate: true })
  },
  layouts: { HomeLayout, BlogLayout, KnowledgeLayout, NotFound, ResumeLayout },
})
