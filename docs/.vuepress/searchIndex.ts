import type { App } from 'vuepress/core'
import { load } from 'cheerio'
import { knowledge } from './theme/knowledge'
import { blocks } from './theme/search'
import { blogTitle, posts } from './theme/blog'

export async function buildSearch(app: App) {
  const pages = new Map(app.pages.map(page => [page.frontmatter.articleId, page]))
  const sources = [
    ...Object.values(knowledge),
    { name: blogTitle, articles: posts.map(({ id, path, title }) => ({ id, path, title, parents: [] })) },
  ]
  const index = sources.flatMap(domain => domain.articles.map(article => {
    const page = pages.get(article.id)
    if (!page) throw new Error('找不到文章 ' + article.title)
    const $ = load(page.contentRendered, null, false)
    $('.katex-mathml, button').remove()
    $('br').replaceWith('\n')
    const lines = $(blocks).toArray().flatMap((el, block) => {
      return $(el).text().split(/\n+/).map(line => line.trim()).filter(Boolean)
        .map(text => ({ text, block, heading: /^h[1-6]$/.test(el.tagName) }))
    })
    return { ...article, domain: domain.name, lines }
  }))
  await app.writeTemp('knowledge-search.json', JSON.stringify(index))
}
