import { ViteSSG } from 'vite-ssg'
import App from './App.vue'
import { routes, scrollBehavior } from './router'
import { blogSlugs } from './data/blog'
import { normalizeSitePath } from './config/site'
import './style.css'

export const createApp = ViteSSG(
  App,
  { routes, scrollBehavior },
  (ctx) => {
    // Keep the crawl graph on the same trailing-slash URL variant that
    // GitHub Pages serves for directory routes.
    ctx.router.beforeEach((to) => {
      const normalizedPath = normalizeSitePath(to.path)
      if (to.path === normalizedPath) return true
      return {
        path: normalizedPath,
        query: to.query,
        hash: to.hash,
        replace: true,
      }
    })
  },
)

export function includedRoutes(_paths: string[], routeRecords: typeof routes) {
  return routeRecords.flatMap((route) => {
    if (route.name === 'blog-article') return blogSlugs.map((slug) => `/blog/${slug}/`)
    return route.path
  })
}
