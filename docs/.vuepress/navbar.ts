import config from '../../config/domains.json'

export const domains = config.map(({ slug, ...options }) => ({
  slug, ...options, path: '/knowledge/' + slug + '/',
}))
