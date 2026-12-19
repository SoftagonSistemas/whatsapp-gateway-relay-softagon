import type { APIRoute } from 'astro'
import { RELAY_META } from '../data/relay'

export const GET: APIRoute = () => {
  const urls = [`${RELAY_META.siteUrl}/`, `${RELAY_META.siteUrl}/index.md`, `${RELAY_META.siteUrl}/llms.txt`]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
    },
  })
}
