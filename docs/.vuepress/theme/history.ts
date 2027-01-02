type Entry = { current: 'knowledge' | 'blog' | null, modules: string[] }

export function historicalRoute(path: string, articles: Record<string, Entry>) {
  const match = /^\/(?:Pro\/)?(article|blog)\/([\w-]+)\/$/.exec(path)
  if (!match || !Object.hasOwn(articles, match[2])) return
  const [, kind, id] = match
  const requested = kind === 'article' ? 'knowledge' : 'blog'
  const { current, modules } = articles[id]
  if (!modules.includes(requested) || current === requested) return
  if (current === null) return null
  return (current === 'blog' ? '/blog/' : '/article/') + id + '/'
}
