import type { APIRoute } from 'astro'
import { RELAY_META } from '../../../data/relay'

export const GET: APIRoute = () => {
  const card = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: 'br.com.softagon/relay',
    title: 'Softagon Relay MCP Server',
    version: RELAY_META.version,
    description:
      'Self-hosted local MCP server (rmcp) connecting AI agents to personal and Business WhatsApp accounts with 30 tools, offline Whisper transcription, audit logging, and destructive actions blocked by default.',
    websiteUrl: RELAY_META.siteUrl,
    repository: {
      url: RELAY_META.repoUrl,
      source: 'github',
    },
    remotes: [
      {
        type: 'streamable-http',
        url: 'http://127.0.0.1:8091/mcp',
        headers: [
          {
            name: 'Authorization',
            description: 'Bearer <RELAY_API_KEY read from chmod 600 .api_key file>',
            isSecret: true,
          },
        ],
      },
    ],
    _meta: {
      deployment: 'self-hosted-loopback',
      stdioCommand: 'softagon-relay mcp --stdio',
      installSkill: RELAY_META.skillUrl,
      fullReference: `${RELAY_META.siteUrl}/llms-full.txt`,
    },
  }

  return new Response(JSON.stringify(card, null, 2) + '\n', {
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  })
}
