import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { digest, optional } from './scanner.ts'
import type { Asset, Note } from './types.ts'

// 全轮复用同一内容的第一条稳定路径，计划不持有图片字节。
export function imageConverter(warnings: string[], audit = false) {
  const assets = new Map<string, Asset>()
  const hashes = new Map<string, Asset>()
  function convert(note: Note) {
    let fence = ''
    let inline = ''
    const lines = note.body.split(/(\r\n?|\n)/)
    return lines.map((line, index) => {
      if (index % 2) return line
      const mark = /^\s*(?:>\s*)*(`{3,}|~{3,})(.*)$/.exec(line)
      if (fence) {
        if (mark?.[1].startsWith(fence) && !mark[2].trim()) fence = ''
        return line
      }
      if (mark) { fence = mark[1]; inline = ''; return line }
      if (!line.trim()) inline = ''
      const tokens = /\\.|`+|!\[\[([^\]\n]+)\]\]|!\[([^\]\n]*)\]\(\s*(<[^>]+>|(?:[^()\n]|\([^()\n]*\))+?)\s*\)/g
      return line.replace(tokens, (original, wiki?: string, label?: string, target?: string, offset?: number) => {
        if (original.startsWith('`')) {
          if (inline === original) inline = ''
          else if (!inline) {
            // 未闭合的反引号属于普通文字。
            const tail = line.slice((offset ?? 0) + original.length)
            let closed = tail.match(/`+/g)?.includes(original)
            for (let next = index + 2; !closed && lines[next]?.trim(); next += 2)
              closed = lines[next].match(/`+/g)?.includes(original)
            if (closed) inline = original
          }
          return original
        }
        if (inline || (!wiki && !target)) return original
        const [path, size] = wiki ? wiki.split('|') : [target!.replace(/\s+["'][^"']*["']$/, '').replace(/^<|>$/g, ''), label?.split('|')[1]]
        let name = path.trim()
        if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(name) && !/^[a-z]:[\\/]/i.test(name)) return original
        if (!wiki) {
          try { name = decodeURIComponent(name) }
          catch { return original }
        }
        if (!/\.(?:png|jpe?g|gif|webp|avif)$/i.test(name)) return original
        const location = note.relative + ':' + (note.line + index / 2) + ' ' + original
        if (!/[\\/]/.test(name)) {
          if (audit) warnings.push('裸文件名，保留原文 ' + location)
          return original
        }
        const source = resolve(dirname(note.file), name.replaceAll('\\', '/'))
        const bytes = optional(() => readFileSync(source))
        if (!bytes) {
          warnings.push('缺图 ' + location)
          return '图片暂时无法显示'
        }
        const hash = digest(bytes)
        const pathKey = 'assets/' + hash.slice(0, 24) + extname(name).toLowerCase()
        const asset = hashes.get(hash) ?? { source, hash, path: pathKey, size: bytes.length }
        const prior = assets.get(asset.path)
        assert(!prior || prior.hash === hash, '图片路径冲突 ' + asset.path)
        assets.set(asset.path, asset)
        hashes.set(hash, asset)
        if (audit) warnings.push('显式图片 ' + location + ' → ' + asset.path)
        const width = size?.match(/^(\d+)(?:x\d+)?$/)?.[1]
        const alt = (wiki ? '' : label?.split('|')[0] ?? '').replaceAll('&', '&amp;')
          .replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
        return '<img src="' + (note.domain ? '../../' : '../') + asset.path + '" alt="' + alt + '"'
          + (width ? ' width="' + width + '"' : '') + '>'
      })
    }).join('')
  }
  return { assets, convert }
}
