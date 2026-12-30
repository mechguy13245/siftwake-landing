import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve('public')
const headers = Object.fromEntries(
  JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.map(({ key, value }) => [key, value]),
)
test.use({ reducedMotion: 'reduce' })
test.beforeEach(async ({ page, javaScriptEnabled }) => {
  page.on('pageerror', (e) => {
    throw e
  })
  await page.route('https://siftwake.test/**', (route) => {
    const url = new URL(route.request().url())
    const file = path.resolve(
      root,
      '.' +
        (url.pathname === '/' ? '/index.html' : url.pathname + (path.extname(url.pathname) ? '' : '.html')),
    )
    if (!file.startsWith(root + path.sep)) return route.abort()
    return route.fulfill({ path: file, headers })
  })
  await page.goto('https://siftwake.test/')
  if (javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready)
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
    const nav = page.getByRole('navigation', { name: 'Main' })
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
    if (width < 761) await page.getByRole('button', { name: 'Open navigation' }).click()
    await nav.getByRole('link', { name: 'Pricing' }).click()
    await expect(page).toHaveURL(/#pricing$/)
    await expect(page.getByRole('heading', { name: 'A plan for your next chapter.' })).toBeInViewport()
    for (const [name, price] of [
      ['Starter', '$99'],
      ['Business', '$499'],
      ['Enterprise', '$999'],
    ]) {
      const card = page.getByRole('article', { name: name + ' plan' })
      await expect(card).toContainText(price)
      await expect(card).toContainText('USD / month')
      await expect(card.getByRole('link', { name: 'Get started with ' + name })).toHaveAttribute(
        'href',
        'https://app.siftwake.org/billing/start?plan=' + name.toLowerCase(),
      )
    }
    await expect(page.getByRole('link', { name: /^Buy .*credits(?: now)?$/ })).toHaveCount(0)
    await fits()
    for (const [button, copy, quote] of [
      ['Creative control', 'unrelated work', 'single clip'],
      ['Export & delivery', 'where the export fails', 'paid upgrade'],
      ['Correction costs', 'before a correction', 'narration'],
    ]) {
      const theme = page.getByRole('link', { name: new RegExp(button) })
      await theme.click()
      await expect(theme).toHaveAttribute('aria-current', 'true')
      await expect(page.locator('[aria-current=true]')).toHaveCount(1)
      await expect(page.locator('.finding:visible h3')).toContainText(copy)
      await expect(page.locator('.finding:visible blockquote').first()).toContainText(quote)
      await expect(page.getByRole('link', { name: 'See how we checked correction costs' })).toHaveAttribute(
        'href',
        guide + '#worked-example',
      )
      expect(new URL(page.url()).hash).toEqual(await theme.getAttribute('href'))
      await fits()
    }
    for (const item of await page.locator('details').all()) {
      await item.locator('summary').click()
      await expect(item.locator('p')).toBeVisible()
      await fits()
      await item.locator('summary').click()
      await expect(item.locator('p')).toBeHidden()
    }
    await expect(page.locator('.studio-entry')).toContainText('New here?')
    await expect(page.locator('.studio-entry').getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      'https://app.siftwake.org/?entry=signup',
    )
    await page.locator('#access-info').scrollIntoViewIfNeeded()
    await expect(page.locator('#access-info')).toBeInViewport()
    await expect(page.getByRole('link', { name: 'Studio sign in' })).toHaveCount(2)
    for (const link of await page.getByRole('link', { name: 'Studio sign in' }).all()) {
      await expect(link).toHaveAttribute('href', 'https://app.siftwake.org/')
      await expect(link).toHaveAccessibleDescription(/Sign in with your Google account.*private workspace/)
    }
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
    'https://www.siftwake.org/share.png',
  )
  await expect(page.locator('a[href^="https://github.com/"]')).toHaveCount(5)
  await expect(page.getByRole('link', { name: 'Read the sample records on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/mechguy13245/siftwake-app/blob/main/lib/server/example.ts',
  )
  await expect(page.locator('form, input, iframe')).toHaveCount(0)
  const posts = []
  page.on('request', (req) => posts.push(req.url()))
  await page.getByRole('link', { name: 'Try a sample brief' }).click()
  await expect(page).toHaveURL(/#brief$/)
  await page.getByRole('link', { name: /Creative control/ }).click()
  await page.getByRole('link', { name: /Export & delivery/ }).click()
  expect(posts).toEqual([])
  await page.getByRole('link', { name: 'Back to top', exact: true }).first().click()
  await expect(page).toHaveURL(/#top$/)
})

test('the fictional excerpts name their sources and keep observations separate from complaints', async ({
  page,
}) => {
  await expect(page.locator('#brief')).toContainText('The quotes here are read-only.')
  const costs = page.locator('#correction-costs')
  await expect(costs.locator('.split')).toHaveText(
    '13 of 37 records · 11 accounts · 1 VidLash observation · 1 Captions release note',
  )
  await expect(costs.locator('.breakdown').first()).toContainText(
    '7 complaints (4 VidLash, 2 invideo, 1 Captions), 2 neutral accounts and 2 positive experiences',
  )
  await expect(costs.locator('.breakdown').last()).toContainText(
    'separate VidLash observation, 7 of 19 creators',
  )
  await expect(costs.locator('.experiment')).toContainText('Charge the same amount in both versions.')
  await expect(costs.locator('.experiment')).toContainText('within 24 hours')
  for (const [id, problem, positive] of [
    ['correction-costs', 'VidLash · Interview', 'invideo · App review'],
    ['creative-control', 'OpusClip · Social post', 'OpusClip · App review'],
    ['export-delivery', 'VEED · App review', 'VEED · Social post'],
  ]) {
    await page.locator(`.themes a[href="#${id}"]`).click()
    await expect(page.locator('.finding:visible .account h4')).toHaveText([
      'Reported problem ' + problem,
      'Positive experience ' + positive,
    ])
  }
  const delivery = page.locator('#export-delivery')
  await expect(delivery.locator('.breakdown')).toContainText('3 describe failed or stalled exports')
  await expect(delivery.locator('.experiment')).toContainText('unverified. Reproduce a failed export')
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

const guide = '/guides/competitor-app-review-analysis'
test('direct links, reload and browser history keep the selected finding', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto('https://siftwake.test/#creative-control')
  await expect(page.locator('#creative-control h3')).toBeInViewport()
  await expect(page.locator('.finding:visible')).toHaveCount(1)
  await page.getByRole('link', { name: /Export & delivery/ }).click()
  await expect(page.locator('#export-delivery')).toBeVisible()
  await page.goBack()
  await expect(page.locator('#creative-control')).toBeVisible()
  await page.goForward()
  await page.reload()
  await expect(page.locator('#export-delivery h3')).toBeInViewport()
  await page.getByRole('link', { name: 'Try a sample brief' }).click()
  await expect(page.locator('#correction-costs')).toBeVisible()
})
test('public metadata, canonical sitemap and machine-readable names agree', async ({ page }) => {
  const origin = 'https://www.siftwake.org'
  const xml = readFileSync('public/sitemap.xml', 'utf8')
  expect(readFileSync('public/robots.txt', 'utf8')).toContain('Sitemap: ' + origin + '/sitemap.xml')
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
  const requestsGuide = '/guides/feature-request-prioritization'
  expect(urls).toEqual([origin + '/', origin + guide, origin + requestsGuide])
  for (const [i, url] of urls.entries()) {
    if (i === 1) await page.getByRole('link', { name: 'Read the guide' }).click()
    if (i === 2)
      await page.getByRole('link', { name: 'feature request prioritization guide', exact: true }).click()
    expect(new URL(page.url()).pathname).toBe(new URL(url).pathname)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url)
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url)
    await expect(page.locator('h1')).toHaveCount(1)
    const info = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
    const description = i ? info.description : info['@graph'][1].description
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description)
    if (i) {
      expect(info.mainEntityOfPage).toEqual(url)
      await expect(page.locator('h1')).toHaveText(info.headline)
      await expect(page.locator('time')).toHaveAttribute('datetime', info.datePublished)
    } else expect(info['@graph'][0]).toMatchObject({ '@type': 'WebSite', name: 'Siftwake', url })
  }
})
for (const width of [320, 390, 768, 1280]) {
  test('guide and worked example at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 850 })
    await page.getByRole('link', { name: 'See how we checked correction costs' }).click()
    await expect(page.locator('#worked-example h2')).toBeInViewport()
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1,
    )
    const counts = (await page.locator('.ledger dd').allTextContents()).map(Number)
    expect(counts).toEqual([7, 2, 2, 1, 1])
    expect(counts.reduce((a, b) => a + b, 0)).toBe(13)
    await expect(page.locator('#worked-example')).toContainText(
      '7 complaints (4 VidLash, 2 invideo, 1 Captions)',
    )
    await expect(page.locator('#worked-example')).toContainText('7 of 13 records')
    await expect(page.locator('#worked-example')).toContainText('7 of 19 creators')
    await expect(page.locator('#test-plan')).toContainText('Charge the same amount in both versions.')
    if (width === 390 || width === 1280) {
      await page.getByText('Back to top ↑').click()
      if (process.env.CAPTURE_BRAND) await page.screenshot({ path: info.outputPath('guide.png') })
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      expect(violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary])).toEqual([])
    }
    await page.getByRole('link', { name: /five about delivery/ }).click()
    await expect(page.locator('#export-delivery h3')).toBeInViewport()
  })
}
test.describe('progressive enhancement', () => {
  test.use({ javaScriptEnabled: false })
  test('every account and experiment is readable as plain HTML', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await expect(page.locator('article.finding:visible')).toHaveCount(3)
    await expect(page.locator('blockquote:visible')).toHaveCount(6)
    await expect(page.locator('#pricing .price-card:visible')).toHaveCount(3)
    await page.getByRole('link', { name: /Creative control/ }).click()
    await expect(page.locator('#creative-control h3')).toBeInViewport()
    await page.getByRole('link', { name: 'See how we checked correction costs' }).click()
    await expect(page.locator('#worked-example h2')).toBeInViewport()
  })
})

test('browser analytics keeps current credit offers and payment providers', async ({ page }) => {
  const posted = []
  await page.route('https://us.i.posthog.com/**', async (route) => {
    posted.push(JSON.parse(route.request().postData()).properties)
    await route.fulfill({ status: 200, body: '' })
  })
  await page.evaluate(() => {
    const script = document.createElement('script')
    script.src = '/helion-analytics.js'
    Object.assign(script.dataset, { product: 'siftwake', surface: 'landing', projectToken: 'phc_fixture' })
    return new Promise((resolve, reject) => {
      script.onload = () => resolve()
      script.onerror = reject
      document.head.append(script)
    })
  })
  await page.evaluate(() => {
    window.helionAnalytics('checkout opened', { offer: 'credit-50000-2999', gateway: 'kelviq' })
    window.helionAnalytics('checkout opened', { offer: 'credit-100000-4998', gateway: 'whop' })
  })
  await expect
    .poll(() => posted)
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({ offer: 'credit-50000-2999', purchase_type: 'credits', gateway: 'kelviq' }),
        expect.objectContaining({ offer: 'credit-100000-4998', purchase_type: 'credits', gateway: 'whop' }),
      ]),
    )
})
