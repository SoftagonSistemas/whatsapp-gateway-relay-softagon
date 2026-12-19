import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { APIRoute } from 'astro'
import { fill } from 'virtual:fellow'

export const GET: APIRoute = () => {
  const template = readFileSync(resolve(process.cwd(), 'content/llms.md'), 'utf8')
  const body = fill(template)
  return new Response(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
    },
  })
}
