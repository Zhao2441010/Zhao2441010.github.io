import assert from 'node:assert/strict'
import { createInterface } from 'node:readline/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { generate, requiresDelete } from './generator.ts'
import { scanSite } from './scanner.ts'
import { writePlan } from './writer.ts'
import type { Ask, Plan, Scan } from './types.ts'

export function describe(plan: Plan) {
  const { additions, changes, events, obsolete, removed, published, questions, warnings } = plan
  for (const item of warnings) console.warn('注意', item)
  for (const item of questions) console.log('待确认', item)
  for (const item of events) console.log(item)
  for (const { note, id } of additions) console.log('补 ID', id, note.relative)
  for (const { path, before, data } of changes)
    console.log(before ? '更新' : '写入', path, typeof data === 'string' ? '' : '← ' + data.source)
  for (const path of obsolete) console.log('清理', path)
  console.log('补 ID %d，站点写入 %d，清理 %d，撤下 %d/%d，待确认 %d',
    additions.length, changes.length, obsolete.length, removed.length, published, questions.length)
  if (requiresDelete(removed.length, published)) console.log('需要大规模撤下确认 DELETE ' + removed.length)
}

export async function execute(plan: Plan, ask: Ask) {
  if (requiresDelete(plan.removed.length, plan.published)) {
    const phrase = 'DELETE ' + plan.removed.length
    assert(await ask('核对以上撤下清单，输入 ' + phrase + ' > ') === phrase, '已取消')
  }
  writePlan(plan)
}

export async function run(scan: Scan, check: boolean, inherited?: Map<string, string>) {
  let terminal: ReturnType<typeof createInterface> | undefined
  const ask: Ask = async question => {
    assert(process.stdin.isTTY, '需要交互确认，请在终端运行\n' + question)
    terminal ??= createInterface({ input: process.stdin, output: process.stdout })
    return terminal.question(question)
  }
  try {
    const plan = await generate(scan, { ask: check ? undefined : ask, inherited })
    describe(plan)
    if (check) console.log('只读预演，未写入')
    else {
      await execute(plan, ask)
      console.log('同步完成')
    }
  }
  finally { terminal?.close() }
}

export function fail(error: unknown) {
  console.error('同步已停止', error instanceof Error ? error.message : error)
  process.exitCode = 1
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const args = process.argv.slice(2).filter(arg => arg !== '--')
    assert(args.every(arg => ['--check', '-f'].includes(arg)), '只支持 --check 和 -f')
    const base = resolve(import.meta.dirname, '../..')
    await run(scanSite(base, { force: args.includes('-f') }), args.includes('--check'))
  }
  catch (e) { fail(e) }
}
