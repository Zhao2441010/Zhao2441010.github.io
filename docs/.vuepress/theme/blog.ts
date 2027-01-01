import posts from '../../generated/data/blog.json'

export { posts }
export const blogTitle = '思考与分享'
export const pageSize = 10
export const pageCount = Math.max(1, Math.ceil(posts.length / pageSize))

export function listPath(page: number) {
  return page > 1 ? '/blog/page/' + page + '/' : '/blog/'
}

export function pagePosts(page: number) {
  return posts.slice((page - 1) * pageSize, page * pageSize)
}

// 保留负起点，使头几篇缺失的前邻不会被后面的文章补齐。
export function windowPosts(start: number) {
  return posts.slice(Math.max(0, start), start + pageSize)
}
