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
| Python | `3.13`（生产构建与插图测试） |
| Pillow | [`13.0.0`](./scripts/requirements-images.txt)（生产构建与插图测试） |

升级前运行 `npm view vuepress-theme-plume@latest version peerDependencies.vuepress engines.node`，核对目标版本对 VuePress 和 Node.js 的要求。升级后检查 [package.json](./package.json) 和 [pnpm-lock.yaml](./pnpm-lock.yaml)，再分别验证 Lite 和 Pro 构建。

## Install

本地开发预览只需安装前端依赖。

```sh
pnpm install
```

首次构建 Lite 或 Pro 前，使用 Python 3.13 安装 Pillow 并运行[插图测试](./scripts/test_article_images.py)。

```sh
python -m pip install --only-binary=:all: -r scripts/requirements-images.txt
python -B -m unittest discover -s scripts -p test_article_images.py
```

构建默认调用 `python`。如使用其他解释器，请用它执行以上两条命令，并将环境变量 `PYTHON` 设为该解释器的路径。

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

## 正文插图

源笔记以 `![示意图](picture/示意图.png)` 引用同级 `picture/` 下的插图。同步时按文件内容去重，保留原图字节。请将 [`docs/generated/assets/`](./docs/generated/assets/) 中的副本与文章一同提交。开发预览直接使用这些副本。

生产构建由 [VuePress](./docs/.vuepress/resources.ts) 调用[插图处理脚本](./scripts/article_images.py)，只处理正文实际引用的副本。普通 PNG 转为无损 WebP 后，只有文件更小且尺寸、解码后的 RGBA 像素完全一致时才采用。JPEG 不重新编码。动画、高位深 PNG、带 ICC 或 EXIF 的图片保留原件。符合条件且尺寸、像素、色彩信息一致的图片共用最小文件，发布到 `/shared/images/`。原图和同步副本保持不变。

Lite 与 Pro 共用项目根目录的 `.cache/article-images/`。原图内容、扩展名、处理脚本或编解码库版本变化时，相关条目会重新计算。缓存缺失或校验失败时自动重建。如需全部重算，停止两版构建后只清空该目录，再运行 `pnpm docs:build`。

2027-01-02 本机第二次构建的日志示例为 `正文插图 15 → 14，缓存命中 15，3027105 → 851746 字节`。15 个不同的输入文件全部命中缓存，15 处引用共用 14 个发布文件。插图文件总体积减少 71.86%，该比例仅衡量文件大小，浏览器解码后的内存占用需另行测量。

## 部署到 GitHub Pages

[部署工作流](.github/workflows/deploy.yml) 在推送到 `main` 时触发。工作流使用 Node.js 24 和 Python 3.13 安装锁定的依赖，运行插图测试，尝试恢复插图缓存。公开内容检查通过后，分别构建 Lite（`/`）和 Pro（`/Pro/`），再合并与校验。全部通过后才把 `.deploy/site` 一次发布到 `gh-pages`。Pages 的发布来源选 `gh-pages` 分支根目录，工作流需有写入该分支的权限。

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

Lite 全站共用一张轻量背景，首次空闲下载并缓存后在当前页淡入 200 ms，再次访问直接显示。Pro 使用十张原尺寸 WebP（质量 85），当前页下载并解码后即时显示。指向领域入口时预取对应背景，空闲时逐张缓存。两版共用正文插图、字体、图标和搜索数据，正文按页面加载，搜索索引在打开面板时加载。构建读取仓库中已提交的文章、插图副本和背景资源，无需访问本机源笔记或背景设计原稿。

本地可在合并后运行 `python scripts/check-backgrounds.py "$root/site"`，需要 Python 的 Playwright 包和本机 Chrome。脚本临时启动本地服务器，覆盖首访、切页、缓存失效、移动端、跨版本阅读进度与限速访问。此项独立于发布工作流。

## 文档

- [vuepress](https://vuepress.vuejs.org/)
- [vuepress-theme-plume](https://theme-plume.vuejs.press/)
