import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { closeSync, lstatSync, openSync, readFileSync, readSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { load } from 'js-yaml'
import { parseHistory, validId } from '../history.mjs'
import type { Config, Folder, History, Meta, Rule, Scan } from './types.ts'

export const historyFile = 'data/history.json'
export const digest = (data: Buffer | string) => createHash('sha256').update(data).digest('hex')
export const blogDir = 'My/思考与分享'
export const decode = (bytes: Buffer) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
export const section = (domain?: string) => domain ? 'knowledge' : 'blog'
export const route = (id: string, domain?: string) => (domain ? '/article/' : '/blog/') + id + '/'
const read = (file: string) => decode(readFileSync(file)).replace(/^\uFEFF/, '')
const within = (parent: string, path: string) => {
  const rel = relative(parent, path)
  return !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep)
}
export function optional<T>(fn: () => T) {
  try { return fn() }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error }
}
export function plain(file: string) {
  const info = lstatSync(file)
  assert(!info.isSymbolicLink(), '不能确认链接归属 ' + file)
  return info
}

function object(value: unknown, name: string, keys?: string[]): asserts value is Record<string, unknown> {
  assert(value && typeof value === 'object' && !Array.isArray(value), '需要对象 ' + name)
  if (keys) for (const key of Object.keys(value)) assert(keys.includes(key), '未知配置 ' + name + '.' + key)
}

function directory(value: unknown): asserts value is string {
  assert(typeof value === 'string' && !/[\\:\0]/.test(value)
    && value.split('/').every(part => part && part !== '.' && part !== '..'), '无效相对目录 ' + value)
}

function configuration(base: string): Config {
  const raw = load(read(join(base, 'config/knowledge.yaml')))
  object(raw, '配置', ['source', 'exclude', 'hidden', 'order'])
  object(raw.source, 'source', ['root', 'domains'])
  const { root, domains } = raw.source
  assert(typeof root === 'string' && isAbsolute(root), '需要笔记库绝对路径')
  object(domains, 'domains')
  const list = JSON.parse(read(join(base, 'config/domains.json')))
  assert(Array.isArray(list), '领域列表无效')
  const sources: Record<string, string> = Object.create(null)
  const paths = [blogDir]
  for (const item of list) {
    object(item, '领域', ['slug', 'name', 'panorama'])
    const { slug, name, panorama } = item
    assert(typeof slug === 'string' && /^[a-z0-9-]+$/.test(slug) && !sources[slug]
      && typeof name === 'string' && name.trim() && (panorama === undefined || typeof panorama === 'string'),
    '领域设置无效 ' + slug)
    const path: unknown = domains[slug]
    directory(path)
    assert(!paths.some(p => within(resolve(root, p), resolve(root, path))
      || within(resolve(root, path), resolve(root, p))), '来源重叠 ' + path)
    paths.push(path)
    sources[slug] = path
  }
  assert(Object.keys(domains).length === list.length, '本机映射与公开领域不一致')
  const rules = (key: string): Rule[] => {
    const items = raw[key] === undefined ? [] : raw[key]
    assert(Array.isArray(items), key + ' 需要列表')
    return items.map(item => {
      object(item, key, ['id', 'dir'])
      assert(Object.keys(item).length === 1, key + ' 需要 id 或 dir')
      if ('dir' in item) {
        directory(item.dir)
        assert(paths.some(p => item.dir === p || String(item.dir).startsWith(p + '/')), '目录不在来源内 ' + item.dir)
        return { dir: item.dir }
      }
      assert(validId(item.id), key + ' 无效 ID ' + item.id)
      return { id: item.id }
    })
  }
  const order = raw.order === undefined ? [] : raw.order
  assert(Array.isArray(order), 'order 需要列表')
  for (const item of order) {
    object(item, 'order', ['parent', 'ids'])
    directory(item.parent)
    assert(Array.isArray(item.ids) && item.ids.every(validId), '排序 ID 无效 ' + item.parent)
  }
  return { source: { root: realpathSync(root), domains: sources }, order, exclude: rules('exclude'), hidden: rules('hidden') }
}

export function split(text: string, file: string) {
  const content = text.replace(/^\uFEFF/, '')
  const start = /^---[ \t]*(?:\r\n?|\n|$)/.exec(content)
  if (!start) return { meta: {} as Record<string, unknown>, body: content, line: 1, insert: 0 }
  const rest = content.slice(start[0].length)
  const end = /^---[ \t]*(?:\r\n?|\n|$)/m.exec(rest)
  assert(end, '未闭合 Frontmatter ' + file)
  const header = rest.slice(0, end.index)
  let meta
  try { meta = load(header) ?? {} }
  catch (e) { throw new Error(file + ' YAML 解析失败 ' + e) }
  object(meta, file)
  return { meta, body: rest.slice(end.index + end[0].length),
    line: header.split(/\r\n?|\n/).length + 2, insert: start[0].length }
}

// 有 ID 排除规则时，只解析文件头。被排除笔记的正文不解码、不参与哈希或图片扫描。
function headerId(file: string) {
  const fd = openSync(file, 'r')
  const block = Buffer.alloc(2048)
  let prefix = ''
  try {
    for (;;) {
      const n = readSync(fd, block)
      prefix += block.toString('latin1', 0, n)
      if (!/^(?:\xEF\xBB\xBF)?---[ \t]*(?:\r\n?|\n|$)/.test(prefix)) return
      const end = /(?:\r\n?|\n)---[ \t]*(?:\r\n?|\n)/.exec(prefix)
      if (end || !n) {
        const bytes = Buffer.from(end ? prefix.slice(0, end.index + end[0].length) : prefix, 'latin1')
        return split(decode(bytes), file).meta.id
      }
    }
  }
  finally { closeSync(fd) }
}

export function time(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:[Tt ].*)?$/.test(value)) return
  const stamp = Date.parse(value)
  if (Number.isFinite(stamp) && new Date(value.slice(0, 10) + 'T00:00:00Z').toJSON()?.startsWith(value.slice(0, 10)))
    return new Date(stamp).toISOString()
}

function inventory(scan: Scan, migration: boolean) {
  const { output, actual, copies, warnings } = scan
  plain(join(scan.base, 'docs'))
  plain(output)
  if (!migration) {
    assert(optional(() => plain(join(output, historyFile)))?.isFile(),
      '缺少 history.json，请从 Git 恢复。旧快照首次接管请运行 pnpm exec tsx --no-cache scripts/sync/migrate.ts --check')
  }
  function walk(dir: string) {
    const root = join(output, dir)
    assert(plain(root).isDirectory(), '产物目录无效 ' + root)
    for (const entry of readdirSync(root, { withFileTypes: true })) {
      const path = dir ? dir + '/' + entry.name : entry.name
      const file = join(output, path)
      if (entry.isDirectory()) { walk(path); continue }
      assert(entry.isFile(), '无法核实产物 ' + file)
      const match = /^(?:knowledge\/([a-z0-9-]+)|blog)\/([\w-]+)\.md$/.exec(path)
      if (!match && !/^data\/(trees|blog|history)\.json$/.test(path)
        && !/^assets\/[a-f0-9]{24}\.(?:png|jpe?g|gif|webp|avif)$/.test(path)) {
        warnings.push('保留未知文件 ' + path)
        continue
      }
      const bytes = readFileSync(file)
      const hash = digest(bytes)
      if (path.startsWith('assets/') && !path.startsWith('assets/' + hash.slice(0, 24))) {
        warnings.push('图片与文件名不符，保留 ' + path)
        continue
      }
      if (match) {
        const [, domain, id] = match
        const { meta, body } = split(decode(bytes), path)
        if (meta.articleId === undefined) { warnings.push('保留未知文件 ' + path); continue }
        assert(validId(id) && meta.articleId === id && meta.domain === domain
          && meta.permalink === route(id, domain) && typeof meta.title === 'string'
          && time(meta.created) && time(meta.updated)
          && (migration && meta.bodyHash === undefined || typeof meta.bodyHash === 'string'
            && /^[a-f0-9]{64}$/.test(meta.bodyHash)), '副本身份、时间或哈希异常 ' + path)
        const same = copies.get(id) ?? []
        same.push({ meta: meta as Meta, body, path })
        copies.set(id, same)
      }
      actual.set(path, hash)
    }
  }
  walk('')
  if (migration) assert(!actual.has(historyFile), '历史表已存在，禁止重新迁移')
  else {
    assert(actual.has(historyFile), '缺少 history.json，请从 Git 恢复。首次接管请先核对迁移预演')
    const data = readFileSync(join(output, historyFile))
    assert(digest(data) === actual.get(historyFile), '扫描期间历史表变化')
    scan.history = parseHistory(decode(data))
  }
}

export function scanSite(base: string, options: { force?: boolean, migration?: boolean } = {}): Scan {
  const config = configuration(base)
  const { source: { root, domains }, exclude, hidden } = config
  const output = join(base, 'docs/generated')
  const history: History = { version: 1, articles: Object.create(null) }
  const scan: Scan = { base, output, config, notes: [], folders: [], copies: new Map(),
    actual: new Map(), history, warnings: [] }
  inventory(scan, !!options.migration)
  readdirSync(root)
  const sources = [...Object.entries(domains), [undefined, blogDir] as const]
  const missing: string[] = []
  for (const [, dir] of sources) {
    const path = join(root, dir)
    assert(!within(output, path) && !within(path, output), '来源与站点重叠 ' + dir)
    let current = root
    for (const part of dir.split('/')) {
      current = join(current, part)
      const info = optional(() => plain(current))
      if (!info) { missing.push(dir); break }
      assert(info.isDirectory(), '来源不是目录 ' + current)
    }
  }
  if (missing.length) {
    assert(options.force && missing.length === 1, '来源根缺失 ' + missing.join('、'))
    scan.warnings.push('强制撤下缺失来源 ' + missing[0])
  }
  for (const rule of [...exclude, ...hidden]) {
    if ('dir' in rule) {
      let parent = root
      for (const part of rule.dir.split('/')) {
        assert(readdirSync(parent).includes(part) && plain(join(parent, part)).isDirectory(),
          '失效的隐藏或排除目录 ' + rule.dir)
        parent = join(parent, part)
      }
    }
  }
  const seen = new Map<string, string[]>()
  const excludedIds = new Set(exclude.flatMap(rule => 'id' in rule ? [rule.id] : []))
  function remember(id: string, path: string) {
    const key = id.toLowerCase()
    seen.set(key, [...seen.get(key) ?? [], path])
  }
  function walk(folder: Folder) {
    const { dir, domain, parents } = folder
    if (exclude.some(r => 'dir' in r && r.dir === dir)) return
    folder.hidden ||= hidden.some(r => 'dir' in r && r.dir === dir)
    scan.folders.push(folder)
    const entries = readdirSync(join(root, dir), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)
    for (const entry of entries) {
      const path = dir + '/' + entry.name
      const file = join(root, path)
      assert(!entry.isSymbolicLink(), '来源有链接，无法确认扫描完整性 ' + path)
      if (entry.isDirectory()) {
        if (!['picture', '附件'].includes(entry.name))
          walk({ dir: path, domain, parents: [...parents, entry.name], hidden: folder.hidden })
        continue
      }
      if (!/\.md$/i.test(entry.name)) continue
      assert(entry.name.length > 3, '文章文件名为空 ' + file)
      assert(entry.isFile(), '无法读取笔记 ' + file)
      if (excludedIds.size) {
        const id = headerId(file)
        if (typeof id === 'string' && excludedIds.has(id)) {
          remember(id, path)
          continue
        }
      }
      const info = statSync(file, { bigint: true })
      const bytes = readFileSync(file)
      const { meta, body, line } = split(decode(bytes), file)
      const id = meta.id
      assert(id === undefined || validId(id), '无效 ID ' + file)
      if (id) {
        remember(id, path)
        if (excludedIds.has(id)) continue
      }
      const mtime = Number(info.mtimeMs)
      scan.notes.push({ ...folder, file, relative: path, title: entry.name.slice(0, -3), id, mtime,
        identity: [info.dev, info.ino, info.birthtimeNs].join(':'), line, rawHash: digest(bytes),
        created: time(meta.created) ?? new Date(Math.min(Number(info.birthtimeMs), mtime)).toISOString(),
        updated: time(meta.updated) ?? new Date(mtime).toISOString(),
        body, bodyHash: digest(body.replace(/\r\n?/g, '\n')) })
    }
  }
  for (const [domain, dir] of sources)
    if (!missing.includes(dir)) walk({ domain, dir, parents: [], hidden: false })
  const conflicts = [...seen].filter(([, paths]) => paths.length > 1)
  assert(!conflicts.length, '重复 ID\n' + conflicts.map(([id, paths]) => id + ' ' + paths.join('、')).join('\n'))
  return scan
}
