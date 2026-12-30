import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import type { FullConfig } from '@playwright/test'
import { preview } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const viteCli = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url))
const outDir = 'test-results/browser-site'

export default async function startVite(config: FullConfig) {
  const url = new URL(config.projects[0].use.baseURL!)
  execFileSync(process.execPath, [viteCli, 'build', '--outDir', outDir], {
    cwd: root,
    env: { ...process.env, VITE_TURNSTILE_SITE_KEY: '1x00000000000000000000AA' },
    stdio: 'inherit',
  })
  const server = await preview({
    root,
    configFile: false,
    build: { outDir },
    preview: { host: url.hostname, port: Number(url.port), strictPort: true },
  })
  return () => new Promise<void>((resolve, reject) => {
    server.httpServer.close((error) => error ? reject(error) : resolve())
  })
}
