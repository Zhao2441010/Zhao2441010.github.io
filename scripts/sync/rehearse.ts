// 用真实的文件身份只读核对旧快照。副本的 inode 已改变，在隔离目录重建同一份映射。
import assert from 'node:assert/strict'
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { dump } from 'js-yaml'
import { imageConverter } from './assets.ts'
import { reconcile } from './migrate.ts'
import { generate } from './generator.ts'
import { scanSite } from './scanner.ts'
import { writePlan } from './writer.ts'

const base = resolve(import.meta.dirname, '../..')
const original = scanSite(base, { migration: true })
const ids = reconcile(original)
mkdirSync(join(base, '.sync'), { recursive: true })
const sandbox = mkdtempSync(join(base, '.sync/rehearsal-'))
const root = join(sandbox, 'notes')
console.log('隔离目录', sandbox)
for (const path of ['scripts', 'package.json', 'config/domains.json', 'docs']) {
  cpSync(join(base, path), join(sandbox, path), {
    recursive: true, filter: file => !/[\\/]\.vuepress[\\/](dist|\.temp|\.cache)$/.test(file),
  })
}
for (const folder of original.folders) mkdirSync(join(root, folder.dir), { recursive: true })
for (const rule of original.config.exclude)
  if ('dir' in rule) mkdirSync(join(root, rule.dir), { recursive: true })
for (const note of original.notes) {
  const file = join(root, note.relative)
  mkdirSync(dirname(file), { recursive: true })
  copyFileSync(note.file, file)
  // 当前旧快照的插图均来自同级 picture/，只带上正文引用的文件。
  const warnings: string[] = []
  const images = imageConverter(warnings)
  images.convert(note)
  assert.equal(warnings.length, 0, warnings.join('\n'))
  for (const { source } of images.assets.values()) {
    assert.equal(dirname(source), join(dirname(note.file), 'picture'), '请核对隔离预演的图片路径 ' + source)
    const target = join(dirname(file), 'picture', basename(source))
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(source, target)
  }
}
const config = structuredClone(original.config)
config.source.root = root
writeFileSync(join(sandbox, 'config/knowledge.yaml'), dump(config))
const isolated = scanSite(sandbox, { migration: true })
assert.equal(isolated.notes.length, ids.size)
const mapping = Object.fromEntries(isolated.notes.map(note => [note.identity, ids.get(note.relative)]))
mkdirSync(join(sandbox, '.sync'))
writeFileSync(join(sandbox, '.sync/files.json'), JSON.stringify(mapping))
const inherited = reconcile(isolated)
const plan = await generate(isolated, { inherited, ask: async () => assert.fail('身份未核实') })
assert.equal(plan.removed.length, 0)
assert.equal(plan.events.length, 0)
assert.equal(plan.obsolete.length, 0, '旧快照不应丢失文件：' + plan.obsolete.join(', '))
assert(plan.additions.every(({ note }) => note.file.startsWith(root)))
writePlan(plan)
const rerun = scanSite(sandbox)
const imageTags = (body: string) => body.match(/<img src="(?:\.\.\/)+assets\/[^"]+"[^>]*>/g) ?? []
for (const [id, [old]] of original.copies) {
  const [{ meta, body }] = rerun.copies.get(id)!
  assert.deepEqual(imageTags(body), imageTags(old.body), '插图或宽度变化 ' + id)
  for (const key of ['title', 'created', 'updated', 'permalink'] as const) assert.equal(meta[key], old.meta[key])
}
const repeat = await generate(rerun)
assert.equal(repeat.additions.length + repeat.changes.length + repeat.obsolete.length, 0)
const oldTree = JSON.parse(readFileSync(join(base, 'docs/generated/data/trees.json'), 'utf8'))
const newTree = JSON.parse(readFileSync(join(sandbox, 'docs/generated/data/trees.json'), 'utf8'))
assert.deepEqual(newTree, oldTree)
assert.deepEqual(original.notes.map(n => n.rawHash), scanSite(base, { migration: true }).notes.map(n => n.rawHash))
console.log('已核对插图与宽度、ID、网址、时间、可见树、真实原件哈希及二次零写入', sandbox)
