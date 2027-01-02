// @ts-check
import assert from 'node:assert/strict'
import { load } from 'js-yaml'

/** @param {unknown} id
 * @returns {id is string} */
export function validId(id) {
  return typeof id === 'string' && /^[\w-]+$/.test(id)
    && !/^(page|con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(id)
}

/** @param {unknown} data
 * @returns {asserts data is import('./sync/types.ts').History} */
export function validateHistory(data) {
  const table = /** @type {import('./sync/types.ts').History} */ (data)
  assert(table?.version === 1 && table.articles && typeof table.articles === 'object'
    && !Array.isArray(table.articles) && Object.keys(table).length === 2, '历史表格式错误')
  const seen = new Set()
  for (const [id, entry] of Object.entries(table.articles)) {
    assert(validId(id) && !seen.has(id.toLowerCase()) && entry && Object.keys(entry).length === 2
      && Array.isArray(entry.modules) && entry.modules.length > 0
      && entry.modules.every(m => m === 'blog' || m === 'knowledge')
      && new Set(entry.modules).size === entry.modules.length
      && (entry.current === null || entry.modules.includes(entry.current)), '历史表异常 ' + id)
    seen.add(id.toLowerCase())
  }
}

/** @param {string} text */
export function parseHistory(text) {
  const data = JSON.parse(text)
  // JSON.parse 对重复键保留最后一项。另查重，避免历史模块被静默覆盖。
  load(text)
  validateHistory(data)
  return data
}
