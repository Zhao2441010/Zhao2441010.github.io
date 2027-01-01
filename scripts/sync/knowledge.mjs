// 读取本机笔记生成站点快照。写入前核对已有 ID，源笔记不做任何改动。
import { randomBytes, createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { load } from 'js-yaml'
import domains from '../../config/domains.json' with { type: 'json' }

const base = resolve(import.meta.dirname, '../..')
const output = resolve(base, 'docs/generated')
const cache = resolve(base, '.sync/files.json')
const { source, exclude = [] } = load(readFileSync(resolve(base, 'config/knowledge.yaml'), 'utf8'))
const excluded = new Set(exclude.map(item => item.dir))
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
const owner = new Map([...previous].map(([path, id]) => [id, path.split('/')[0]]))
const reserved = new Set(owner.keys())

function compare(a, b) {
  const prefix = name => Number(name.match(/^\d+/)?.[0] ?? Infinity)
  return Number(a.isDirectory()) - Number(b.isDirectory())
    || prefix(a.name) - prefix(b.name) || collator.compare(a.name, b.name)
}

function convert(body, file) {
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
    return line.replace(/`+[^`]*`+|!\[\[([^/\\|\]]+\.(?:jpg|png))(?:\|(\d+))?\]\]/gi, (original, name, width) => {
      if (!name) return original
      const bytes = readFileSync(resolve(dirname(file), 'picture', name))
      const path = 'assets/' + createHash('sha256').update(bytes).digest('hex').slice(0, 24) + extname(name)
      pending.set(path, bytes)
      return '<img src="../../' + path + '" alt=""' + (width ? ' width="' + width + '"' : '') + '>'
    })
  }).join('\n')
}

function scan(slug, dir, parent, stats) {
  const entries = readdirSync(resolve(source.root, dir), { withFileTypes: true })
    .filter(e => e.isDirectory() ? !['picture', '附件'].includes(e.name) && !excluded.has(dir + '/' + e.name)
      : e.isFile() && /\.md$/i.test(e.name))
    .sort(compare)
  return entries.map(entry => {
    const relative = dir + '/' + entry.name
    if (entry.isDirectory()) {
      stats.dirs++
      const children = scan(slug, relative, parent + '/' + entry.name, stats)
      if (!children.length) stats.emptyDirs++
      return { title: entry.name, children }
    }
    const title = entry.name.slice(0, -3)
    const file = resolve(source.root, relative)
    const info = statSync(file, { bigint: true })
    const identity = [info.dev, info.ino, info.birthtimeNs].join(':')
    let id = identities[identity] ?? previous.get(parent + '/' + title)
    if (!id) {
      do { id = randomBytes(4).toString('hex') } while (reserved.has(id))
    }
    if (assigned.has(id)) throw new Error('文章 ID 冲突 ' + id + ' ' + relative)
    if (owner.has(id) && owner.get(id) !== slug) throw new Error('跨领域移动需核对旧副本 ' + relative)
    assigned.add(id)
    reserved.add(id)
    files[identity] = id
    const body = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    if (body.startsWith('---\n')) throw new Error(relative + ' 请检查已有元数据')
    stats.notes++
    if (!body.trim()) stats.blank++
    const created = new Date(Math.min(+info.birthtime, +info.mtime)).toISOString()
    const updated = info.mtime.toISOString()
    const path = '/article/' + id + '/'
    const meta = { title, permalink: path, layout: 'KnowledgeLayout', domain: slug, articleId: id, created, updated }
    const fields = Object.entries(meta).map(([key, value]) => key + ': ' + JSON.stringify(value))
    pending.set('knowledge/' + slug + '/' + id + '.md', ['---', ...fields, '---', convert(body, file), ''].join('\n'))
    return { title, id, path }
  })
}

for (const { slug } of domains) {
  if (!/^[a-z0-9-]+$/.test(slug) || trees[slug] || !source.domains[slug]) throw new Error('请检查领域配置 ' + slug)
  const stats = { dirs: 0, emptyDirs: 0, notes: 0, blank: 0 }
  trees[slug] = scan(slug, source.domains[slug], slug, stats)
  console.log(slug, stats)
}
for (const [path, id] of previous)
  if (!assigned.has(id)) throw new Error('已有笔记缺失，请核对后处理 ' + path)
pending.set('data/trees.json', JSON.stringify(trees, null, 2) + '\n')
pending.set(cache, JSON.stringify(files, null, 2) + '\n')
let changed = 0
for (const [path, content] of pending) {
  const file = resolve(output, path)
  if (read(file)?.equals(Buffer.from(content))) continue
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
  changed++
}
console.log('写入文件数', changed)
