// 同一份公开清单用于构建前检查和发布目录验收。运行时不需要笔记库。
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, globSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { load } from 'cheerio'
import httpServer from 'http-server'
import { load as yaml } from 'js-yaml'
import { parseHistory } from './history.mjs'

const target = process.argv[2]
assert(target, '指定 inputs 或合并后的站点目录')
const read = file => readFileSync(file, 'utf8')
const json = file => JSON.parse(read(file))
const domains = json('config/domains.json')
const trees = json('docs/generated/data/trees.json')
const posts = json('docs/generated/data/blog.json')
const pages = new Set(['/', '/resume/', '/blog/', '/404.html'])
const articles = new Map()
const visible = new Map()
const resources = new Map([['/', '/backgrounds/home.webp'], ['/blog/', '/backgrounds/blog.webp'],
  ['default', '/backgrounds/default.webp'], ['/404.html', '/backgrounds/404error.webp']])
const articleDomains = new Map()
const registry = 'docs/generated/data/history.json'
const migrated = existsSync(registry)

// 隐藏文章仍有公开副本，不能仅从目录和博客列表推算可直达页面。
for (const file of globSync('docs/generated/{knowledge,blog}/**/*.md')) {
  const front = read(file).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  assert(front, '缺少文章元数据 ' + file)
  const { articleId: id, permalink, domain, bodyHash } = yaml(front[1])
  assert(migrated ? /^[a-f0-9]{64}$/.test(bodyHash) : bodyHash === undefined, '历史表与文章迁移状态不符 ' + file)
  assert(typeof id === 'string' && /^[\w-]+$/.test(id) && id !== 'page', '无效 ID ' + file)
  assert(!articles.has(id), '重复 ID ' + id)
  const type = file.split(/[\\/]/)[2] === 'blog' ? 'blog' : 'article'
  assert.equal(permalink, '/' + type + '/' + id + '/', file)
  if (type === 'article') articleDomains.set(permalink, '/knowledge/' + domain + '/')
  articles.set(id, permalink)
  pages.add(permalink)
}

function collect(nodes) {
  for (const { id, path, children } of nodes) {
    if (children) collect(children)
    else {
      assert(articles.has(id) && !visible.has(id), '目录缺少对应文章或 ID 重复 ' + id)
      assert.equal(path, articles.get(id), '目录路径错误 ' + id)
      visible.set(id, path)
    }
  }
}
for (const { slug, panorama } of domains) {
  pages.add('/knowledge/' + slug + '/')
  if (panorama) resources.set('/knowledge/' + slug + '/', panorama)
  collect(trees[slug])
}
collect(posts)
for (let page = 2; page <= Math.ceil(posts.length / 10); page++)
  pages.add('/blog/page/' + page + '/')

function checkFile(file) {
  const stat = statSync(file)
  assert(stat.isFile() && stat.size, '资源为空 ' + file)
}
checkFile('docs/.vuepress/public/plume.svg')
const expected = {}
for (const [key, path] of resources) {
  assert(/^\/backgrounds\/[\w-]+\.webp$/.test(path), '无效背景路径 ' + path)
  const bytes = readFileSync(join('docs/.vuepress/public', path))
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path)
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
  expected[key] = '/Pro' + path.replace('.webp', '-' + hash + '.webp')
}
const background = readFileSync('docs/.vuepress/public/background-lite.webp')
assert(background.length >= 100000 && background.length <= 200000, 'Lite 背景体积超出范围')

const redirects = new Map()
const removed = new Set()
if (migrated) {
  const data = parseHistory(read(registry))
  const active = new Map()
  for (const [id, { current, modules }] of Object.entries(data.articles)) {
    const url = section => (section === 'blog' ? '/blog/' : '/article/') + id + '/'
    if (current) active.set(id, url(current))
    for (const section of modules) {
      if (!current) removed.add(url(section))
      else if (current !== section) redirects.set(url(section), url(current))
    }
  }
  assert.deepEqual(active, articles, '站点副本与历史表不一致，禁止发布')
}
// 旧快照在正式接管前仍沿用 Git 校验。
const history = migrated ? '' : execFileSync('git', [
  'log', '--first-parent', '--format=', '--name-only', '--diff-filter=A', '--no-renames',
  '--', ':(top)docs/generated/knowledge', ':(top)docs/generated/blog',
], { encoding: 'utf8' })
for (const file of history.split(/\r?\n/)) {
  const match = file.match(/^docs\/generated\/(knowledge|blog)\/(?:.*\/)?([\w-]+)\.md$/)
  if (!match) continue
  const [, section, id] = match
  const path = (section === 'blog' ? '/blog/' : '/article/') + id + '/'
  if (articles.has(id) && articles.get(id) !== path) redirects.set(path, articles.get(id))
}
console.log('公开页面 %d，文章 %d，可搜索 %d，跨模块旧址 %d', pages.size, articles.size, visible.size, redirects.size)
if (target === 'inputs') process.exit(0)

assert(!existsSync(join(target, 'Pro/shared')), '禁止重复公共目录')
const liteImages = globSync('assets/background-*.webp', { cwd: target })
assert.equal(liteImages.length, 1)
assert(background.equals(readFileSync(join(target, liteImages[0]))))
assert.equal(globSync('Pro/assets/background-*.webp', { cwd: target }).length, 0)
assert(!existsSync(join(target, 'backgrounds')), 'Lite 包含 Pro 背景')
assert.deepEqual(json(join(target, 'Pro/backgrounds.json')), expected)
assert.equal(globSync('Pro/backgrounds/*', { cwd: target }).length, new Set(Object.values(expected)).size)
for (const [key, path] of resources) {
  assert(readFileSync(join(target, expected[key])).equals(readFileSync(join('docs/.vuepress/public', path))), path)
}
for (const prefix of ['', 'Pro']) {
  for (const legacy of ['home.png', 'knowledge/*.png'])
    assert.equal(globSync(legacy, { cwd: join(target, prefix) }).length, 0, '意外发布原图 ' + legacy)
}
const search = globSync('shared/search/*.json', { cwd: target })
assert.equal(search.length, 1, '搜索索引缺失或重复')
const searchPath = '/' + search[0].replaceAll('\\', '/')
const index = json(join(target, searchPath))
assert.equal(index.length, visible.size)
assert.deepEqual(new Map(index.map(({ id, path }) => [id, path])), visible)
const shared = /^\/shared\/(?:images\/[\da-f]{24}\.(?:png|jpe?g|webp|gif|avif)|icons\/plume\.svg|fonts\/[\w.-]+\.(?:woff2?|ttf)|assets\/[\w.-]+\.(?:css|js))$/
function checkResource(ref) {
  assert(shared.test(ref), '公共路径越界 ' + ref)
  checkFile(join(target, ref))
}
for (const file of globSync('{shared/assets,assets,Pro/assets}/*.css', { cwd: target })) {
  for (const [, url] of read(join(target, file)).matchAll(/url\(["']?([^"')]+\.(?:woff2?|ttf))["']?\)/g))
    checkResource(url)
}

function verifyBuild(prefix, version) {
  const root = join(target, prefix)
  const app = globSync('assets/app-*.js', { cwd: root }).map(file => read(join(root, file))).join('')
  assert(app.includes(searchPath), '未引用公共索引 ' + version)
  assert.equal(app.includes(liteImages[0].replaceAll('\\', '/')), !prefix, '背景路径错误 ' + version)
  assert.deepEqual(index, json(join('docs/.vuepress/.temp', version, 'public', searchPath)))
  const images = []
  for (const path of [...removed, ...redirects.keys()])
    assert(!existsSync(join(root, path, 'index.html')), '过期页面仍存在 ' + path)
  for (const path of pages) {
    const url = prefix + path
    const $ = load(read(join(root, path, path.endsWith('/') ? 'index.html' : '')))
    assert.equal($('link[rel=icon]').attr('href'), '/shared/icons/plume.svg')
    if (!prefix) assert.equal($('.panorama[style]').length, 0, 'Lite 首屏提前加载背景 ' + url)
    const key = articleDomains.get(path) ?? (path.startsWith('/blog/') ? '/blog/' : path)
    const early = $('script[data-pro-background]')
    assert.equal(early.length, prefix ? 1 : 0, '首屏背景数量错误 ' + url)
    if (prefix) assert.equal(early.attr('data-pro-background'), expected[key] ?? expected.default, url)
    for (const img of $('.article-body img')) {
      const attrs = img.attribs
      assert(attrs.src.startsWith('/shared/images/') && attrs.loading === 'lazy' && +attrs.width && +attrs.height, url)
      images.push([path, attrs.src, attrs.width, attrs.height, attrs.alt])
    }
    assert($('script[src]').length && $('link[rel=stylesheet]').length, '缺少脚本或样式 ' + url)
    const alternate = (prefix ? '' : '/Pro') + path
    assert($('a[href="' + alternate + '"]').length, '版本切换地址错误 ' + url)
    for (const el of $('script[src],link[href],img[src],a[href]')) {
      const ref = $(el).attr('src') ?? $(el).attr('href')
      if (el.tagName === 'a' && (!ref.startsWith('/') || ref === alternate)) continue
      const { origin, pathname } = new URL(ref, 'https://site.invalid' + url)
      if (origin !== 'https://site.invalid') continue
      if (path === '/404.html') assert(ref.startsWith('/'), '深层错误页使用了相对路径 ' + ref)
      if (el.tagName !== 'a' && pathname.startsWith('/shared/')) {
        checkResource(pathname)
        continue
      }
      assert(!pathname.startsWith('/Pro/shared/'), '重复的公共资源前缀 ' + ref)
      assert.equal(pathname.startsWith('/Pro/'), !!prefix, url + ' 引用了错误版本 ' + ref)
      assert(!pathname.startsWith('/Pro/Pro/'), '重复版本前缀 ' + ref)
      if (el.tagName !== 'a') checkFile(join(target, decodeURI(pathname)))
    }
  }
  return images
}
const liteImagesInArticles = verifyBuild('', 'lite')
assert.deepEqual(liteImagesInArticles, verifyBuild('/Pro', 'pro'), '两版插图不一致')
const articleFiles = globSync('shared/images/*', { cwd: target }).map(file => '/' + file.replaceAll('\\', '/'))
assert.deepEqual(new Set(articleFiles), new Set(liteImagesInArticles.map(([, src]) => src)), '实际插图和正文引用不符')
for (const file of articleFiles) {
  const digest = createHash('sha256').update(readFileSync(join(target, file))).digest('hex')
  assert(file.startsWith('/shared/images/' + digest.slice(0, 24) + '.'), '插图摘要错误 ' + file)
}
if (process.argv[3] === '--static-only') {
  console.log('两版静态页面、资源和搜索验证通过')
  process.exit(0)
}

// 模拟根目录 404.html 接管任意深度的请求，等待客户端按实际路径恢复导航。
const server = httpServer.createServer({ root: target, cache: -1, showDir: false })
server.listen(0, '127.0.0.1')
try {
  await once(server.server, 'listening')
  const origin = 'http://127.0.0.1:' + server.server.address().port
  async function render(path) {
    const { stdout } = await promisify(execFile)(process.env.CHROME_BIN || 'google-chrome',
      ['--headless', '--dump-dom', '--virtual-time-budget=5000', origin + path],
      { timeout: 30000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 })
    return load(stdout)
  }
  for (const prefix of ['', '/Pro']) {
    const missing = prefix + '/blog/page/99999/'
    const response = await fetch(origin + missing)
    assert.equal(response.status, 404, missing)
    assert.equal(await response.text(), read(join(target, '404.html')))
    const $ = await render(missing)
    assert.match($('main h1').text(), /当前分页不存在/, missing)
    assert($('main a[href="' + prefix + '/blog/"]').length, '返回博客链接错误 ' + missing)
    assert($('main a[href="' + prefix + '/"]').length, '返回首页链接错误 ' + missing)
    if (removed.size) {
      const page = await render(prefix + removed.values().next().value)
      assert.match(page('main h1').text(), /该文章已移除/)
    }
    for (const [from, to] of redirects) {
      const suffix = '?check=1#intro'
      const page = await render(prefix + from + suffix)
      assert(page('article h1').length && page('a[href="' + (prefix ? '' : '/Pro') + to + suffix + '"]').length,
        '旧址未跳转到当前文章 ' + prefix + from)
    }
  }
}
finally {
  server.close()
}
console.log('两版页面、资源、搜索与深层 404 验证通过')
