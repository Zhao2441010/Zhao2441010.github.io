import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { parseHistory } from '../../scripts/history.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { tinyImageSize } from 'tiny-image-size'
import type { App, Page } from 'vuepress/core'
import { domains } from './navbar'
import { buildSearch } from './searchIndex'

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file))
const hash = (data: string | Buffer) => createHash('sha256').update(data).digest('hex').slice(0, 16)

// 同步程序生成的图片文件名已包含内容摘要。仅替换正文模板中的真实图片，保留代码示例。
export function prepareImages(page: Page) {
  const template = page.sfcBlocks.template
  if (!page.frontmatter.articleId || !template) return
  template.contentStripped = template.contentStripped.replace(
    /<img src="(?:\.\.\/)+assets\/([a-f0-9]{24}\.(?:png|jpe?g|webp|gif|avif))" alt="([^"]*)"(?: width="(\d+)")?\s*\/?>/gi,
    (_, file, alt, requested) => {
      const size = tinyImageSize(source('../generated/assets/' + file))
      if (!size) throw new Error('无法获取插图尺寸 ' + file)
      const width = Number(requested) || size.width
      const height = Math.round(width * size.height / size.width)
      return '<ArticleImage src="/shared/images/' + file + '" alt="' + alt + '" width="' + width + '" height="' + height + '" />'
    },
  )
}

// 所有文章初始化后统一选择最小候选，在生成页面模块前替换引用。
const articleImage = /(<ArticleImage src="\/shared\/images\/)([a-f0-9]{24}\.(?:png|jpe?g|webp|gif|avif))"/g
export function packArticleImages(app: App) {
  const templates = app.pages.flatMap(page => page.sfcBlocks.template ?? [])
  const names = new Set(templates.flatMap(template =>
    Array.from(template.contentStripped.matchAll(articleImage), match => match[2])))
  if (!names.size) return
  const script = resolve(import.meta.dirname, '../../scripts/article_images.py')
  const output = execFileSync(process.env.PYTHON || 'python', [script, app.dir.public('shared/images')], {
    encoding: 'utf8', input: JSON.stringify([...names]), windowsHide: true, maxBuffer: 16 * 1024 * 1024,
  })
  const { files, hits, before, after } = JSON.parse(output)
  for (const template of templates) {
    template.contentStripped = template.contentStripped.replace(articleImage, (_, prefix, name) => {
      if (!files[name]) throw new Error('缺少打包后的插图 ' + name)
      return prefix + files[name] + '"'
    })
  }
  console.log('正文插图 %d → %d，缓存命中 %d，%d → %d 字节',
    names.size, new Set(Object.values(files)).size, hits, before, after)
}

// 每种构建分别准备临时公共目录，避免让 Lite 复制 Pro 的原图。
export async function prepareResources(app: App, target: 'lite' | 'pro' | 'dev') {
  const file = resolve(import.meta.dirname, '../generated/data/history.json')
  const legacy = !existsSync(file) && !app.pages.some(page => page.frontmatter.bodyHash)
  const history = legacy ? { articles: {} } : parseHistory(readFileSync(file, 'utf8'))
  await app.writeTemp('history.js', 'export const articles = JSON.parse(' + JSON.stringify(JSON.stringify(history.articles)) + ')')
  const index = await buildSearch(app)
  const searchUrl = '/shared/search/articles-' + hash(index) + '.json'
  const assets = new Map<string, string | Buffer>([
    [searchUrl, index],
    ['/shared/icons/plume.svg', source('public/plume.svg')],
  ])
  if (target === 'dev') {
    for (const page of app.pages) {
      const template = page.sfcBlocks.template?.contentStripped ?? ''
      for (const [, , file] of template.matchAll(articleImage)) {
        assets.set('/shared/images/' + file, source('../generated/assets/' + file))
      }
    }
  }
  const proBackgrounds: Record<string, string> = {}
  if (target !== 'lite') {
    function add(key: string, path: string) {
      if (!/^\/backgrounds\/[\w-]+\.webp$/.test(path)) throw new Error('无效背景路径 ' + path)
      const bytes = source('public' + path)
      const url = path.replace('.webp', '-' + hash(bytes) + '.webp')
      assets.set(url, bytes)
      proBackgrounds[key] = app.options.base + url.slice(1)
    }
    // 插入顺序也是空闲下载顺序。文章复用领域或博客的键。
    add('/', '/backgrounds/home.webp')
    for (const { panorama, path } of domains) {
      if (panorama) add(path, panorama)
    }
    add('/blog/', '/backgrounds/blog.webp')
    add('default', '/backgrounds/default.webp')
    add('/404.html', '/backgrounds/404error.webp')
    // 静态托管可能用根目录的 Lite 404.html 响应 Pro 的无效深链。
    assets.set('/backgrounds.json', JSON.stringify(proBackgrounds))
  }
  let backgroundUrl = ''
  if (target !== 'pro') {
    const image = source('public/background-lite.webp')
    backgroundUrl = '/assets/background-' + hash(image) + '.webp'
    assets.set(backgroundUrl, image)
  }
  await Promise.all([...assets].map(async ([url, data]) => {
    const file = app.dir.public('.' + url)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, data)
  }))
  await app.writeTemp('resources.js', 'export const { searchUrl, backgroundUrl, proBackgrounds } = ' +
    JSON.stringify({ searchUrl, backgroundUrl, proBackgrounds }))
}
