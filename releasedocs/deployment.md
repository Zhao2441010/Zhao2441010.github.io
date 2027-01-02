# 构建与部署

[使用指南](README.md) · [站点架构](architecture.md) · [内容与插图](content.md) · [笔记同步](sync.md)

从仓库根目录运行命令。单版预览适合检查页面样式。验证版本切换、共享资源及深层地址时，请构建并合并两版。

## 准备环境

先完成 [README 中的安装步骤](../README.zh-CN.md#install)。本地复现工作流建议使用 Node.js 24、pnpm 12.10.1 和 Python 3.13。运行 `pnpm --version` 核对包管理器。若终端指向其他版本，请先切换到 [package.json](../package.json) 指定的版本，避免重建现有依赖目录。

生产构建默认调用 `python`。若使用虚拟环境，请先激活，或将 `PYTHON` 设为已安装 Pillow 的解释器路径。以下命令安装[锁定的依赖](../scripts/requirements-images.txt)，运行[插图测试](../scripts/test_article_images.py)，并检查公开输入。

```sh
python -m pip install --only-binary=:all: -r scripts/requirements-images.txt
python -B -m unittest discover -s scripts -p test_article_images.py
node scripts/check-deploy.mjs inputs
```

合并校验还会启动无头 Chrome。默认命令为 `google-chrome`。Windows 可在 PowerShell 中用下面的命令指定 Chrome，安装位置不同时替换为实际路径。

```powershell
$env:CHROME_BIN = "$env:ProgramFiles/Google/Chrome/Application/chrome.exe"
```

## 单版预览

在未设置 `VUEPRESS_BASE` 的终端中，以下命令默认构建 Lite，再从 `docs/.vuepress/dist/` 启动静态服务。访问终端显示的本机地址，按 Ctrl+C 停止。

```sh
pnpm docs:build
pnpm docs:preview
```

`VUEPRESS_BASE` 只有精确设为 `/Pro/` 时才选择 Pro。单独构建 Pro 后，服务器还需要将它挂载在 `/Pro/`。最简单的检查方式是使用下方合并目录。

## 双版本预览

下面两种终端方案任选其一。两次构建应使用同一份输入、相同的依赖和一个新的输出目录。最后一条命令在本机提供预览，不会触发线上发布。

### PowerShell

```powershell
$root = ".deploy/review-$(Get-Date -Format yyyyMMddHHmmssfff)"
Write-Output $root
node scripts/check-deploy.mjs inputs
if ($LASTEXITCODE) { throw '公开输入检查失败' }
$previousBase = $env:VUEPRESS_BASE
try {
  $env:VUEPRESS_BASE = '/'
  pnpm docs:build --dest "$root/lite"
  if ($LASTEXITCODE) { throw 'Lite 构建失败' }
  $env:VUEPRESS_BASE = '/Pro/'
  pnpm docs:build --dest "$root/pro"
  if ($LASTEXITCODE) { throw 'Pro 构建失败' }
} finally {
  $env:VUEPRESS_BASE = $previousBase
}
node scripts/assemble-site.mjs $root
if ($LASTEXITCODE) { throw '合并失败' }
node scripts/check-deploy.mjs "$root/site"
if ($LASTEXITCODE) { throw '发布检查失败' }
pnpm exec http-server "$root/site" -a 127.0.0.1 -p 8080 -c-1
```

### Bash

```bash
(
  set -e
  mkdir -p .deploy
  root="$(mktemp -d .deploy/review-XXXXXXXX)"
  echo "$root"
  node scripts/check-deploy.mjs inputs
  VUEPRESS_BASE=/ pnpm docs:build --dest "$root/lite"
  VUEPRESS_BASE=/Pro/ pnpm docs:build --dest "$root/pro"
  node scripts/assemble-site.mjs "$root"
  node scripts/check-deploy.mjs "$root/site"
  pnpm exec http-server "$root/site" -a 127.0.0.1 -p 8080 -c-1
)
```

### 验收

1. 等待输出「两版页面、资源、搜索与深层 404 验证通过」。`lite/` 和 `pro/` 是独立构建结果，`site/` 是实际预览与发布目录。
2. 访问 [Lite 首页](http://127.0.0.1:8080/) 和 [Pro 首页](http://127.0.0.1:8080/Pro/)。从搜索结果打开一篇带图文章，检查插图、锚点和切换版本后的路径。端口被占用时修改 `-p` 和访问地址。
3. 检查 `site/shared/` 只有一份插图、字体、图标和搜索数据。`site/Pro/` 下不应出现另一个 `shared/` 或 `Pro/`。测试博客、简历及刷新深层地址。
4. 可选的[背景与阅读测试](../scripts/check-backgrounds.py)需要本机 Chrome 和 Python Playwright。运行 `python scripts/check-backgrounds.py "<本次输出目录>/site"`，将占位符换成终端打印的目录。脚本会自行启动测试服务，依赖仓库中的示例文章，不属于默认发布流程。

## GitHub Pages

[部署工作流](../.github/workflows/deploy.yml)在推送到 `main` 时触发。使用现有配置时，站点需托管在域名根路径，Pages 发布来源选择 `gh-pages` 分支根目录，工作流需要分支写入权限。部署到仓库名子路径前，应调整两版基路径及 `/shared/` 等根路径引用。

1. 工作流检出完整历史，安装锁定的前端和 Python 依赖，运行图片测试，尝试恢复 `.cache/article-images/`。
2. 检查仓库中的公开输入，然后分别构建到 `.deploy/lite` 和 `.deploy/pro`。整个流程不访问本机笔记库，也不执行同步。
3. [合并脚本](../scripts/assemble-site.mjs)比对公共资源，再由[发布检查](../scripts/check-deploy.mjs)验证两版。任一前置步骤失败，发布步骤不会执行。
4. 校验成功后，一次性将 `.deploy/site` 发布到 `gh-pages`。发布分支只保存生成结果。需要恢复站点时，从已验证的源码版本重新构建并发布。

## 常见问题

| 现象 | 检查方法 |
| --- | --- |
| 本地开发页提示缺少临时模块 | 停止旧开发服务，再运行 `pnpm docs:dev-clean`。开发、Lite、Pro 各有独立的 VuePress 缓存，不要在运行中清空整个缓存树。 |
| 找不到 Python 或 `PIL` | 检查构建实际调用的解释器，并使用同一解释器安装 Pillow 和运行测试。 |
| `Image digest mismatch` | 受管插图的内容与文件名不符。从可信提交找回匹配的副本，或在已接管的库中核对原图后重新同步。 |
| 发布文件数变少或仍有 JPG | 先核对每处引用和显示尺寸，再看[选图与去重规则](content.md#生产构建如何选图)。缓存命中数按输入文件计。 |
| 合并目录已存在或两版资源不同 | 保留原输出供比较，使用新的目录从同一份输入重建两版。不要手工覆盖旧的 `site/`。 |
| 预览时 `/Pro/` 失效、搜索或插图报 404 | 核对大小写和服务根目录，应服务合并后的 `site/`。确认 `/shared/` 可直接访问。 |
| 校验找不到 Chrome | 检查 `CHROME_BIN` 指向的可执行文件，确保它能在当前环境启动。 |
| 历史表与副本不一致 | 暂停发布，按[同步恢复说明](sync.md#中断与恢复)核对同一批次的站点文件。 |
