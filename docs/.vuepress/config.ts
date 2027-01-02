import { resolve } from 'node:path'
import { viteBundler } from '@vuepress/bundler-vite'
import { defineUserConfig } from 'vuepress'
import { createPage } from 'vuepress/core'
import { domains } from './navbar'
import { plumeTheme } from 'vuepress-theme-plume'
import { prepareResources, prepareImages, packArticleImages } from './resources'
import { syncedMarkdown } from './syncedMarkdown'
import { blogTitle, listPath, pageCount } from './theme/blog'

const base = process.env.VUEPRESS_BASE === '/Pro/' ? '/Pro/' : '/'
// 按 CLI 子命令区分开发和构建，避免外部 NODE_ENV 让两者共用清理目录。
const target = process.argv[2] === 'dev' ? 'dev' : base === '/Pro/' ? 'pro' : 'lite'

export default defineUserConfig({
  base,
  public: resolve(import.meta.dirname, '.temp', target, 'public'),
  temp: resolve(import.meta.dirname, '.temp', target),
  cache: resolve(import.meta.dirname, '.cache', target),
  lang: 'zh-CN',
  title: 'Zhao05知识库',
  description: 'Zhao05知识库',
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/shared/icons/plume.svg' }]],
  pagePatterns: ['**/*.md', '!.vuepress/**', '!node_modules/**', '!demo/**', '!blog/catalog-1/**'],
  bundler: viteBundler({
    viteOptions: {
      build: {
        rolldownOptions: {
          output: {
            assetFileNames: asset => /\.(woff2?|ttf)$/i.test(asset.names[0] ?? '')
              ? 'shared/fonts/[name]-[hash][extname]' : 'assets/[name]-[hash][extname]',
          },
        },
      },
      experimental: {
        renderBuiltUrl: file => file.startsWith('shared/') ? '/' + file : undefined,
      },
      server: {
        watch: {
          ignored: ['**/.vuepress/dist/**', '**/.vuepress/.temp/{lite,pro}/**', '**/.vuepress/.cache/{lite,pro}/**'],
        },
      },
    },
  }),
  shouldPrefetch: false,
  extendsMarkdown(md) {
    md.core.ruler.before('block', 'synced-markdown', state => {
      if (state.env.frontmatter?.bodyHash && /^generated\/(blog|knowledge)\//.test(state.env.filePathRelative ?? ''))
        state.src = syncedMarkdown(state.src)
    })
  },
  async onInitialized(app) {
    if (target !== 'dev') packArticleImages(app)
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
  extendsPage: prepareImages,
  onPrepared: app => prepareResources(app, target),
  theme: plumeTheme({ search: false, autoFrontmatter: false }),
})
