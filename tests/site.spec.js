import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve('public')
const headers = Object.fromEntries(
  JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.map(({ key, value }) => [key, value]),
)
test.use({ reducedMotion: 'reduce' })
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
  await page.route('https://siftwake.test/**', (route) => {
    const url = new URL(route.request().url())
    const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    if (!file.startsWith(root + path.sep)) return route.abort()
    return route.fulfill({ path: file, headers })
  })
  await page.goto('https://siftwake.test/')
  await page.evaluate(() => document.fonts.ready)
})
for (const width of [320, 390, 768, 912, 1280, 1440]) {
  test('Siftwake layout and interactions at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width < 760 ? 844 : 900 })
    const fits = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(1)
    await fits()
    expect(
      await page.locator('img').evaluateAll((images) => images.every((image) => image.naturalWidth > 0)),
    ).toBe(true)
    if (process.env.CAPTURE_BRAND) await page.screenshot({ path: info.outputPath('home.png') })
    const nav = page.getByRole('navigation')
    if (width < 761) {
      await page.getByRole('button', { name: 'Open navigation' }).click()
      await expect(nav).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(nav).not.toBeVisible()
      await page.getByRole('button', { name: 'Open navigation' }).press('Enter')
      await expect(nav.getByText('Sample brief')).toBeFocused()
    }
    await nav.getByText('Sample brief').click()
    await expect(page).toHaveURL(/#brief$/)
    if (width < 761) await expect(nav).not.toBeVisible()
    for (const [button, copy, quote] of [
      ['Creative control', 'unrelated work', 'single clip'],
      ['Export & delivery', 'delivery requirements', 'paid upgrade'],
      ['Correction costs', 'before a correction', 'narration'],
    ]) {
      const theme = page.getByRole('button', { name: new RegExp(button) })
      await theme.click()
      await expect(theme).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('[aria-pressed=true]')).toHaveCount(1)
      await expect(page.locator('#finding-title')).toContainText(copy)
      await expect(page.locator('#report')).toContainText(quote)
      await fits()
    }
    for (const item of await page.locator('details').all()) {
      await item.locator('summary').click()
      await expect(item.locator('p')).toBeVisible()
      await fits()
      await item.locator('summary').click()
      await expect(item.locator('p')).toBeHidden()
    }
    await expect(page.getByRole('link', { name: 'Open studio' })).toHaveCount(2)
    for (const link of await page.getByRole('link', { name: 'Open studio' }).all())
      await expect(link).toHaveAttribute('href', 'https://siftwake-app.vercel.app/')
    expect(
      await page
        .locator('a[href^="#"]')
        .evaluateAll((items) => items.every((item) => document.getElementById(item.hash.slice(1)))),
    ).toBe(true)
    if (width === 390 || width === 1280) {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      expect(violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary])).toEqual([])
    }
  })
}

test('public studio links and the shared mark resolve without private data', async ({ page }) => {
  await expect(page).toHaveTitle(/Siftwake/)
  await expect(page.locator('link[rel=icon]')).toHaveAttribute('href', '/brand/favicon.svg')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://siftwake.vercel.app/share.png',
  )
  await expect(page.locator('a[href^="https://github.com/"]')).toHaveCount(2)
  await expect(page.locator('form, input, iframe')).toHaveCount(0)
  const posts = []
  page.on('request', (req) => posts.push(req.url()))
  await page.getByRole('link', { name: 'Try a sample brief' }).click()
  await expect(page).toHaveURL(/#brief$/)
  await page.getByRole('button', { name: /Creative control/ }).click()
  await page.getByRole('button', { name: /Export & delivery/ }).click()
  expect(posts).toEqual([])
  await page.getByRole('link', { name: 'Back to top', exact: true }).first().click()
  await expect(page).toHaveURL(/#top$/)
})

test('the studio link opens the sample itself on first mobile load', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route('https://studio.test/', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<a href="https://siftwake.test/#brief">Explore the sample brief</a>',
    }),
  )
  await page.goto('https://studio.test/')
  await page.getByRole('link', { name: 'Explore the sample brief' }).click()
  await page.waitForURL('https://siftwake.test/#brief')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.getByRole('heading', { name: 'Follow a finding.' })).toBeInViewport()
  await expect(page.locator('#brief')).toBeInViewport({ ratio: 0.5 })
})
