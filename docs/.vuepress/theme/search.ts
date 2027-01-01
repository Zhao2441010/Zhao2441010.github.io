import type { Article } from './knowledge'

// 构建端和阅读端按相同顺序定位段落，重复文字仍可逐条跳转。
export const blocks = 'h1,h2,h3,h4,h5,h6,p,li:not(:has(p,ul,ol)),th,td,pre code .line'
export type Line = { text: string, block: number, heading: boolean }
export type Entry = Article & { domain: string, lines: Line[] }

export function match(entries: Entry[], query: string) {
  const term = query.trim().toLowerCase()
  if (!term) return []
  const includes = (value: string) => value.toLowerCase().includes(term)
  return entries.flatMap(entry => {
    const lines = entry.lines.filter(line => includes(line.text))
    const rank = entry.title.toLowerCase() === term ? 0 : includes(entry.title) ? 1
      : includes(entry.domain) || entry.parents.some(includes) ? 2 : lines.some(line => line.heading) ? 3 : 4
    if (rank === 4 && !lines.length) return []
    return [{ ...entry, rank, lines: rank === 2 ? [] : lines }]
  }).sort((a, b) => a.rank - b.rank)
}
