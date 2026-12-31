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
```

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

主题已创建 github actions: `.github/workflows/docs-deploy.yml`，你还需要在 github 仓库中进行以下设置：

- [ ] `settings > Actions > General`，拉到页面底部，在 `Workflow permissions` 下，勾选 `Read and write permissions`，并点击保存按钮

- [ ] `settings > Pages`, 在 `Build and deployment` 中，`Source` 选择 `Deploy from a branch`, `Branch` 选择 `gh-pages`，并点击保存按钮
  (首次创建可能没有 `gh-pages`分支，你可以先完成上面的设置后，推送一次代码到主分支，等待 `github actions` 完成后再进行设置)

- [ ] 修改 `docs/.vuepress/config.ts` 中的 `base` 选项：
  - 如果你准备发布到 `https://<USERNAME>.github.io/` ，你可以省略这一步，因为 `base` 默认就是 `"/"` 。
  - 如果你准备发布到 `https://<USERNAME>.github.io/<REPO>/` ，也就是说你的仓库地址是 `https://github.com/<USERNAME>/<REPO>` ，则将 `base` 设置为 `"/<REPO>/"`。

如需要自定义域名，请查看 [Github Pages 文档](https://docs.github.com/zh/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages)

## 文档

- [vuepress](https://vuepress.vuejs.org/)
- [vuepress-theme-plume](https://theme-plume.vuejs.press/)
