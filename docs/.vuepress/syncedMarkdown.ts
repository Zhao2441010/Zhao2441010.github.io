// 旧快照在导入时做的排版适配改在渲染时完成，站点 Markdown 保留手写链接和源文。
export function syncedMarkdown(source: string) {
  let fence = ''
  let displayMath = false
  const math = (text: string) => text.replace(/\\text\{[^}]*\}|[\p{Script=Han}]+/gu,
    value => value.startsWith('\\') ? value : '\\text{' + value + '}')
  return source.replace(/^# /, '## ').split('\n').map((line, index, lines) => {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (fence) {
      if (mark?.startsWith(fence) && line.trim() === mark) fence = ''
      return line
    }
    if (mark) {
      fence = mark
      const label = line.slice(line.indexOf(mark) + mark.length).trim()
      return /^\p{Script=Han}/u.test(label) ? label + '\n\n' + mark : line
    }
    line = line.replace(/\u200B/g, '').replace(/\$\\(?:sum|prod)[^$]*公式$/, text => '`' + text + '`')
    if (displayMath || /^\s*\$\$/.test(line)) {
      if ((line.match(/\$\$/g)?.length ?? 0) % 2) displayMath = !displayMath
      return math(line)
    }
    if (/^>.+/.test(line) && lines[index + 1]?.startsWith('>')) line += '<br>'
    if (/^<img src="(?:\.\.\/)+assets\/.*>$/.test(line)) line += '\n'
    // 禁止 Plume 将裸文件名转成 Vite 资源导入，按字面展示。
    return line.replace(/`+[^`]*`+|\$[^$`\n]+\$|\]\(#(?=\d+-)|!\[\[[^/\\\]]+\.(?:png|jpe?g|gif|webp|avif)(?:\|[^\]]*)?\]\]|!\[[^\]]*\]\([^/\\)]+\.(?:png|jpe?g|gif|webp|avif)\)/gi,
      text => {
        if (text === '](#') return '](#_' // VuePress 为数字开头的本页标题加下划线。
        if (text.startsWith('!')) return text.replaceAll('[', '&#91;')
        return text.startsWith('$') ? math(text) : text
      })
  }).join('\n')
}
