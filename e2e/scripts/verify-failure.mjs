import { spawnSync } from 'node:child_process'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// A disposable failure configuration does not add a sixth permanent E2E test.
// Exercise the real suite's failure path through an intentionally impossible assertion.
const root = fileURLToPath(new URL('../', import.meta.url))
const { writeFile, unlink } = await import('node:fs/promises')
const fixture = new URL('../tests/failure-proof.spec.ts', import.meta.url)
await writeFile(fixture, `import { test, expect } from '@playwright/test'\ntest('nameren neuspeh za dokaz videa', async ({ page }) => { await page.goto('/'); await expect(page.getByRole('heading', { name: 'Namerno neobstoječ naslov' })).toBeVisible({ timeout: 1000 }) })\n`)
try {
  const result = spawnSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', 'failure-proof.spec.ts', '--output=test-results/failure-proof'], { cwd: root, stdio: 'inherit' })
  if (result.status !== 1) throw new Error(`Expected test failure (1), got ${result.status}`)
  const entries = await readdir(new URL('../test-results/failure-proof/', import.meta.url), { recursive: true })
  const video = entries.find(name => name.endsWith('.webm'))
  if (!video || !(await readFile(new URL(`../test-results/failure-proof/${video.replaceAll('\\', '/')}`, import.meta.url))).length) throw new Error('Failed test did not preserve a video.')
  console.log('Confirmed: failing test returns exit code 1 and retains a non-empty WebM video.')
} finally {
  await unlink(fixture)
}
