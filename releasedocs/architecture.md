# 站点架构

[使用指南](README.md) · [内容与插图](content.md) · [笔记同步](sync.md) · [构建与部署](deployment.md)

本站使用 VuePress 和 Plume 生成静态页面，Vue 组件负责导航、搜索、阅读和版本切换。内容维护分为两个独立步骤。站主在本机将笔记同步为公开副本，开发者和部署工作流从仓库副本构建网站。只修改主题或复现已提交的站点时，可以从第二步开始。

## 数据如何到达页面

```text
本机笔记库 + config/knowledge.yaml
    │  手动同步，关联 config/domains.json 中的领域
    ▼
docs/generated/    文章副本、目录、博客列表、插图、迁移后的历史表
    │
    ├── docs/README.md 与 docs/resume/README.md 提供手写页面
    ├── config/domains.json 提供领域顺序、名称及背景映射
    ▼
VuePress + Plume + 自定义布局
    ├── Lite  基路径 /
    └── Pro   基路径 /Pro/
            ↓  合并并核对公共文件
发布目录    /  +  /Pro/  +  /shared/
```

| 输入或处理环节 | 作用 |
| --- | --- |
| [公开领域配置](../config/domains.json) | `slug` 关联领域网址和本机来源，`name` 用于展示，`panorama` 指定 Pro 背景。数组顺序决定导航顺序。 |
| [扫描](../scripts/sync/scanner.ts) → [生成](../scripts/sync/generator.ts) → [写入](../scripts/sync/writer.ts) | 读取本机规则和源文，计算完整目标集合，校验后只写入差异。详见[同步指南](sync.md)。 |
| [生成数据](../docs/generated/data/) | `trees.json` 提供各领域可见目录，`blog.json` 提供可见博客列表。正式接管后，`history.json` 按永久 ID 跟踪当前和曾经所属的栏目。 |
| [VuePress 配置](../docs/.vuepress/config.ts) | 加载文章和手写页面，动态生成领域概览及博客分页。排除 `docs/demo/` 和 `docs/blog/catalog-1/` 示例。 |
| [资源准备](../docs/.vuepress/resources.ts) | 准备搜索索引、插图、图标及版本背景。生产构建会按实际引用执行[插图打包](content.md#生产构建如何选图)。 |
| [合并脚本](../scripts/assemble-site.mjs) | 核对两版共享文件的名称和字节，再合并为一个站点。最终由[发布检查](../scripts/check-deploy.mjs)核对页面、资源和深层地址。 |

## 网址与文章身份

下表给出 Lite 的路径。Pro 在相同路径前加 `/Pro`，公共资源始终从站点根目录的 `/shared/` 读取。

| 页面 | 路径 | 布局或入口 |
| --- | --- | --- |
| 首页 | `/` | [HomeLayout](../docs/.vuepress/theme/HomeLayout.vue) |
| 领域概览 | `/knowledge/{slug}/` | [KnowledgeLayout](../docs/.vuepress/theme/KnowledgeLayout.vue) |
| 知识库文章 | `/article/{id}/` | [阅读框架](../docs/.vuepress/theme/components/ReadingFrame.vue) |
| 博客列表 | `/blog/`，第 2 页起为 `/blog/page/{n}/` | [BlogLayout](../docs/.vuepress/theme/BlogLayout.vue) |
| 博客文章 | `/blog/{id}/` | 与知识库共用阅读框架 |
| 个人简历 | `/resume/` | [ResumeLayout](../docs/.vuepress/theme/ResumeLayout.vue) |
| 错误页 | `/404.html` | [NotFound](../docs/.vuepress/theme/NotFound.vue) |

例如，把 `/article/943c2cdf/` 对应的笔记从一个知识库领域移到另一个领域，只会改变归属、目录和面包屑。若在正式接管后将它移到博客，地址会变为 `/blog/943c2cdf/`。统一错误页可根据[历史记录](../docs/.vuepress/theme/history.ts)处理旧地址，保留版本、查询参数和锚点。静态服务器首次响应仍可能是 HTTP 404，跳转由浏览器执行。

旧快照没有历史表时，发布检查使用 Git 第一父提交链核对历史路径，客户端使用空历史表。已有 `bodyHash` 的正式副本必须配套有效的历史表，切勿删除该表来切回旧模式。

## 浏览器负责什么

- [导航](../docs/.vuepress/theme/components/SiteHeader.vue)和[版本切换](../docs/.vuepress/theme/useVersion.ts)根据当前页面生成另一版地址。两个版本分别构建，切换时重新加载目标页面。
- [搜索索引](../docs/.vuepress/searchIndex.ts)取自可见目录和博客列表。浏览器打开[搜索面板](../docs/.vuepress/theme/components/SearchPanel.vue)后加载索引，按标题、目录和正文等字段[本地匹配](../docs/.vuepress/theme/search.ts)。
- [阅读逻辑](../docs/.vuepress/theme/useReading.ts)按文章 ID 保存滚动比例。正文插图提前预留宽高，减少图片加载时的内容位移。
- [背景加载](../docs/.vuepress/theme/useBackground.ts)按版本选择资源。Lite 空闲时加载单张背景，[Pro](../docs/.vuepress/theme/proBackground.ts) 优先获取当前页背景，再预取其他背景。浏览器背景缓存与构建机的插图缓存互相独立。

## 文件边界

| 文件 | 维护方式 |
| --- | --- |
| `docs/.vuepress/`、`config/domains.json`、`scripts/`、`releasedocs/` | 随源码维护。公开说明位于站点内容目录之外。 |
| `docs/generated/` | 由同步程序维护。文章、索引、历史表和插图副本一起提交，避免新旧数据混用。 |
| `config/knowledge.yaml`、`.sync/` | 仅在站主本机使用，含来源路径、身份记录和备份。不要提交或部署。 |
| `docs/.vuepress/.temp/`、`docs/.vuepress/.cache/`、`.cache/article-images/` | 可再生成的临时文件和缓存。开发、Lite、Pro 的 VuePress 目录分开，两版共用插图缓存。 |
| `docs/.vuepress/dist/`、`.deploy/` | 本地生成的单版和双版输出。发布时只使用通过校验的合并目录。 |
