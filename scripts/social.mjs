import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.route('https://siftwake.test/**', (route) => {
    const pathname = new URL(route.request().url()).pathname
    if (pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en">
    <link rel="stylesheet" href="/brand/tokens.css">
    <link rel="stylesheet" href="/site.css">
    <style>
    body{width:1200px;height:630px;padding:80px;background:#5145e5;color:white;overflow:hidden;position:relative;}
    body::after{content:'';position:absolute;width:1340px;height:580px;background:url('/brand/wake.svg') center/contain no-repeat;left:313px;top:51px;transform:rotate(-58deg)}
    h1{font-size:107px;line-height:.98;letter-spacing:-.054em;margin:88px 0 30px;}
    h1 span{color:#D9F67E}
    p{font-size:25px;max-width:620px}
    </style>
    <body><img width="238" src="/brand/lockup-reverse.svg" alt="Siftwake"><h1>Know what to<br><span>build next.</span></h1>
    <p>Competitive research for app teams</p></body></html>`,
      })
    return route.fulfill({ path: resolve('public', '.' + pathname) })
  })
  await page.goto('https://siftwake.test/')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'public/share.png' })
} finally {
  await browser.close()
}
