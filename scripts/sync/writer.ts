import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { decode, digest, historyFile, optional, plain, split } from './scanner.ts'
import type { Note, Plan } from './types.ts'

function verify(path: string, expected?: string) {
  const current = optional(() => {
    assert(plain(path).isFile(), '不是普通文件 ' + path)
    return readFileSync(path)
  })
  assert((current && digest(current)) === expected, '扫描后文件发生变化 ' + path)
  return current
}

function safeDirectory(root: string, dir: string) {
  let current = root
  for (const part of relative(root, dir).split(sep).filter(Boolean)) {
    assert(part !== '..', '目录越界 ' + dir)
    current = join(current, part)
    if (!optional(() => plain(current))) mkdirSync(current)
    assert(plain(current).isDirectory(), '目录异常 ' + current)
  }
}

function replace(path: string, data: Buffer | string, expected?: string) {
  const temp = join(dirname(path), '.sync-' + randomUUID() + '.tmp')
  writeFileSync(temp, data, { flag: 'wx', flush: true })
  try {
    verify(temp, digest(data))
    verify(path, expected)
    renameSync(temp, path)
  }
  finally { optional(() => unlinkSync(temp)) }
}

export function insertId(note: Note, bytes: Buffer, id: string) {
  const raw = decode(bytes)
  const bom = raw.startsWith('\uFEFF') ? '\uFEFF' : ''
  const text = raw.slice(bom.length)
  const { insert, meta, body } = split(raw, note.file)
  const nl = text.match(/\r\n?|\n/)?.[0] ?? '\n'
  const field = 'id: ' + JSON.stringify(id) + nl
  const output = bom + (insert ? text.slice(0, insert) + field + text.slice(insert)
    : '---' + nl + field + '---' + nl + text)
  const after = split(output, note.file)
  assert(!Object.hasOwn(meta, 'id') && isDeepStrictEqual({ ...after.meta }, { ...meta, id }) && after.body === body,
    '无法无损补写 ID ' + note.file)
  return output
}

const backupPattern = /^\d{13}-[a-f0-9-]{36}$/
function pruneBackups(root: string) {
  // 仅轮换本程序按批次创建的备份。
  const runs = readdirSync(root).filter(name => backupPattern.test(name)).sort()
  function remove(dir: string) {
    assert(plain(dir).isDirectory(), '备份目录异常 ' + dir)
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name)
      if (entry.isDirectory()) remove(file)
      else {
        assert(entry.isFile() && /\.md$/i.test(entry.name), '保留未知备份 ' + file)
        unlinkSync(file)
      }
    }
    rmdirSync(dir)
  }
  for (const name of runs.slice(0, -3)) remove(join(root, name))
}

export function writePlan(plan: Plan) {
  const { scan, additions, changes, obsolete } = plan
  assert(!plan.preview, '预演计划不可写入')
  assert(!plan.questions.length, '仍有待确认事项')
  if (!additions.length && !changes.length && !obsolete.length) return
  const local = join(scan.base, '.sync')
  safeDirectory(scan.base, local)
  const lock = join(local, 'writing.lock')
  writeFileSync(lock, String(process.pid), { flag: 'wx' })
  const backups = join(local, 'backups')
  const run = join(backups, Date.now() + '-' + randomUUID())
  let step = '复核输入'
  try {
    const registry = join(scan.output, historyFile)
    verify(registry, scan.actual.get(historyFile))
    for (const note of scan.notes) verify(note.file, note.rawHash)
    const prepared = additions.map(({ note, id }) => {
      step = '校验补写 ' + note.file
      const bytes = verify(note.file, note.rawHash)!
      return { note, data: insertId(note, bytes, id) }
    })
    for (const { note, data } of prepared) {
      step = '备份 ' + note.file
      const file = join(run, note.relative)
      safeDirectory(local, dirname(file))
      writeFileSync(file, verify(note.file, note.rawHash)!, { flag: 'wx', flush: true })
      verify(file, note.rawHash)
      step = '补写 ID ' + note.file
      replace(note.file, data, note.rawHash)
    }
    for (const { path, data, before } of changes) {
      if (path === historyFile) continue
      const file = join(scan.output, path)
      step = '写入 ' + file
      safeDirectory(scan.base, dirname(file))
      if (typeof data === 'string') replace(file, data, before)
      else {
        step = '复核图片 ' + data.source
        const bytes = readFileSync(data.source)
        assert(bytes.length === data.size && digest(bytes) === data.hash, '图片已变化')
        step = '写入图片 ' + file
        replace(file, bytes, before)
      }
    }
    step = '更新 ' + registry
    const update = changes.find(c => c.path === historyFile)
    if (update) {
      assert(typeof update.data === 'string')
      safeDirectory(scan.base, dirname(registry))
      replace(registry, update.data, update.before)
    }
    verify(registry, update ? digest(update.data as string) : scan.actual.get(historyFile))
    for (const path of obsolete) {
      assert(path !== historyFile && scan.actual.has(path))
      const file = join(scan.output, path)
      step = '清理 ' + file
      safeDirectory(scan.base, dirname(file))
      verify(file, scan.actual.get(path))
      unlinkSync(file)
    }
    step = '轮换备份 ' + backups
    if (prepared.length) pruneBackups(backups)
  }
  catch (error) { throw new Error(step + ' 失败，禁止发布，核对后重跑\n' + error) }
  finally { unlinkSync(lock) }
}
