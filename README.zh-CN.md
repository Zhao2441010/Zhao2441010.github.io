# zhao-05-知识库

网站使用 [vuepress](https://vuepress.vuejs.org/) 和 [vuepress-theme-plume](https://github.com/pengzhanbo/vuepress-theme-plume) 构建生成。

## 依赖版本

2026-12-30 核对 npm 官方仓库，Plume 的 `latest` 与项目锁定版本一致。

| 依赖 | 项目版本或要求 |
| --- | --- |
| vuepress-theme-plume | `1.0.0-rc.221` |
| vuepress、@vuepress/bundler-vite | `2.0.0-rc.33` |
| Vue | `3.5.48`（锁文件） |
| pnpm | `12.10.1` |
| Node.js | `^22.12.0 || >=24.0.0` |

升级前运行 `npm view vuepress-theme-plume@latest version peerDependencies.vuepress engines.node`，核对目标版本对 VuePress 和 Node.js 的要求。升级后检查 [package.json](./package.json) 和 [pnpm-lock.yaml](./pnpm-lock.yaml)，再分别验证 Lite 和 Pro 构建。

## Install

```sh
pnpm install
python -m pip install -r scripts/requirements-images.txt
```

生产构建使用 Python 3.13 和 Pillow 处理正文插图。可通过 `PYTHON` 指定解释器路径。开发预览直接使用原图，无需转码。运行 `python -B -m unittest discover -s scripts -p test_article_images.py` 检查图片处理。

Lite 和 Pro 共用 `.cache/article-images/`。缓存按原图内容、脚本和编解码库版本更新，可在停止构建后清空重建。PNG 仅在无损 WebP 更小时替换，特殊色彩配置、动画和高位深图片保留原件。相同像素且色彩与方向兼容的普通图片共用最小文件。构建日志显示缓存命中数与输出体积。同步副本和笔记原图保持原样。

## Usage

```sh
# 启动开发服务
pnpm docs:dev
# 构建生产包
pnpm docs:build
# 本地预览生产服务
pnpm docs:preview
# 查看当前安装的主题与构建工具版本
pnpm list vuepress-theme-plume vuepress @vuepress/bundler-vite --depth 0
# 需要联动更新 VuePress 和主题时使用
pnpm vp-update
```

## 部署到 GitHub Pages

[部署工作流](.github/workflows/deploy.yml) 在推送到 `main` 时触发。使用 Node.js 24 和锁文件安装依赖，执行公开内容检查，分别构建 Lite（`/`）和 Pro（`/Pro/`），再合并与校验。全部通过后才把 `.deploy/site` 一次发布到 `gh-pages`。Pages 的发布来源选 `gh-pages` 分支根目录，工作流需有写入该分支的权限。

本地复现可在新的输出目录执行以下 Bash 命令。需要已安装依赖及 Chrome，可用 `CHROME_BIN` 指定浏览器。默认的 `pnpm docs:preview` 指向单版 dist，双版联调从合并目录启动。

```bash
set -e
root=".deploy/$(date +%Y%m%d%H%M%S)"
node scripts/check-deploy.mjs inputs
VUEPRESS_BASE=/ pnpm docs:build --dest "$root/lite"
VUEPRESS_BASE=/Pro/ pnpm docs:build --dest "$root/pro"
node scripts/assemble-site.mjs "$root"
node scripts/check-deploy.mjs "$root/site"
pnpm exec http-server "$root/site" -c-1
```

Lite 全站共用一张轻量背景，首次空闲下载并缓存后在当前页淡入 200 ms，再次访问直接显示。Pro 使用十张原尺寸 WebP（质量 85），当前页下载并解码后即时显示。指向领域入口时预取对应背景，空闲时逐张缓存。两版共用正文插图、字体、图标和搜索数据，正文按页面加载，搜索索引在打开面板时加载。构建使用仓库中的公开资源，无需原始笔记或 PNG 原稿。

本地可在合并后运行 `python scripts/check-backgrounds.py "$root/site"`，需要 Python 的 Playwright 包和本机 Chrome。脚本临时启动本地服务器，覆盖首访、切页、缓存失效、移动端、跨版本阅读进度与限速访问。此项独立于发布工作流。

## 文档

- [vuepress](https://vuepress.vuejs.org/)
- [vuepress-theme-plume](https://theme-plume.vuejs.press/)
