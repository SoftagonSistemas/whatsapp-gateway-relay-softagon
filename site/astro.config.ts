import fellow from '@fellowframework/astro'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://relay.softagon.app',
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
  integrations: [
    fellow({
      routes: {
        llms: false,
        llmsFull: false,
        markdown: false,
        docsJson: false,
        sitemap: false,
        linkHeader: true,
      },
      indexMarkdown: 'content/index.md',
      vars: {
        relayVersion: '0.4.15',
        repoUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon',
        releasesUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/releases',
        dockerImage: 'softagon/relay:latest',
        siteUrl: 'https://relay.softagon.app',
        grokDirectoryUrl: 'https://www.grokbottemplates.dev/templates/softagon-relay-whatsapp-assistant',
        grokImportUrl: 'https://x.ai/bot/Xe4LpCGaepuE-J2BYH363',
      },
    }),
  ],
})
