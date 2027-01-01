import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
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
    /<img src="(?:\.\.\/)+assets\/([a-f0-9]{24}\.(?:png|jpg))" alt=""(?: width="(\d+)")?\s*\/?>/gi,
    (_, file, requested) => {
      const size = tinyImageSize(source('../generated/assets/' + file))
      if (!size) throw new Error('无法获取插图尺寸 ' + file)
      const width = Number(requested) || size.width
      const height = Math.round(width * size.height / size.width)
      return '<ArticleImage src="/shared/images/' + file + '" width="' + width + '" height="' + height + '" />'
    },
  )
}

// 每种构建分别准备临时公共目录，避免让 Lite 复制 Pro 的原图。
export async function prepareResources(app: App, target: 'lite' | 'pro' | 'dev') {
  const index = await buildSearch(app)
  const searchUrl = '/shared/search/articles-' + hash(index) + '.json'
  const assets = new Map<string, string | Buffer>([
    [searchUrl, index],
    ['/shared/icons/plume.svg', source('public/plume.svg')],
  ])
  for (const page of app.pages) {
    const template = page.sfcBlocks.template?.contentStripped ?? ''
    for (const [url, file] of template.matchAll(/\/shared\/images\/([a-f0-9]{24}\.(?:png|jpg))/gi)) {
      assets.set(url, source('../generated/assets/' + file))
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
