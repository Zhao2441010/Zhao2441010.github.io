// 仅用于接管旧快照。旧脚本在导入时就会写文件，此处独立读取证据。
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { fail, run } from './index.ts'
import { scanSite, section } from './scanner.ts'
import type { Scan, Tree } from './types.ts'

export function reconcile(scan: Scan) {
  const read = (path: string) => JSON.parse(readFileSync(join(scan.base, path), 'utf8'))
  const identities = scan.notes.every(note => note.id) ? {} : read('.sync/files.json')
  const trees: Record<string, Tree> = read('docs/generated/data/trees.json')
  const visible = new Map<string, string>()
  function remember(nodes: Tree, path: string) {
    for (const item of nodes) {
      const key = path + '/' + item.title
      if ('children' in item) remember(item.children, key)
      else {
        assert(!visible.has(item.id), '重复目录 ID ' + item.id)
        visible.set(item.id, key)
      }
    }
  }
  for (const [slug, nodes] of Object.entries(trees)) remember(nodes, slug)
  remember(read('docs/generated/data/blog.json'), '@blog')
  const ids = new Map<string, string>()
  const errors: string[] = []
  assert([...scan.copies.values()].some(group => group.some(copy => !copy.meta.bodyHash)),
    '所有副本均已迁移，禁止重建历史表。请核对中断状态或从 Git 恢复')
  let blogs = 0
  let images = 0
  for (const [id, copies] of scan.copies) {
    const [{ meta, body }] = copies
    assert(copies.length === 1 && /^[a-f0-9]{8}$/.test(id), '旧副本异常 ' + id)
    const current = section(meta.domain)
    if (current === 'blog') blogs++
    scan.history.articles[id] = { current, modules: [current] }
    for (const match of body.matchAll(/<img src="(?:\.\.\/)+assets\/([^"]+)"/g)) {
      images++
      console.log('原插图', id, match[1])
    }
  }
  assert(scan.copies.size === 68 && blogs === 2, '首次迁移须有 66 篇知识库和 2 篇博客')
  const matched = new Set<string>()
  for (const note of scan.notes) {
    const cached = identities[note.identity]
    const id = note.id ?? cached
    const old = scan.copies.get(id)?.[0].meta
    const key = [note.domain ?? '@blog', ...(note.domain ? note.parents : []), note.title].join('/')
    if (!old || matched.has(id) || cached && cached !== id || old.domain !== note.domain
      || !note.id && Object.values(identities).filter(value => value === id).length !== 1
      || old.title !== note.title || visible.has(id) && visible.get(id) !== key) {
      errors.push('身份未对齐 ' + note.relative + ' ' + (id ?? '无文件身份记录'))
      continue
    }
    ids.set(note.relative, id)
    matched.add(id)
  }
  for (const id of new Set([...scan.copies.keys(), ...visible.keys(), ...Object.values(identities)]))
    if (typeof id !== 'string' || !matched.has(id)) errors.push('未匹配旧 ID ' + id)
  assert(!errors.length, errors.join('\n'))
  console.log('旧 ID 对齐', ids.size, '篇，原插图', images, '处')
  return ids
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const args = process.argv.slice(2)
    assert(args.length <= 1 && (!args.length || ['--check', '--apply'].includes(args[0])), '仅支持 --check 或 --apply')
    const scan = scanSite(resolve(import.meta.dirname, '../..'), { migration: true })
    await run(scan, !args.includes('--apply'), reconcile(scan))
  }
  catch (e) { fail(e) }
}
