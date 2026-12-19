import { defineConfig } from 'cf/config'
import * as entrypoint from './worker/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  accountId: '476f8d7d03e79f7fcd97a94322af93b8',
  worker: {
    name: 'softagon-relay-site',
    entrypoint,
    compatibilityDate: '2026-12-01',
    domains: ['relay.softagon.app'],
    assets: {
      htmlHandling: 'drop-trailing-slash',
      notFoundHandling: '404-page',
      runWorkerFirst: ['/'],
    },
    observability: {
      enabled: true,
    },
  },
})
