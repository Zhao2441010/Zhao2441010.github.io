import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { historicalRoute } from '../../docs/.vuepress/theme/history.ts'
import { syncedMarkdown } from '../../docs/.vuepress/syncedMarkdown.ts'
import { generate, requiresDelete } from './generator.ts'
import { execute } from './index.ts'
import { blogDir, digest, scanSite, split } from './scanner.ts'
import { writePlan } from './writer.ts'

const yes = async () => '1'
const never = async (): Promise<string> => assert.fail('未预期的确认')
const header = (id: string) => '---\nid: "' + id + '"\n---\n'
const history = 'docs/generated/data/history.json'
function fixture(t: TestContext) {
  const base = mkdtempSync(join(tmpdir(), 'knowledge-sync-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const path = (file: string) => join(base, file)
  const read = (file: string) => readFileSync(path(file), 'utf8')
  function put(file: string, data: string | object) {
    mkdirSync(dirname(path(file)), { recursive: true })
    writeFileSync(path(file), typeof data === 'string' ? data : JSON.stringify(data))
  }
  function config(extra = {}) {
    put('config/knowledge.yaml', { source: { root: path('notes'), domains: { one: 'A', two: 'B' } }, ...extra })
  }
  const note = (file: string, data: string) => put('notes/' + file, data)
  const move = (a: string, b: string) => renameSync(path('notes/' + a), path('notes/' + b))
  const scan = (force = false) => scanSite(base, { force })
  const sync = async (ask = never, now?: string) => {
    const plan = await generate(scan(), { ask, now })
    await execute(plan, ask)
    return plan
  }
  put('config/domains.json', [{ slug: 'one', name: '甲' }, { slug: 'two', name: '乙' }])
  put(history, { version: 1, articles: {} })
  config()
  for (const name of ['A', 'B', blogDir]) mkdirSync(path('notes/' + name), { recursive: true })
  return { path, read, put, config, note, move, scan, sync }
}

test('预演零写入，保留 BOM、换行、元数据和正文，重复同步不改时间', async t => {
  const f = fixture(t)
  const text = '\uFEFF---\r\ntitle: 保留\r\ncreated: "2026-02-03T11:00:00+08:00"\r\n---\r\n \r\n  正文 \r\n'
  f.note('A/笔记.md', text)
  f.note('A/空.md', '')
  f.note('A/原文.md', header('12345678') + '正文')
  const preview = await generate(f.scan())
  assert.throws(() => writePlan(preview), /预演/)
  assert.deepEqual(preview.additions.map(x => x.id), ['NEW-001', 'NEW-002'])
  assert.equal(f.read('notes/A/笔记.md'), text)
  assert(!existsSync(f.path('.sync')))
  const { additions } = await f.sync()
  const id = additions.find(x => x.note.title === '笔记')!.id
  assert.match(id, /^[a-f0-9]{16}$/)
  assert.equal(f.read('notes/A/笔记.md').replace('id: "' + id + '"\r\n', ''), text)
  const run = readdirSync(f.path('.sync/backups'))[0]
  assert.equal(f.read('.sync/backups/' + run + '/A/笔记.md'), text)
  assert(!existsSync(f.path('.sync/backups/' + run + '/A/原文.md')))
  const meta = f.scan().copies.get(id)![0].meta
  assert.equal(meta.title, '笔记')
  assert.equal(meta.created, '2026-02-03T03:00:00.000Z')
  assert.equal(meta.bodyHash, digest(' \n  正文 \n'))
  const before = statSync(f.path(history)).mtimeMs
  const repeat = await f.sync()
  assert.equal(repeat.additions.length + repeat.changes.length + repeat.obsolete.length, 0)
  assert.equal(statSync(f.path(history)).mtimeMs, before)
})

test('只移动保留时间，改名和正文修改刷新，跨模块往返不缩减历史', async t => {
  const f = fixture(t)
  f.note('A/甲.md', header('abcdef00') + 'abc\r\n')
  await f.sync()
  const meta = () => f.scan().copies.get('abcdef00')![0].meta
  const original = meta()
  f.move('A/甲.md', blogDir + '/甲.md')
  await f.sync()
  assert.equal(meta().updated, original.updated)
  assert.equal(meta().permalink, '/blog/abcdef00/')
  f.move(blogDir + '/甲.md', 'B/乙.md')
  await f.sync(never, '2031-01-02T00:00:00.000Z')
  assert.equal(meta().updated, '2031-01-02T00:00:00.000Z')
  f.note('B/乙.md', header('abcdef00') + 'abc\n')
  await f.sync()
  assert.equal(meta().updated, '2031-01-02T00:00:00.000Z')
  f.note('B/乙.md', header('abcdef00') + ' abc\n')
  utimesSync(f.path('notes/B/乙.md'), 1, 1)
  await f.sync(never, '2031-01-03T00:00:00.000Z')
  assert.equal(meta().updated, '2031-01-03T00:00:00.000Z')
  assert.equal(meta().created, original.created)
  assert.deepEqual(f.scan().history.articles.abcdef00, { current: 'knowledge', modules: ['knowledge', 'blog'] })
})

test('排除优先于隐藏，保留空目录、父链及数字同组排序', async t => {
  const f = fixture(t)
  f.config({ hidden: [{ dir: 'A/隐藏' }, { id: 'inside' }, { id: 'gone' }],
    exclude: [{ dir: 'A/忽略' }, { id: 'skip' }],
    order: [{ parent: 'A', ids: ['b', 'a'] }, { parent: 'B', ids: ['gone'] }] })
  for (const [name, id] of Object.entries({ '2A': 'a', '2B': 'b', '10甲': 'c', 新: 'd', '隐藏/子/甲': 'keep',
    '隐藏/乙': 'skip', '空/子': 'inside', 'picture/图': 'ignored', '附件/原': 'ignored' }))
    f.note('A/' + name + '.md', header(id))
  f.note('A/忽略/未公开.md', '---\n错误')
  const plan = await f.sync()
  assert.equal(plan.warnings.length, 2)
  const tree = JSON.parse(f.read('docs/generated/data/trees.json')).one
  assert.deepEqual(tree.map((n: { title: string }) => n.title), ['2B', '2A', '10甲', '新', '空'])
  assert.deepEqual(tree.at(-1).children, [])
  assert.deepEqual(f.scan().copies.get('keep')![0].meta.parents, ['隐藏', '子'])
  assert(!f.scan().copies.has('skip'))
  assert(!f.scan().copies.has('ignored'))
})

test('缺图标行号，跳过代码、裸文件名、链接、HTML 与外链，隐藏引用参与去重和清理', async t => {
  const f = fixture(t)
  f.note('A/picture/示例.PNG', 'bytes')
  f.note('A/picture/copy.png', 'bytes')
  const literals = ['`![[picture/bad.png]]`', '~~~md', '![](./bad.png)', '~~~', '![[无路径.png]]',
    '![](图.png)', '![图](https://example.com/p.png)', '[链接](../a.md#b)', '<img src="./bad.png">']
  f.note('A/图.md', header('image') + ['![](./不存在.jpg)', '![[picture/示例.PNG|500]]', ...literals].join('\n'))
  f.note('B/留.md', header('hidden') + '![说明](../A/picture/copy.png)')
  f.config({ hidden: [{ id: 'hidden' }] })
  const first = await f.sync()
  assert.equal(first.warnings.length, 1)
  assert.match(first.warnings[0], /图.md:4/)
  const body = f.scan().copies.get('image')![0].body
  assert(body.includes('图片暂时无法显示') && body.includes('width="500"') && body.includes(literals.join('\n')))
  const assets = () => readdirSync(f.path('docs/generated/assets'))
  assert.equal(assets().length, 1)
  unlinkSync(f.path('notes/A/图.md'))
  await f.sync()
  assert.equal(assets().length, 1)
  f.note('B/留.md', header('hidden'))
  await f.sync()
  assert.equal(assets().length, 0)
  assert.equal(f.read('notes/A/picture/示例.PNG'), 'bytes')
})

test('丢失 ID 先确认，撤下后只允许原文恢复，重复 ID 列出路径', async t => {
  const f = fixture(t)
  f.note('A/甲.md', header('origin') + '正文')
  await f.sync()
  f.note('A/甲.md', '正文')
  const preview = await generate(f.scan())
  assert.equal(preview.questions.length, 1)
  await assert.rejects(f.sync(async () => ''), /取消/)
  assert.equal(f.read('notes/A/甲.md'), '正文')
  await f.sync(yes)
  assert.equal(split(f.read('notes/A/甲.md'), '').meta.id, 'origin')
  f.config({ exclude: [{ id: 'origin' }] })
  await f.sync()
  assert.equal(f.scan().history.articles.origin.current, null)
  f.config()
  await assert.rejects(f.sync(async () => '0'), /取消/)
  await f.sync(yes)
  f.note('B/乙.md', header('origin'))
  assert.throws(() => f.scan(true), /A\/甲.md、B\/乙.md/)
})

test('单个来源缺失才能强制，失效路径、未知键、缺表和错误历史始终阻断', t => {
  const f = fixture(t)
  f.config({ mapping: {} })
  assert.throws(() => f.scan(true), /未知配置/)
  f.config({ hidden: [{ dir: 'A/不存在' }] })
  assert.throws(() => f.scan(true), /失效/)
  f.config()
  f.move('A', '原A')
  assert.throws(() => f.scan(), /来源根缺失/)
  assert.match(f.scan(true).warnings[0], /强制/)
  f.move('B', '原B')
  assert.throws(() => f.scan(true), /来源根缺失/)
  f.put(history, { version: 1, articles: { abc: { current: 'blog', modules: ['knowledge'] } } })
  assert.throws(() => f.scan(true), /历史表/)
  unlinkSync(f.path(history))
  assert.throws(() => f.scan(true), /history.json/)
})

test('批量撤下门槛、精确短语和确认之前零写入', async t => {
  for (const [count, total, required] of [[13, 68, false], [14, 68, true], [19, 500, false],
    [20, 500, true], [4, 5, false], [5, 25, true]] as const)
    assert.equal(requiresDelete(count, total), required)
  const f = fixture(t)
  for (let i = 0; i < 5; i++) f.note('A/' + i + '.md', header('id' + i))
  await f.sync()
  f.config({ exclude: [{ dir: 'A' }] })
  await assert.rejects(f.sync(async () => 'DELETE 4'), /取消/)
  assert.equal(f.scan().copies.size, 5)
  await f.sync(async () => 'DELETE 5')
  assert.equal(f.scan().copies.size, 0)
})

test('外部编辑和图片变化停止写入，补写的 ID 在重跑后不变', async t => {
  const f = fixture(t)
  f.note('A/甲.md', '原文')
  const plan = await generate(f.scan(), { ask: never })
  f.note('A/甲.md', '新编辑')
  assert.throws(() => writePlan(plan), /发生变化/)
  assert.equal(f.read('notes/A/甲.md'), '新编辑')
  f.note('A/甲.md', '![](./图.png)')
  f.note('A/图.png', 'abc')
  const attempt = await generate(f.scan(), { ask: never })
  f.note('A/图.png', 'def')
  assert.throws(() => writePlan(attempt), /图片已变化/)
  assert.equal(f.scan().notes[0].id, attempt.additions[0].id)
  assert.equal((await f.sync()).additions.length, 0)
})

test('中断后新旧副本共存，重跑补齐历史，再清理；保留未知文件', async t => {
  const f = fixture(t)
  f.note('A/甲.md', header('abc'))
  await f.sync()
  f.move('A/甲.md', blogDir + '/甲.md')
  const attempt = await generate(f.scan(), { ask: never })
  f.put('docs/generated/blog/abc.md', attempt.changes.find(c => c.path === 'blog/abc.md')!.data)
  f.put('docs/generated/knowledge/one/其他.txt', '保留')
  const recovery = await f.sync()
  assert.deepEqual(recovery.obsolete, ['knowledge/one/abc.md'])
  assert.deepEqual(f.scan().history.articles.abc.modules, ['knowledge', 'blog'])
  assert.equal(f.read('docs/generated/knowledge/one/其他.txt'), '保留')
})

test('仅保留三批实际备份，无变化运行不挤掉备份', async t => {
  const f = fixture(t)
  for (let i = 0; i < 4; i++) {
    f.note('A/' + i + '.md', '原件' + i)
    await f.sync()
  }
  await f.sync()
  assert.equal(readdirSync(f.path('.sync/backups')).length, 3)
})

test('历史路径按版本和模块匹配，不循环，不猜地址', () => {
  assert.equal(syncedMarkdown('[章节](#1-标题) [跨文](a.md#1-标题)'), '[章节](#_1-标题) [跨文](a.md#1-标题)')
  const data = { a: { current: 'blog' as const, modules: ['knowledge', 'blog'] },
    b: { current: null, modules: ['knowledge'] } }
  for (const prefix of ['', '/Pro']) {
    assert.equal(historicalRoute(prefix + '/article/a/', data), '/blog/a/')
    assert.equal(historicalRoute(prefix + '/blog/a/', data), undefined)
    assert.equal(historicalRoute(prefix + '/article/b/', data), null)
    assert.equal(historicalRoute(prefix + '/blog/b/', data), undefined)
    assert.equal(historicalRoute(prefix + '/article/c/', data), undefined)
  }
  assert.equal(syncedMarkdown('![[图.png]]\n`![[图.png]]`'), '!&#91;&#91;图.png]]\n`![[图.png]]`')
})

test('目录大小写失配、疑似换号和历史矛盾均不能静默放行', async t => {
  const f = fixture(t)
  f.note('A/Hidden/甲.md', header('alpha') + '一')
  f.note('A/乙.md', header('beta') + '二')
  f.config({ hidden: [{ dir: 'A/hidden' }] })
  assert.throws(() => f.scan(), /失效/)
  f.config()
  await f.sync()
  f.note('A/Hidden/甲.md', header('beta') + '一')
  f.note('A/乙.md', header('alpha') + '二')
  assert.equal((await generate(f.scan())).questions.length, 2)
  await assert.rejects(f.sync(async () => ''), /取消/)
  const data = f.scan().history
  data.articles.alpha = { current: 'blog', modules: ['knowledge', 'blog'] }
  f.put(history, data)
  await assert.rejects(generate(f.scan()), /矛盾/)
})

test('历史表被外部修改时保留过期文件，注册表已撤下后重跑仅清理', async t => {
  const f = fixture(t)
  f.note('A/甲.md', header('alpha'))
  await f.sync()
  f.config({ exclude: [{ id: 'alpha' }] })
  const plan = await generate(f.scan(), { ask: never })
  f.put(history, plan.changes.find(c => c.path === 'data/history.json')!.data)
  assert.throws(() => writePlan(plan), /发生变化/)
  assert.equal(f.scan().copies.size, 1)
  const retry = await f.sync()
  assert.equal(retry.removed.length, 0)
  assert.equal(retry.obsolete.length, 1)
})

test('图片若与目标哈希不符则保留已有字节并停止', async t => {
  const f = fixture(t)
  f.note('A/甲.md', header('alpha') + '![](./a.JPEG)')
  f.note('A/a.JPEG', 'photo')
  const path = 'docs/generated/assets/' + digest('photo').slice(0, 24) + '.jpeg'
  f.put(path, 'conflict')
  await assert.rejects(f.sync(), /未受管文件/)
  assert.equal(f.read(path), 'conflict')
})

test('按 ID 排除时跳过正文解码，历史表重复键中止', async t => {
  const f = fixture(t)
  const bytes = Buffer.concat([Buffer.from('\uFEFF' + header('private')), Buffer.from([0xff])])
  writeFileSync(f.path('notes/A/甲.md'), bytes)
  f.config({ exclude: [{ id: 'private' }] })
  assert.equal((await f.sync()).additions.length, 0)
  assert.deepEqual(readFileSync(f.path('notes/A/甲.md')), bytes)
  f.put(history, '{"version":1,"articles":{},"articles":{}}')
  assert.throws(() => f.scan(true), /duplicated mapping key/)
})
