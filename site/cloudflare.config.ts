import { defineConfig } from 'cf/config'

export default defineConfig({
  accountId: '476f8d7d03e79f7fcd97a94322af93b8',
  worker: {
    name: 'softagon-relay-site',
    compatibilityDate: '2026-12-01',
    domains: ['relay.softagon.app'],
    assets: {
      htmlHandling: 'drop-trailing-slash',
      notFoundHandling: '404-page',
    },
    observability: {
      enabled: true,
    },
  },
})
