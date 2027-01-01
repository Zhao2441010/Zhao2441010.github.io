import { domains } from '../navbar'
import trees from '../../generated/data/trees.json'

type Note = { id: string, title: string, path: string }
type Node = Note | { title: string, children: Node[] }
export type Article = Note & { parents: string[] }
type Folder = { key: string, title: string, parents: string[], empty: boolean }
type Domain = typeof domains[number] & {
  articles: Article[]
  rows: (Article | Folder)[]
}

const data: Record<string, Node[]> = trees

function toDomain(config: typeof domains[number]): Domain {
  const articles: Article[] = []
  const rows: Domain['rows'] = []
  // 目录、面包屑、上下篇和搜索共享同一份深度优先顺序。
  function walk(nodes: Node[], parents: string[]) {
    for (const node of nodes) {
      if ('children' in node) {
        const path = [...parents, node.title]
        rows.push({ key: path.join('/'), title: node.title, parents, empty: !node.children.length })
        walk(node.children, path)
      }
      else {
        const article = { ...node, parents }
        rows.push(article)
        articles.push(article)
      }
    }
  }
  walk(data[config.slug] ?? [], [])
  return { ...config, articles, rows }
}

export const knowledge: Record<string, Domain> = Object.fromEntries(
  domains.map(item => [item.slug, toDomain(item)]),
)
export type { Domain }

export function parentKeys(parents: string[]) {
  return parents.map((_, index) => parents.slice(0, index + 1).join('/'))
}
