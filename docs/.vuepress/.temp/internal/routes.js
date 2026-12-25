export const redirects = JSON.parse("{\"/demo/bar.html\":\"/demo/5xcw9fdo/\",\"/demo/foo.html\":\"/demo/dvf6rbn6/\",\"/blog/catalog-1/article-1.html\":\"/blog/h9iewhtz/\",\"/blog/catalog-1/markdown.html\":\"/blog/tiv32qsy/\"}")

export const routes = Object.fromEntries([
  ["/", { loader: () => import(/* webpackChunkName: "index.html" */"D:/workspace/myblogplume/mysite/docs/README.md"), meta: {"title":"Home"} }],
  ["/demo/5xcw9fdo/", { loader: () => import(/* webpackChunkName: "demo_5xcw9fdo_index.html" */"D:/workspace/myblogplume/mysite/docs/demo/bar.md"), meta: {"title":"bar"} }],
  ["/demo/dvf6rbn6/", { loader: () => import(/* webpackChunkName: "demo_dvf6rbn6_index.html" */"D:/workspace/myblogplume/mysite/docs/demo/foo.md"), meta: {"title":"foo"} }],
  ["/demo/", { loader: () => import(/* webpackChunkName: "demo_index.html" */"D:/workspace/myblogplume/mysite/docs/demo/README.md"), meta: {"title":"Demo"} }],
  ["/blog/h9iewhtz/", { loader: () => import(/* webpackChunkName: "blog_h9iewhtz_index.html" */"D:/workspace/myblogplume/mysite/docs/blog/catalog-1/article-1.md"), meta: {"title":"博客文章 1"} }],
  ["/blog/tiv32qsy/", { loader: () => import(/* webpackChunkName: "blog_tiv32qsy_index.html" */"D:/workspace/myblogplume/mysite/docs/blog/catalog-1/markdown.md"), meta: {"title":"Markdown"} }],
  ["/404.html", { loader: () => import(/* webpackChunkName: "404.html" */"D:/workspace/myblogplume/mysite/docs/.vuepress/.temp/pages/404.html.vue"), meta: {"title":""} }],
  ["/blog/", { loader: () => import(/* webpackChunkName: "blog_index.html" */"D:/workspace/myblogplume/mysite/docs/.vuepress/.temp/pages/blog/index.html.vue"), meta: {"title":"Blog"} }],
  ["/blog/tags/", { loader: () => import(/* webpackChunkName: "blog_tags_index.html" */"D:/workspace/myblogplume/mysite/docs/.vuepress/.temp/pages/blog/tags/index.html.vue"), meta: {"title":"标签"} }],
  ["/blog/archives/", { loader: () => import(/* webpackChunkName: "blog_archives_index.html" */"D:/workspace/myblogplume/mysite/docs/.vuepress/.temp/pages/blog/archives/index.html.vue"), meta: {"title":"归档"} }],
  ["/blog/categories/", { loader: () => import(/* webpackChunkName: "blog_categories_index.html" */"D:/workspace/myblogplume/mysite/docs/.vuepress/.temp/pages/blog/categories/index.html.vue"), meta: {"title":"分类"} }],
]);
