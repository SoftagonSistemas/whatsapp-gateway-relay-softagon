import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { APIRoute } from 'astro'

export const GET: APIRoute = () => {
  const body = readFileSync(resolve(process.cwd(), '../SKILL.md'), 'utf8')
  return new Response(body, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
    },
  })
}
