// 读取本机笔记生成站点快照。写入前核对已有 ID，源笔记不做任何改动。
import { randomBytes, createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { load } from 'js-yaml'
import domains from '../../config/domains.json' with { type: 'json' }

const base = resolve(import.meta.dirname, '../..')
const output = resolve(base, 'docs/generated')
if (existsSync(resolve(output, 'data/history.json')))
  throw new Error('已完成首次迁移，请改用 pnpm sync:check 和 pnpm sync')
const cache = resolve(base, '.sync/files.json')
const { source, exclude = [], hidden = [] } = load(readFileSync(resolve(base, 'config/knowledge.yaml'), 'utf8'))
const excluded = new Set(exclude.map(item => item.dir))
const blogRoot = 'My/思考与分享'
const posts = []
const notes = new Map()
const collator = new Intl.Collator('zh-CN', { numeric: true })
const pending = new Map()
const previous = new Map()
const assigned = new Set()
const files = {}
const trees = {}

function read(file) {
  try { return readFileSync(file) }
  catch (err) { if (err.code !== 'ENOENT') throw err }
}
const identities = JSON.parse(read(cache) ?? '{}')
function remember(nodes, parent) {
  for (const node of nodes) {
    const key = parent + '/' + node.title
    if (node.children) remember(node.children, key)
    else previous.set(key, node.id)
  }
}
for (const [slug, nodes] of Object.entries(JSON.parse(read(resolve(output, 'data/trees.json')) ?? '{}')))
  remember(nodes, slug)
// 隐藏文章也有公开副本，不能只根据可见列表恢复身份。
const blogDir = resolve(output, 'blog')
const oldPosts = new Map()
if (existsSync(blogDir)) {
  for (const filename of readdirSync(blogDir).filter(name => name.endsWith('.md'))) {
    const text = readFileSync(resolve(blogDir, filename), 'utf8').replace(/\r\n/g, '\n')
    const front = text.match(/^---\n([\s\S]*?)\n---\n/)
    if (!front) throw new Error('请核对博客副本 ' + filename)
    const meta = load(front[1])
    oldPosts.set(meta.articleId, { ...meta, body: text.slice(front[0].length) })
    previous.set('@blog/' + meta.title, meta.articleId)
  }
}
const owner = new Map([...previous].map(([path, id]) => [id, path.split('/')[0]]))
const reserved = new Set([...owner.keys(), ...Object.values(identities)])

function compare(a, b) {
  const prefix = name => Number(name.match(/^\d+/)?.[0] ?? Infinity)
  return Number(a.isDirectory()) - Number(b.isDirectory())
    || prefix(a.name) - prefix(b.name) || collator.compare(a.name, b.name)
}

function convert(body, file, destination) {
  // 跳过代码示例，兼容 VuePress 锚点、KaTeX 和 Obsidian 图片宽度。
  let fence = ''
  let displayMath = false
  const mathText = value => value.replace(/\\text\{[^}]*\}|[\p{Script=Han}]+/gu,
    part => part.startsWith('\\') ? part : '\\text{' + part + '}')
  return body.trimEnd().replace(/^# /, '## ').split('\n').map((line, i, lines) => {
    const delimiter = line.match(/^\s*(```+|~~~+)/)?.[1]
    if (fence) {
      if (delimiter?.startsWith(fence) && line.trim() === delimiter) fence = ''
      return line
    }
    if (delimiter) {
      fence = delimiter
      // 围栏后的中文说明在站点中原样显示，不能当作高亮语言名。
      const label = line.slice(line.indexOf(delimiter) + delimiter.length).trim()
      return /^\p{Script=Han}/u.test(label) ? label + '\n\n' + delimiter : line
    }
    // VuePress 为数字开头的标题锚点添加下划线。
    line = line.replace(/\]\(#(?=\d+-)/g, '](#_')
    // Markdown 教程中的未闭合公式示意按字面展示，防止跨行吞掉下一条公式。
    line = line.replace(/\$\\(?:sum|prod)[^$]*公式$/, value => '`' + value + '`')
    line = line.replace(/\u200B/g, '')
    if (displayMath || /^\s*\$\$/.test(line)) {
      if ((line.match(/\$\$/g)?.length ?? 0) % 2) displayMath = !displayMath
      return mathText(line)
    }
    line = line.replace(/\$[^$`\n]+\$/g, mathText)
    if (/^>.+/.test(line) && lines[i + 1]?.startsWith('>')) line += '<br>'
    // 单独一行的 HTML 图片后留空行，避免吞掉紧邻的代码围栏。
    if (/^!\[\[.*\]\]$/.test(line)) line += '\n'
    return line.replace(/`+[^`]*`+|\]\(([^)\n#]+\.md)(#[^)]*)?\)|!\[\[([^/\\|\]]+\.(?:jpg|png))(?:\|(\d+))?\]\]/gi, (original, link, hash, name, width) => {
      if (link && !/^(?:[a-z]+:|\/)/i.test(link)) {
        let target
        try { target = notes.get(resolve(dirname(file), decodeURIComponent(link))) }
        catch { return original }
        if (target) return '](/generated/' + target.destination + (hash ?? '') + ')'
      }
      if (!name) return original
      const bytes = readFileSync(resolve(dirname(file), 'picture', name))
      const path = 'assets/' + createHash('sha256').update(bytes).digest('hex').slice(0, 24) + extname(name)
      pending.set(path, bytes)
      return '<img src="' + (destination.startsWith('blog/') ? '../' : '../../') + path + '" alt=""' + (width ? ' width="' + width + '"' : '') + '>'
    })
  }).join('\n')
}

function scan(slug, dir, parent, stats) {
  const blog = slug === '@blog'
  const entries = readdirSync(resolve(source.root, dir), { withFileTypes: true })
    .filter(e => e.isDirectory() ? !['picture', '附件'].includes(e.name) && !excluded.has(dir + '/' + e.name)
      : e.isFile() && /\.md$/i.test(e.name))
    .sort(compare)
  const nodes = []
  for (const entry of entries) {
    const relative = dir + '/' + entry.name
    if (entry.isDirectory()) {
      stats.dirs++
      const children = scan(slug, relative, parent + '/' + entry.name, stats)
      if (!children.length) stats.emptyDirs++
      nodes.push({ title: entry.name, children })
      continue
    }
    const filename = entry.name.slice(0, -3)
    const file = resolve(source.root, relative)
    let body = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    const front = blog && body.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)
    const data = front ? load(front[1]) ?? {} : {}
    if (front) body = body.slice(front[0].length)
    else if (body.startsWith('---\n')) throw new Error(relative + ' 请检查已有元数据')
    const title = data.title || filename
    const info = statSync(file, { bigint: true })
    const identity = [info.dev, info.ino, info.birthtimeNs].join(':')
    let id = data.id ?? identities[identity] ?? previous.get(parent + '/' + title)
    if (id != null && (typeof id !== 'string' || !/^[a-z0-9_-]+$/i.test(id) || id === 'page'))
      throw new Error('请检查文章 ID ' + relative)
    if (!id) {
      do { id = randomBytes(4).toString('hex') } while (reserved.has(id))
    }
    if (assigned.has(id)) throw new Error('文章 ID 冲突 ' + id + ' ' + relative)
    if (owner.has(id) && owner.get(id) !== slug) throw new Error('跨领域移动需核对旧副本 ' + relative)
    if (blog && exclude.some(item => item.id === id)) continue
    assigned.add(id)
    reserved.add(id)
    files[identity] = id
    stats.notes++
    if (!body.trim()) stats.blank++
    const old = blog && oldPosts.get(id)
    const created = new Date(data.created ?? old?.created ?? Math.min(+info.birthtime, +info.mtime)).toISOString()
    const updated = new Date(data.updated ?? info.mtime).toISOString()
    const path = (blog ? '/blog/' : '/article/') + id + '/'
    const layout = blog ? { layout: 'BlogLayout' } : { layout: 'KnowledgeLayout', domain: slug }
    const meta = { title, permalink: path, ...layout, articleId: id, created, updated }
    const destination = (blog ? 'blog/' : 'knowledge/' + slug + '/') + id + '.md'
    notes.set(file, { meta, destination, body, keepTime: blog && !data.updated })
    if (!blog) nodes.push({ title, id, path })
    else if (!hidden.some(item => item.id === id || (item.dir && relative.startsWith(item.dir + '/'))))
      posts.push(meta)
  }
  return nodes
}

for (const { slug } of domains) {
  if (!/^[a-z0-9-]+$/.test(slug) || trees[slug] || !source.domains[slug]) throw new Error('请检查领域配置 ' + slug)
  const stats = { dirs: 0, emptyDirs: 0, notes: 0, blank: 0 }
  trees[slug] = scan(slug, source.domains[slug], slug, stats)
  console.log(slug, stats)
}
const stats = { dirs: 0, emptyDirs: 0, notes: 0, blank: 0 }
if (!excluded.has(blogRoot)) scan('@blog', blogRoot, '@blog', stats)
console.log('blog', stats)
for (const [path, id] of previous)
  if (!assigned.has(id)) throw new Error('已有笔记缺失，请核对后处理 ' + path)
// 所有文章的 ID 确定后再转换跨模块引用，由 VuePress 解析目标永久网址。
for (const [file, { meta, destination, body, keepTime }] of notes) {
  const content = convert(body, file, destination) + '\n'
  const old = oldPosts.get(meta.articleId)
  if (keepTime && old?.body === content) meta.updated = old.updated
  const fields = Object.entries(meta).map(([key, value]) => key + ': ' + JSON.stringify(value))
  pending.set(destination, ['---', ...fields, '---', content].join('\n'))
}
const index = posts.map(({ title, articleId: id, permalink: path, created, updated }) => ({ title, id, path, created, updated }))
index.sort((a, b) => b.created.localeCompare(a.created) || a.id.localeCompare(b.id))
pending.set('data/blog.json', JSON.stringify(index, null, 2) + '\n')
pending.set('data/trees.json', JSON.stringify(trees, null, 2) + '\n')
pending.set(cache, JSON.stringify(files, null, 2) + '\n')
let changed = 0
for (const [path, content] of pending) {
  const file = resolve(output, path)
  const current = read(file)
  if (typeof content === 'string' ? current?.toString().replace(/\r\n/g, '\n') === content : current?.equals(content)) continue
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
  changed++
}
console.log('写入文件数', changed)
