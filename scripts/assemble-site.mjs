// 保留两份输入用于排查。文件不一致或目标已存在时停止，不覆盖旧预览。
import assert from 'node:assert/strict'
import { copyFileSync, existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const root = resolve(process.argv[2] || '.deploy')
const lite = join(root, 'lite')
const pro = join(root, 'pro')
const site = join(root, 'site')
assert(!existsSync(site), '合并目录已存在 ' + site)
const files = dir => globSync('**/*', { cwd: dir, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).slice(dir.length + 1).replaceAll('\\', '/')).sort()
const inputs = [lite, pro].map(files)
const shared = paths => paths.filter(file => file.startsWith('shared/'))
assert(inputs.every(paths => paths.includes('index.html')), 'Lite 或 Pro 构建产物缺少首页')
assert.deepEqual(shared(inputs[0]), shared(inputs[1]), '两版公共资源清单不同')
for (const path of shared(inputs[0])) {
  assert(/^shared\/(images|fonts|icons|search)\//.test(path), '未识别的公共目录 ' + path)
  assert(readFileSync(join(lite, path)).equals(readFileSync(join(pro, path))), '公共资源内容不同 ' + path)
}

// 只提升已核对的独立库和仅引用公共字体或内联资源的样式。依赖页面路径的模块留在各版。
const portable = new Map()
for (const path of inputs[0]) {
  if (!/^assets\/(?:(?:vue|photoswipe\.esm)-[\w-]+\.js|style-[\w-]+\.css)$/.test(path)) continue
  if (!inputs[1].includes(path)) continue
  const text = readFileSync(join(lite, path), 'utf8')
  if (text !== readFileSync(join(pro, path), 'utf8')) continue
  if (path.endsWith('.css')) {
    if (/@import|url\((?!["']?(?:data:|%23|\/shared\/fonts\/))/i.test(text)) continue
  }
  else if (/\bimport\b|(?:\s|\})from["'`]|\.\/|\/(?:Pro|assets)\/|\bnew URL\b/.test(text)) continue
  portable.set(path, 'shared/assets/' + path.slice(7))
}

for (const [i, dir] of [lite, pro].entries()) {
  const prefix = i ? '/Pro' : ''
  assert(inputs[i].includes('index.html') && !existsSync(join(dir, 'Pro')), '构建目录错误 ' + dir)
  for (const path of inputs[i]) {
    if (i && (path.startsWith('shared/') || portable.has(path))) continue
    const dest = join(site, prefix, portable.get(path) ?? path)
    mkdirSync(dirname(dest), { recursive: true })
    const source = join(dir, path)
    if (portable.has(path) || !/\.(html|js)$/.test(path)) {
      copyFileSync(source, dest)
      continue
    }
    let text = readFileSync(source, 'utf8')
    for (const [from, to] of portable) {
      if (!text.includes(from.slice(7))) continue
      for (const quote of ['"', "'", '`']) {
        text = text.replaceAll(quote + prefix + '/' + from + quote, quote + '/' + to + quote)
        if (path.endsWith('.js'))
          text = text.replaceAll(quote + './' + from.slice(7) + quote, quote + '/' + to + quote)
      }
    }
    writeFileSync(dest, text)
  }
}
console.log('合并完成，共享文件 %d 个，其中独立脚本及样式 %d 个', shared(inputs[0]).length + portable.size, portable.size)
