import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const token = process.env.POSTHOG_PROJECT_TOKEN ?? ''
if (token && !/^phc_[A-Za-z0-9_-]+$/.test(token)) throw new Error('Invalid PostHog project token.')
cpSync('public', 'dist', { recursive: true })

function configurePages(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) configurePages(path)
    else if (entry.name.endsWith('.html')) {
      writeFileSync(path, readFileSync(path, 'utf8').replace('__POSTHOG_PROJECT_TOKEN__', token))
    }
  }
}
configurePages('dist')
