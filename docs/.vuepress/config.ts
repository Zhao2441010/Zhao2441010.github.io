import { resolve } from 'node:path'
import { viteBundler } from '@vuepress/bundler-vite'
import { defineUserConfig } from 'vuepress'
import { createPage } from 'vuepress/core'
import { domains } from './navbar'
import { plumeTheme } from 'vuepress-theme-plume'
import { buildSearch } from './searchIndex'
import { blogTitle, listPath, pageCount } from './theme/blog'

const base = process.env.VUEPRESS_BASE === '/Pro/' ? '/Pro/' : '/'
// 按 CLI 子命令区分开发和构建，避免外部 NODE_ENV 让两者共用清理目录。
const target = process.argv[2] === 'dev' ? 'dev' : base === '/Pro/' ? 'pro' : 'lite'

export default defineUserConfig({
  base,
  temp: resolve(import.meta.dirname, '.temp', target),
  cache: resolve(import.meta.dirname, '.cache', target),
  lang: 'zh-CN',
  title: 'Zhao05知识库',
  description: 'Zhao05知识库',
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: base + 'plume.svg' }]],
  pagePatterns: ['**/*.md', '!.vuepress/**', '!node_modules/**', '!demo/**', '!blog/catalog-1/**'],
  bundler: viteBundler({
    viteOptions: {
      server: {
        watch: {
          ignored: ['**/.vuepress/dist/**', '**/.vuepress/.temp/{lite,pro}/**', '**/.vuepress/.cache/{lite,pro}/**'],
        },
      },
    },
  }),
  shouldPrefetch: false,
  async onInitialized(app) {
    for (let page = 1; page <= pageCount; page++) {
      app.pages.push(await createPage(app, {
        path: listPath(page),
        frontmatter: { title: blogTitle, layout: 'BlogLayout', blogPage: page },
      }))
    }
    for (const { slug, name, path } of domains) {
      app.pages.push(await createPage(app, {
        path, frontmatter: { title: name, layout: 'KnowledgeLayout', domain: slug },
      }))
    }
  },
  onPrepared: buildSearch,
  theme: plumeTheme({ search: false, autoFrontmatter: false }),
})
