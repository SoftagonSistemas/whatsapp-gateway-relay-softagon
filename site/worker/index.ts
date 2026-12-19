interface Env {
  ASSETS: {
    fetch(request: Request | string): Promise<Response>
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const accept = request.headers.get('accept') ?? ''

    // Content negotiation (RFC-style Markdown for Agents):
    // When an AI client sends `Accept: text/markdown` to `/`, serve `/index.md`.
    if (
      (request.method === 'GET' || request.method === 'HEAD') &&
      (url.pathname === '/' || url.pathname === '') &&
      accept.toLowerCase().includes('text/markdown')
    ) {
      const mdUrl = new URL('/index.md', url)
      const mdRes = await env.ASSETS.fetch(new Request(mdUrl.toString(), { method: request.method }))
      const headers = new Headers(mdRes.headers)
      headers.set('content-type', 'text/markdown; charset=utf-8')
      headers.set('vary', 'Accept')
      headers.set('access-control-allow-origin', '*')
      headers.set(
        'link',
        '</skill.md>; rel="describedby"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain", </llms-full.txt>; rel="describedby"; type="text/plain", </.well-known/agent-skills/index.json>; rel="describedby"; type="application/json"',
      )
      return new Response(mdRes.body, { status: mdRes.status, headers })
    }

    const res = await env.ASSETS.fetch(request)
    if (url.pathname === '/' || url.pathname === '') {
      const headers = new Headers(res.headers)
      headers.append('vary', 'Accept')
      return new Response(res.body, { status: res.status, headers })
    }
    return res
  },
}
