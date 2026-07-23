/**
 * NimSplit product demo recorder
 * Records a mobile walkthrough with on-screen captions.
 */
import { chromium, devices } from 'playwright'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.resolve(__dirname, '../demo-output')
const BASE = 'http://127.0.0.1:4173'

async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms))
}

async function setCaption(page: import('playwright').Page, text: string) {
  await page.evaluate((caption) => {
    let el = document.getElementById('demo-caption')
    if (!el) {
      el = document.createElement('div')
      el.id = 'demo-caption'
      el.style.cssText = `
        position: fixed; left: 12px; right: 12px; top: 12px; z-index: 99999;
        padding: 10px 14px; border-radius: 14px;
        background: rgba(11,16,38,0.92); border: 1px solid rgba(5,130,202,0.45);
        color: #f4f7ff; font: 600 13px/1.35 Manrope, system-ui, sans-serif;
        box-shadow: 0 10px 30px rgba(0,0,0,0.35);
        pointer-events: none; letter-spacing: 0.01em;
      `
      document.body.appendChild(el)
    }
    el.textContent = caption
  }, text)
}

async function tap(page: import('playwright').Page, selector: string) {
  const loc = page.locator(selector).first()
  await loc.waitFor({ state: 'visible', timeout: 15000 })
  await loc.click({ force: true })
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  // Reset demo storage for a clean walkthrough
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    ...devices['iPhone 13'],
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 390, height: 844 },
    },
    colorScheme: 'dark',
  })

  const page = await context.newPage()
  await page.addInitScript(() => {
    localStorage.clear()
  })

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await sleep(1200)
  await setCaption(page, '1/7  Opening NimSplit Mini App')
  await sleep(1800)

  // Demo mode gate
  const demoBtn = page.getByRole('button', { name: /continue in demo mode/i })
  if (await demoBtn.isVisible().catch(() => false)) {
    await setCaption(page, '2/7  Connect wallet — or continue in demo mode')
    await sleep(1400)
    await demoBtn.click()
    await sleep(1200)
  }

  await page.waitForSelector('text=Active splits', { timeout: 15000 })
  await setCaption(page, '3/7  Home — active group splits')
  await sleep(2200)

  // Open Berlin Weekend
  await setCaption(page, 'Open a split to see who owes whom')
  await sleep(800)
  await tap(page, 'text=Berlin Weekend')
  await page.waitForSelector('text=Who owes whom', { timeout: 10000 })
  await sleep(1600)

  await setCaption(page, '4/7  Split detail — balances & expenses')
  await page.evaluate(() => window.scrollTo({ top: 280, behavior: 'smooth' }))
  await sleep(1800)
  await page.evaluate(() => window.scrollTo({ top: 560, behavior: 'smooth' }))
  await sleep(1600)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
  await sleep(900)

  // Share
  await setCaption(page, 'Copy a shareable split link')
  const shareBtn = page.locator('button[aria-label="Share"], button[aria-label="Copy link"]').first()
  if (await shareBtn.isVisible().catch(() => false)) {
    await shareBtn.click()
    await sleep(1200)
  }

  // Settle
  await setCaption(page, '5/7  Settle — one-tap Pay Share')
  await sleep(700)
  await tap(page, 'text=Pay your share')
  await page.waitForSelector('text=Settle up', { timeout: 10000 })
  await sleep(1500)

  const payBtn = page.getByRole('button', { name: /pay share/i }).first()
  if (await payBtn.isVisible().catch(() => false)) {
    await setCaption(page, 'Paying with Nimiq fast settlement…')
    await payBtn.click()
    await sleep(2200)
    await setCaption(page, 'Payment recorded — confetti! ✨')
    await sleep(2200)
  } else {
    await setCaption(page, 'All settled — nothing left to pay')
    await sleep(1800)
  }

  // New Split
  await setCaption(page, '6/7  Create a new split')
  await page.goto(`${BASE}/#/new`, { waitUntil: 'domcontentloaded' })
  await sleep(1000)
  await setCaption(page, 'Add title, people, expenses & receipt AI')
  await page.getByPlaceholder(/team dinner|title/i).first().fill('Hackathon Pizza')
  await sleep(700)
  await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'smooth' }))
  await sleep(1400)
  await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'smooth' }))
  await sleep(1400)

  // History
  await page.goto(`${BASE}/#/history`, { waitUntil: 'domcontentloaded' })
  await setCaption(page, '7/7  History of settled splits')
  await sleep(2200)

  // Wallet
  await page.goto(`${BASE}/#/wallet`, { waitUntil: 'domcontentloaded' })
  await setCaption(page, 'Wallet — accounts, sync status, disconnect')
  await sleep(2200)

  // Home finale
  await page.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded' })
  await setCaption(page, 'NimSplit — split expenses. Settle instantly.')
  await sleep(2500)

  const videoPath = await page.video()?.path()
  await context.close()
  await browser.close()

  if (!videoPath) throw new Error('No video recorded')
  const target = path.join(OUT_DIR, 'nimsplit-demo-raw.webm')
  fs.renameSync(videoPath, target)
  console.log(JSON.stringify({ rawVideo: target }))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
