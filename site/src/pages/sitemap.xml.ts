import type { APIRoute } from 'astro'
import { RELAY_META } from '../data/relay'

export const GET: APIRoute = () => {
  const lastmod = '2026-12-19'
  const urls = [
    { loc: `${RELAY_META.siteUrl}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${RELAY_META.siteUrl}/skill.md`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${RELAY_META.siteUrl}/index.md`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${RELAY_META.siteUrl}/llms.txt`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${RELAY_META.siteUrl}/llms-full.txt`, changefreq: 'weekly', priority: '0.7' },
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
  )
  .join('\n')}
</urlset>
`
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
    },
  })
}
