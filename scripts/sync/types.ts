export type Section = 'knowledge' | 'blog'
export type Entry = { current: Section | null, modules: Section[] }
export type History = { version: 1, articles: Record<string, Entry> }
export type Rule = { id: string } | { dir: string }
export type Config = {
  source: { root: string, domains: Record<string, string> }
  exclude: Rule[]
  hidden: Rule[]
  order: { parent: string, ids: string[] }[]
}
export type Folder = { dir: string, domain?: string, hidden: boolean, parents: string[] }
export type Note = Folder & {
  file: string
  relative: string
  title: string
  id?: string
  identity: string
  rawHash: string
  body: string
  bodyHash: string
  created: string
  updated: string
  mtime: number
  line: number
}
export type Meta = {
  articleId: string
  title: string
  permalink: string
  layout: string
  domain?: string
  parents?: string[]
  created: string
  updated: string
  bodyHash: string
}
export type Copy = { path: string, meta: Meta, body: string }
export type Link = { title: string, id: string, path: string }
export type Tree = (Link | { title: string, children: Tree })[]
export type Scan = {
  base: string
  output: string
  config: Config
  notes: Note[]
  folders: Folder[]
  copies: Map<string, Copy[]>
  actual: Map<string, string>
  history: History
  warnings: string[]
}
export type Asset = { source: string, path: string, size: number, hash: string }
export type Change = { path: string, before?: string, data: string | Asset }
export type Plan = {
  scan: Scan
  preview: boolean
  additions: { note: Note, id: string }[]
  changes: Change[]
  obsolete: string[]
  events: string[]
  questions: string[]
  warnings: string[]
  removed: string[]
  published: number
}
export type Ask = (question: string) => Promise<string>
