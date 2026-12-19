import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { APIRoute } from 'astro'
import { RELAY_META } from '../../../data/relay'

export const GET: APIRoute = () => {
  const skillBytes = readFileSync(resolve(process.cwd(), '../SKILL.md'))
  const digest = `sha256:${createHash('sha256').update(skillBytes).digest('hex')}`

  const index = {
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [
      {
        name: 'softagon-relay',
        type: 'skill-md',
        description:
          'Install, configure, verify, and pair Softagon Relay — a free, self-hosted WhatsApp gateway so AI assistants can read chats, transcribe voice notes offline, and reply privately.',
        url: RELAY_META.skillUrl,
        digest,
      },
    ],
  }

  return new Response(JSON.stringify(index, null, 2) + '\n', {
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  })
}
