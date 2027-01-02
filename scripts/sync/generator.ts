import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { lstatSync } from 'node:fs'
import { imageConverter } from './assets.ts'
import { blogDir, digest, historyFile, optional, route, section } from './scanner.ts'
import { validateHistory } from '../history.mjs'
import type { Ask, Asset, Copy, Entry, Link, Meta, Note, Plan, Scan, Tree } from './types.ts'

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0
const natural = new Intl.Collator('zh-CN', { numeric: true })
const prefix = (name: string) => Number(name.match(/^\d+/)?.[0] ?? Infinity)
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n'

export function requiresDelete(count: number, published: number) {
  return count >= 20 || (count >= 5 && count * 5 >= published)
}

function destination(note: Note, id: string) {
  return (note.domain ? 'knowledge/' + note.domain : 'blog') + '/' + id + '.md'
}

function previous(scan: Scan, id: string, note: Note) {
  const copies = scan.copies.get(id) ?? []
  const target = copies.find(c => c.path === destination(note, id))
  const current = scan.history.articles[id]?.current
  const old = copies.filter(c => section(c.meta.domain) === current)
  assert(copies.length <= 1 || target && copies.length === 2 && old.length, '无法核实多份副本 ' + id)
  // 失败重跑时优先复用已写好的目标副本，避免再次刷新展示时间。
  return target ?? old[0] ?? copies[0]
}

async function identities(plan: Plan, ask?: Ask, inherited?: Map<string, string>) {
  const { scan } = plan
  const table = Object.entries(scan.history.articles)
  const known = new Map(table)
  const assigned = new Map<Note, string>()
  const claimed = new Set<string>()
  for (const note of scan.notes) {
    const id = note.id ?? inherited?.get(note.relative)
    if (id) {
      assert(!claimed.has(id), '重复 ID ' + id)
      assigned.set(note, id)
      claimed.add(id)
    }
  }
  const excluded = new Set(scan.config.exclude.flatMap(rule => 'id' in rule ? [rule.id] : []))
  const lost = table.filter(([id, e]) => e.current && !claimed.has(id) && !excluded.has(id)).map(([id]) => id)
  const reserved = new Set([...known.keys(), ...claimed, ...excluded, ...scan.copies.keys()].map(id => id.toLowerCase()))
  for (const [id, copies] of scan.copies) {
    const entry = known.get(id)
    if (!entry) {
      // 新文章写入后历史表尚未落盘，必须有唯一同源证据才能继续。
      const note = scan.notes.find(n => assigned.get(n) === id)
      assert(note && copies.length === 1 && copies[0].meta.bodyHash === note.bodyHash
        && copies[0].meta.title === note.title, '历史表缺少副本身份 ' + id)
    }
    if (entry?.current)
      assert(copies.some(c => section(c.meta.domain) === entry.current), '历史当前模块与副本矛盾 ' + id)
    assert(copies.every(copy => entry?.modules.includes(section(copy.meta.domain))
      || scan.notes.some(note => assigned.get(note) === id && destination(note, id) === copy.path)),
    '历史与副本模块冲突 ' + id)
  }
  function clue(id: string) {
    const meta = scan.copies.get(id)?.[0].meta
    return [id, meta?.domain ?? known.get(id)?.current, meta?.title, meta?.bodyHash].filter(Boolean).join(' ')
  }
  async function confirm(question: string) {
    if (!ask) plan.questions.push(question)
    else assert(await ask(question + '\n1 确认，其他输入取消 > ') === '1', '已取消')
  }
  let temporary = 0
  for (const note of scan.notes) {
    let id = assigned.get(note)
    if (id) {
      const entry = known.get(id)
      if (entry?.current === null) await confirm('确认原文恢复 ' + id + ' ' + note.relative)
      const old = scan.copies.get(id)?.[0].meta
      if (old && old.title !== note.title && old.bodyHash !== note.bodyHash) {
        const matches = [...scan.copies].filter(([other, copies]) => other !== id
          && copies.some(c => c.meta.title === note.title && c.meta.bodyHash === note.bodyHash))
        if (matches.length) await confirm('疑似换号 ' + note.relative + '，确认仍使用 ' + id
          + '\n匹配旧文\n' + matches.map(([key]) => clue(key)).join('\n'))
      }
      if (!entry && lost.length)
        await confirm('疑似换号，确认作为独立新文沿用 ' + id + ' ' + note.relative + '\n消失的 ID\n' + lost.map(clue).join('\n'))
    }
    else {
      if (lost.length) {
        const prompt = '待核实 ' + note.relative + ' ' + note.bodyHash + '\n'
          + lost.map((key, i) => (i + 1) + ' 补回 ' + clue(key)).join('\n') + '\n0 新文，其他输入取消'
        if (!ask) plan.questions.push(prompt)
        else {
          const answer = await ask(prompt + ' > ')
          assert(/^(0|[1-9]\d*)$/.test(answer) && +answer <= lost.length, '已取消')
          if (+answer) id = lost.splice(+answer - 1, 1)[0]
        }
      }
      if (!id && !ask) {
        do { id = 'NEW-' + String(++temporary).padStart(3, '0') } while (reserved.has(id.toLowerCase()))
      }
      if (!id) {
        do { id = randomBytes(8).toString('hex') } while (reserved.has(id))
        reserved.add(id)
      }
      assigned.set(note, id)
    }
    if (!note.id) plan.additions.push({ note, id })
  }
  return assigned
}

function metadata(note: Note, id: string, old: Copy | undefined, now: string, plan: Plan): Meta {
  const before = old?.meta
  const changes: string[] = []
  const table = plan.scan.history.articles
  const entry = Object.hasOwn(table, id) ? table[id] : undefined
  const renamed = before && before.title !== note.title
  const edited = before?.bodyHash && before.bodyHash !== note.bodyHash
  const moved = old && (old.path !== destination(note, id)
    || before?.parents && JSON.stringify(before.parents) !== JSON.stringify(note.parents))
  if (!entry) changes.push('新增')
  else if (!entry.current) changes.push('恢复')
  if (renamed) changes.push('改名')
  if (edited) changes.push('正文修改')
  if (moved) changes.push('移动')
  if (changes.length) plan.events.push(changes.join('、') + ' ' + id + ' ' + note.relative)
  let updated = before?.updated ?? note.updated
  if (renamed) updated = now
  else if (edited) updated = note.mtime > Date.parse(updated) ? new Date(note.mtime).toISOString() : now
  const layout = note.domain ? { layout: 'KnowledgeLayout', domain: note.domain, parents: note.parents }
    : { layout: 'BlogLayout' }
  return { title: note.title, permalink: route(id, note.domain), ...layout, articleId: id,
    created: before?.created ?? note.created, updated, bodyHash: note.bodyHash }
}

function navigation(scan: Scan, visible: Map<string, Link[]>, warnings: string[]) {
  const ranks = new Map<string, number>()
  for (const { parent, ids } of scan.config.order) {
    const group = visible.get(parent) ?? []
    const matches = ids.map(id => group.find(link => link.id === id))
    const first = matches.find(item => item)
    if (parent === blogDir || parent.startsWith(blogDir + '/') || !first
      || matches.some(item => item && prefix(item.title) !== prefix(first.title))
      || new Set(ids).size !== ids.length || ids.some(id => ranks.has(id))) {
      warnings.push('忽略失效或跨组排序 ' + parent + ' ' + ids.join(' '))
      continue
    }
    matches.forEach((item, i) => {
      if (item) ranks.set(item.id, i)
      else warnings.push('失效排序 ' + parent + ' ' + ids[i])
    })
  }
  const groups = new Map<string, Tree>()
  for (const { domain, dir, parents, hidden } of scan.folders) {
    if (!domain || hidden) continue
    const children: Tree = [...visible.get(dir) ?? []]
    groups.set(dir, children)
    if (parents.length) groups.get(dir.slice(0, dir.lastIndexOf('/')))!.push({ title: parents.at(-1)!, children })
  }
  const rank = (node: Tree[number]) => 'id' in node ? ranks.get(node.id) ?? Infinity : Infinity
  for (const nodes of groups.values()) nodes.sort((a, b) =>
    Number('children' in a) - Number('children' in b) || prefix(a.title) - prefix(b.title)
    || rank(a) - rank(b) || natural.compare(a.title, b.title) || compare(a.title, b.title))
  return Object.fromEntries(Object.entries(scan.config.source.domains).map(([slug, path]) => [slug, groups.get(path) ?? []]))
}

export async function generate(scan: Scan, options: { ask?: Ask, now?: string, inherited?: Map<string, string> } = {}) {
  const now = options.now ?? new Date().toISOString()
  const plan: Plan = { scan, preview: !options.ask, additions: [], changes: [], obsolete: [], events: [], questions: [],
    warnings: [...scan.warnings], removed: [], published: 0 }
  const ids = await identities(plan, options.ask, options.inherited)
  const history = new Map<string, Entry>()
  const active = new Set(ids.values())
  for (const [id, entry] of Object.entries(scan.history.articles)) {
    if (entry.current) {
      plan.published++
      if (!active.has(id)) {
        plan.removed.push(id)
        plan.events.push('撤下 ' + id + ' ' + (scan.copies.get(id)?.[0].meta.title ?? entry.current))
      }
    }
    history.set(id, { current: null, modules: [...entry.modules] })
  }
  for (const rule of scan.config.hidden)
    if ('id' in rule && !active.has(rule.id)) plan.warnings.push('失效隐藏 ID ' + rule.id)
  const images = imageConverter(plan.warnings, !!options.inherited)
  const visible = new Map<string, Link[]>()
  const posts: (Link & { created: string, updated: string })[] = []
  const expected = new Map<string, string | Asset>()
  for (const [note, id] of ids) {
    const meta = metadata(note, id, previous(scan, id, note), now, plan)
    const current = section(note.domain)
    const entry = history.get(id) ?? { current, modules: [] }
    if (!entry.modules.includes(current)) entry.modules.push(current)
    entry.current = current
    history.set(id, entry)
    if (!note.hidden && !scan.config.hidden.some(rule => 'id' in rule && rule.id === id)) {
      const link = { id, title: meta.title, path: meta.permalink }
      if (note.domain) {
        const group = visible.get(note.dir) ?? []
        group.push(link)
        visible.set(note.dir, group)
      }
      else posts.push({ ...link, created: meta.created, updated: meta.updated })
    }
    const fields = Object.entries(meta).map(([key, value]) => key + ': ' + JSON.stringify(value))
    expected.set(destination(note, id), ['---', ...fields, '---', images.convert(note)].join('\n'))
  }
  posts.sort((a, b) => Date.parse(b.created) - Date.parse(a.created) || compare(a.id, b.id))
  expected.set('data/trees.json', json(navigation(scan, visible, plan.warnings)))
  expected.set('data/blog.json', json(posts))
  const merged = { version: 1, articles: Object.fromEntries([...history].sort(([a], [b]) => compare(a, b))) }
  validateHistory(merged)
  expected.set(historyFile, json(merged))
  for (const [path, data] of [...images.assets, ...expected] as [string, string | Asset][]) {
    const before = scan.actual.get(path)
    if (before === (typeof data === 'string' ? digest(data) : data.hash)) continue
    if (!before) assert(!optional(() => lstatSync(join(scan.output, path))), '目标有未受管文件 ' + path)
    else assert(typeof data === 'string', '同名图片内容冲突 ' + path)
    plan.changes.push({ path, before, data })
  }
  plan.obsolete = [...scan.actual.keys()].filter(path => !expected.has(path) && !images.assets.has(path))
  return plan
}
