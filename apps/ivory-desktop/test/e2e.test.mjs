/**
 * Ivory Tower Desktop — Fast 5-Test Playwright Electron E2E Smoke Suite (<30s).
 *
 * Uses `playwright-core` `_electron.launch` (drives Electron's own bundled Chromium —
 * zero external browser downloads, zero LLM calls, zero vision/screenshot tokens).
 *
 * Catches real desktop/UI regressions before shipping:
 *   1. Boot + all 6 Studio HTTP modules live + zero uncaught page errors
 *   2. Direct-on-paper worksheet render with vector checkboxes (☐ ☑ ☒) + click-to-edit
 *   3. Light & Dark mode (`body[data-ds-dark-theme]`) WCAG contrast audit (≥ 4.5:1)
 *   4. 16:10 MacBook Pro (1280×800, 1440×900) & minWidth (960×640) viewport geometry
 *   5. Zero failed /api/* requests + clean host teardown
 */
import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright-core'

const __dirname = dirname(fileURLToPath(import.meta.url))
const APP_ROOT = resolve(__dirname, '..')
const require = createRequire(import.meta.url)

/** Parse CSS `rgb(r, g, b)` / `rgba(r, g, b, a)` into `[r, g, b, a]`. */
function parseRgba(cssColor) {
  const m = String(cssColor || '').match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/)
  if (!m) return null
  return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1]
}

/** Alpha-composite foreground `[r,g,b,a]` over opaque background `[r,g,b]`. */
function compositeOver(fg, bg) {
  const a = fg[3] ?? 1
  return [
    Math.round(fg[0] * a + bg[0] * (1 - a)),
    Math.round(fg[1] * a + bg[1] * (1 - a)),
    Math.round(fg[2] * a + bg[2] * (1 - a)),
  ]
}

/** WCAG 2.1 relative luminance & contrast ratio. */
function relativeLuminance([r, g, b]) {
  const lin = [r, g, b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
}

function contrastRatio(fgRgb, bgRgb) {
  const l1 = relativeLuminance(fgRgb)
  const l2 = relativeLuminance(bgRgb)
  const hi = Math.max(l1, l2)
  const lo = Math.min(l1, l2)
  return (hi + 0.05) / (lo + 0.05)
}

describe('Ivory Tower Desktop — Electron E2E Smoke (5 gates)', { timeout: 60_000 }, () => {
  let tmpRoot
  let electronApp
  let page
  const pageErrors = []
  const failedApiResponses = []

  before(async () => {
    tmpRoot = mkdtempSync(join(tmpdir(), 'ivory-e2e-'))
    const dshHome = join(tmpRoot, 'Ivory Tower', 'dsh-home')
    const coursesRoot = join(tmpRoot, 'IvoryTower', 'Courses')
    const userDataDir = join(tmpRoot, 'electron-userdata')
    const executablePath = process.env.IVORY_E2E_EXECUTABLE || require('electron')
    const args = process.env.IVORY_E2E_EXECUTABLE
      ? [`--user-data-dir=${userDataDir}`, '--no-sandbox']
      : [APP_ROOT, `--user-data-dir=${userDataDir}`, '--no-sandbox']

    electronApp = await electron.launch({
      executablePath,
      args,
      env: {
        ...process.env,
        IVORY_DESKTOP_E2E: '1',
        DSH_IVORY_HOME: dshHome,
        IVORY_COURSES_ROOT: coursesRoot,
      },
      timeout: 30_000,
    })

    page = await electronApp.firstWindow()
    page.on('pageerror', (err) => pageErrors.push(err.message || String(err)))
    page.on('response', (res) => {
      const url = res.url()
      if (url.includes('/api/') && res.status() >= 400) {
        failedApiResponses.push(`${res.status()} ${url}`)
      }
    })

    // Wait for Electron splash to transition to the live localhost dsh Studio origin
    await page.waitForFunction(
      () => window.location.protocol === 'http:' && window.location.hostname === '127.0.0.1',
      undefined,
      { timeout: 25_000 },
    )
    // Wait for Studio shell stylesheet to mount
    await page.waitForSelector('style[data-ivory-shell], .ivory-status-bar, .ivory-shelf', {
      timeout: 15_000,
    })
  })

  after(async () => {
    if (electronApp) {
      await electronApp.close()
    }
    if (tmpRoot) {
      rmSync(tmpRoot, { recursive: true, force: true })
    }
  })

  it('1. boots cleanly with all 8 Studio HTTP modules live (incl. echo & headless cache-pilot) and zero uncaught page errors', async () => {
    const endpoints = [
      '/api/ivory-shell/status',
      '/api/regisseur/health',
      '/api/fundus/health',
      '/api/plates/health',
      '/api/galley/health',
      '/api/morgue/health',
      '/api/echo/health',
      '/api/cache-pilot/health',
    ]
    const results = await page.evaluate(async (eps) => {
      const out = []
      for (const ep of eps) {
        const res = await fetch(ep, { cache: 'no-store' })
        const body = await res.json().catch(() => null)
        out.push({
          ep,
          status: res.status,
          ok: Boolean(body?.ok),
          observerErrors: typeof body?.observerErrors === 'number' ? body.observerErrors : 0,
          uiMode: body?.uiMode ?? null,
        })
      }
      return out
    }, endpoints)

    for (const r of results) {
      assert.equal(r.status, 200, `${r.ep} expected HTTP 200, got ${r.status}`)
      assert.equal(r.ok, true, `${r.ep} expected ok: true`)
      assert.equal(r.observerErrors, 0, `${r.ep} expected observerErrors === 0, got ${r.observerErrors}`)
    }
    const cachePilotHealth = results.find((r) => r.ep === '/api/cache-pilot/health')
    assert.equal(cachePilotHealth?.uiMode, 'headless', 'dsh-cache-pilot must boot in calm headless mode in Ivory Desktop')
    assert.equal(
      await page.locator('[data-cache-pilot-pill]').count(),
      0,
      'headless dsh-cache-pilot must render zero dock pills on the calm Paper desk',
    )
    assert.deepEqual(pageErrors, [], `unexpected page errors: ${pageErrors.join('; ')}`)
  })

  it('2. opens worksheet, edits checkboxes (☐ ☑ ☒) directly on paper, and renders vector boxes', async () => {
    // Open the Galley workbench via the bottom status bar organ tab
    const galleyTab = page.locator('.ivory-organ-tab').first()
    await galleyTab.waitFor({ state: 'visible', timeout: 10_000 })
    await galleyTab.click()

    // Create a fresh worksheet via Galley's empty-state template button
    const openWorksheetBtn = page.locator('[data-testid="galley-open-worksheet"]')
    await openWorksheetBtn.waitFor({ state: 'visible', timeout: 10_000 })
    await openWorksheetBtn.click()

    await page.waitForSelector('[data-testid="galley-proof-page-1"]', { timeout: 15_000 })
    const compileErr = await page.locator('[data-testid="galley-compile-error"]').count()
    assert.equal(compileErr, 0, 'worksheet must compile with zero Typst errors')

    // Click a non-header hit-band on paper to open the floating direct-on-paper BlockEditor
    const hitBands = page.locator('[data-testid^="galley-hitband-"]')
    const bandCount = await hitBands.count()
    assert.ok(bandCount >= 2, `expected >= 2 paper hit-bands, got ${bandCount}`)
    await hitBands.nth(1).click()

    await page.waitForSelector('[data-testid="galley-paper-overlay"]', { timeout: 5_000 })
    const textarea = page.locator('[data-testid="galley-paper-overlay"] textarea').first()
    await textarea.waitFor({ state: 'visible', timeout: 5_000 })

    // Type Unicode ballot-box checkboxes and commit via Ctrl/Cmd+Enter
    const checkboxText = 'Kreuze an: ☐ Option A  ☑ Option B  ☒ Option C'
    await textarea.fill(checkboxText)
    await textarea.press(process.platform === 'darwin' ? 'Meta+Enter' : 'Control+Enter')

    // Wait for Typst re-render with vector shapes for the 3 checkboxes
    await page.waitForFunction(
      () => {
        const svg = document.querySelector('[data-testid="galley-proof-page-1"] svg.typst-doc')
        if (!svg) return false
        return svg.querySelectorAll('path.typst-shape').length >= 4
      },
      undefined,
      { timeout: 10_000 },
    )
    const compileErrAfter = await page.locator('[data-testid="galley-compile-error"]').count()
    assert.equal(compileErrAfter, 0, 'checkbox worksheet must compile with zero Typst errors')
  })

  it('3. maintains >= 4.5:1 text contrast in both Light and Dark (body[data-ds-dark-theme]) modes', async () => {
    const sampleContrast = async (dark) => {
      return page.evaluate((isDark) => {
        document.body.toggleAttribute('data-ds-dark-theme', isDark)
        // Force style recalc
        void document.body.offsetHeight

        const resolveEffectiveBg = (el) => {
          let cur = el
          while (cur) {
            const bg = getComputedStyle(cur).backgroundColor
            const m = bg.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/)
            if (m && (m[4] === undefined || Number(m[4]) > 0.5)) {
              return bg
            }
            cur = cur.parentElement
          }
          return getComputedStyle(document.body).backgroundColor
        }

        const overlay = document.querySelector('[data-testid="galley-paper-overlay"]')
        const textarea = overlay?.querySelector('textarea')
        return {
          dark: isDark,
          paperVar: getComputedStyle(document.body).getPropertyValue('--ivory-paper').trim(),
          inkVar: getComputedStyle(document.body).getPropertyValue('--ivory-ink').trim(),
          overlayColor: overlay ? getComputedStyle(overlay).color : null,
          overlayBg: overlay ? resolveEffectiveBg(overlay) : null,
          textareaColor: textarea ? getComputedStyle(textarea).color : null,
          textareaBg: textarea ? resolveEffectiveBg(textarea) : null,
        }
      }, dark)
    }

    for (const dark of [false, true]) {
      const s = await sampleContrast(dark)
      const label = dark ? 'dark (body[data-ds-dark-theme])' : 'light'
      assert.ok(s.overlayColor && s.overlayBg, `${label}: overlay colors missing`)
      assert.ok(s.textareaColor && s.textareaBg, `${label}: textarea colors missing`)

      if (dark) {
        assert.equal(s.paperVar.toUpperCase(), '#23201D', 'dark mode must flip --ivory-paper to #23201D')
        assert.equal(s.inkVar.toUpperCase(), '#F3EFE8', 'dark mode must flip --ivory-ink to #F3EFE8')
      }

      const ovBg = parseRgba(s.overlayBg)
      const ovFg = parseRgba(s.overlayColor)
      const ovRatio = contrastRatio(compositeOver(ovFg, ovBg), ovBg)
      assert.ok(
        ovRatio >= 4.5,
        `${label} overlay contrast too low: ${ovRatio.toFixed(2)}:1 (fg=${s.overlayColor}, bg=${s.overlayBg})`,
      )

      const taBg = parseRgba(s.textareaBg)
      const taFg = parseRgba(s.textareaColor)
      const taRatio = contrastRatio(compositeOver(taFg, ovBg), compositeOver(taBg, ovBg))
      assert.ok(
        taRatio >= 4.5,
        `${label} textarea contrast too low: ${taRatio.toFixed(2)}:1 (fg=${s.textareaColor}, bg=${s.textareaBg})`,
      )
    }

    // Also verify floating bottom controls pill in dark mode after closing the overlay
    await page.locator('[data-testid="galley-paper-overlay-close"]').click()
    await page.waitForSelector('[data-testid="galley-floating-controls"]', { timeout: 5_000 })
    const pillSample = await page.evaluate(() => {
      document.body.setAttribute('data-ds-dark-theme', '')
      void document.body.offsetHeight
      const pill = document.querySelector('[data-testid="galley-floating-controls"]')
      const btn = pill?.querySelector('[data-testid="galley-zoom-label"]')
      return {
        pillBg: pill ? getComputedStyle(pill).backgroundColor : null,
        btnColor: btn ? getComputedStyle(btn).color : null,
      }
    })
    const pBg = parseRgba(pillSample.pillBg)
    const pFg = parseRgba(pillSample.btnColor)
    const darkDesk = [25, 23, 21]
    const pillRatio = contrastRatio(compositeOver(pFg, darkDesk), compositeOver(pBg, darkDesk))
    assert.ok(
      pillRatio >= 4.5,
      `dark floating controls pill contrast too low: ${pillRatio.toFixed(2)}:1 (fg=${pillSample.btnColor}, bg=${pillSample.pillBg})`,
    )

    // Restore light mode
    await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
  })

  it('4. fits 16:10 MacBook Pro (1440×900, 1280×800) and minWidth (960×640) with zero horizontal overflow', async () => {
    const viewports = [
      { name: 'MBP-14 (1440x900)', width: 1440, height: 900 },
      { name: 'MBP-13 (1280x800)', width: 1280, height: 800 },
      { name: 'minWidth (960x640)', width: 960, height: 640 },
    ]

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.waitForTimeout(80)

      const metrics = await page.evaluate(() => ({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }))
      assert.ok(
        metrics.scrollWidth <= metrics.innerWidth + 2,
        `${vp.name} horizontal overflow: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
      )
    }

    // Re-open floating editor on 1280×800 (MBP-13 16:10) and ensure proof canvas remains visible above it
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.waitForTimeout(80)
    await page.locator('[data-testid^="galley-hitband-"]').nth(1).click()
    await page.waitForSelector('[data-testid="galley-paper-overlay"]', { timeout: 5_000 })

    const geom = await page.evaluate(() => {
      const scroll = document.querySelector('[data-testid="galley-proof-scroll"]')?.getBoundingClientRect()
      const overlay = document.querySelector('[data-testid="galley-paper-overlay"]')?.getBoundingClientRect()
      if (!scroll || !overlay) return null
      return {
        scrollHeight: scroll.height,
        overlayHeight: overlay.height,
        visiblePaperAbovePx: overlay.top - scroll.top,
      }
    })
    assert.ok(geom, 'expected proof scroll & overlay geometry')
    assert.ok(
      geom.overlayHeight <= geom.scrollHeight * 0.56,
      `overlay too tall on 1280x800 MBP: ${Math.round(geom.overlayHeight)}px / ${Math.round(geom.scrollHeight)}px`,
    )
    assert.ok(
      geom.visiblePaperAbovePx >= 180,
      `expected >= 180px of A4 paper visible above overlay on 1280x800, got ${Math.round(geom.visiblePaperAbovePx)}px`,
    )
  })

  it('5. completes with zero failed /api/* requests and zero page errors', () => {
    assert.deepEqual(failedApiResponses, [], `failed API requests: ${failedApiResponses.join('; ')}`)
    assert.deepEqual(pageErrors, [], `uncaught page errors: ${pageErrors.join('; ')}`)
  })
})
