# Zhao05 知识库

基于 [VuePress](https://vuepress.vuejs.org/) 和 [Plume](https://theme-plume.vuejs.press/) 的个人知识库，收录学习方法、数理基础、开发入门、中间件、日志与追踪、系统设计六个领域的笔记，另设博客和个人简历。

**[阅读与使用指南](./releasedocs/README.md)** · [站点架构](./releasedocs/architecture.md) · [内容与插图](./releasedocs/content.md) · [笔记同步](./releasedocs/sync.md) · [构建与部署](./releasedocs/deployment.md)

| 版本 | 入口 | 背景加载 |
| --- | --- | --- |
| Lite | `/` | 全站共用一张轻量背景，空闲时加载并缓存 |
| Pro | `/Pro/` | 优先加载当前页的独立背景，空闲时逐张缓存其余背景 |

两版共享正文插图、字体、图标和搜索索引。读者可从搜索结果跳到正文段落，在同一浏览器中切换版本并继续阅读。

## Install

克隆仓库后，在包含 [package.json](./package.json) 的根目录运行命令。仓库已包含可构建的文章和插图副本，**预览网站无需原始笔记库、本机同步配置或迁移操作**。

| 环境 | 项目要求 |
| --- | --- |
| Node.js | `^22.12.0 \|\| >=24.0.0`，部署工作流使用 24 |
| pnpm | `12.10.1`，与 `packageManager` 一致 |
| VuePress / Vite 打包器 / Plume | `2.0.0-rc.33` / `2.0.0-rc.33` / `1.0.0-rc.221` |
| Vue | `3.5.48`，由[锁文件](./pnpm-lock.yaml)确定 |
| Python / Pillow | 生产构建和插图测试使用 Python 3.13 与 [Pillow 13.0.0](./scripts/requirements-images.txt) |

### 开发预览

先确认 `pnpm --version` 输出 `12.10.1`。使用已安装的 pnpm，或在带 Corepack 的环境中先运行 `corepack enable`。

```sh
pnpm install --frozen-lockfile
pnpm docs:dev
```

打开终端显示的本机地址。开发服务直接读取 [docs/generated](./docs/generated/) 中的站点副本和原图，无需安装 Python。按 Ctrl+C 停止。

### 生产构建

首次构建前安装插图依赖并运行测试。构建默认调用 `python`。若使用其他解释器，请用同一解释器安装、测试，并将环境变量 `PYTHON` 指向它。

```sh
python -m pip install --only-binary=:all: -r scripts/requirements-images.txt
python -B -m unittest discover -s scripts -p test_article_images.py
pnpm docs:build
pnpm docs:preview
```

默认构建 Lite，预览目录为 `docs/.vuepress/dist/`。要在本机检查版本切换，请按[双版本预览](./releasedocs/deployment.md#双版本预览)分别构建、合并并启动静态服务。指南提供 PowerShell 和 Bash 命令。

## Usage

| 任务 | 操作 |
| --- | --- |
| 阅读文章、使用搜索或分享小节 | 查看[使用指南](./releasedocs/README.md) |
| 理解网址、布局和数据流 | 查看[站点架构](./releasedocs/architecture.md) |
| 编辑简历、调整领域或引用插图 | 查看[内容维护示例](./releasedocs/content.md) |
| 清理开发服务缓存并重启 | 停止旧服务后运行 `pnpm docs:dev-clean` |
| 测试同步程序 | `pnpm sync:typecheck` 和 `pnpm sync:test` 使用项目代码和临时样本 |
| 核对公开页面、文章和资源 | `node scripts/check-deploy.mjs inputs` |
| 查看框架版本 | `pnpm list vuepress-theme-plume vuepress @vuepress/bundler-vite --depth 0` |

### 维护笔记

站主在本机同步笔记，随源码提交 `docs/generated/` 中的文章、目录、博客列表、插图及接管后的历史表。先按[同步指南](./releasedocs/sync.md#先判断当前状态)区分旧快照和已接管站点。日常预演使用 `pnpm sync:check`，正式写入使用 `pnpm sync`。**正式同步会为缺少 ID 的源笔记补写永久 ID。**

正文插图使用 `![示意图](picture/示意图.png)` 等显式路径。生产构建对合格的 PNG 使用无损 WebP，等价图片共用最小文件，两版共用 `.cache/article-images/` 增量缓存。详见[选图和缓存规则](./releasedocs/content.md#生产构建如何选图)。

### 部署到 GitHub Pages

推送到 `main` 会触发[部署工作流](./.github/workflows/deploy.yml)。工作流安装依赖、测试插图处理、恢复缓存并检查公开输入，随后分别构建 Lite 和 Pro。合并目录通过校验后，工作流将 `.deploy/site` 一次发布到 `gh-pages`。配置要求和故障排查见[构建与部署](./releasedocs/deployment.md#github-pages)。

### 升级依赖

升级前可运行 `npm view vuepress-theme-plume@latest version peerDependencies.vuepress engines.node` 核对兼容性。需要联动升级 VuePress 和主题时可运行 `pnpm vp-update`。检查 `package.json` 与 `pnpm-lock.yaml` 的变化，并重新验证两版。
