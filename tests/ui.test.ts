import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { PULL_TRIGGER, pullDistance, viewFromHash, VIEWS } from '../src/lib/navigation.js'
import { afterSheetsClose, openSheetCount, popSheet } from '../src/lib/sheets.js'

test('the address bar picks the screen, and anything unknown opens Today', () => {
  assert.equal(viewFromHash('#banks'), 'banks')
  assert.equal(viewFromHash('#/markets'), 'markets')
  assert.equal(viewFromHash('#CONVERT'), 'convert')
  for (const hash of ['', '#', '#settings', '#market-orbit', '#../x']) assert.equal(viewFromHash(hash), 'today')
  assert.deepEqual(VIEWS.map(v => v.id), ['today', 'markets', 'convert', 'banks'])
})

test('pull to refresh resists the finger and needs a deliberate pull', () => {
  assert.equal(pullDistance(-50), 0)
  assert.equal(pullDistance(NaN), 0)
  assert.ok(pullDistance(100) < PULL_TRIGGER, 'a short drag must not refresh')
  assert.ok(pullDistance(200) >= PULL_TRIGGER, 'a full pull refreshes')
  assert.equal(pullDistance(10_000), 110)
})

test('sheet history is safe with no sheets open', () => {
  assert.equal(openSheetCount(), 0)
  popSheet('missing')
  let ran = false
  afterSheetsClose(() => { ran = true })
  assert.equal(ran, true)
})

test('phones get safe areas, no input zoom, and an installable manifest', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  assert.match(html, /viewport-fit=cover/)
  assert.match(html, /rel="manifest"/)
  assert.match(html, /format-detection" content="telephone=no"/)
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))
  assert.equal(manifest.display, 'standalone')
  assert.ok(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable'))
  const css = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8')
  assert.match(css, /env\(safe-area-inset-bottom/)
  // Inputs at 16px or larger stop iOS Safari zooming in on focus.
  for (const rule of ['.search-field input', '.amount-input, .amount-output']) {
    const size = Number(css.match(new RegExp(`${rule.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{[^}]*?(\\d+)px`))?.[1])
    assert.ok(size >= 16, `${rule} must be at least 16px`)
  }
  assert.match(css, /prefers-reduced-transparency/)
})

test('the old night-sky files are no longer imported', () => {
  const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8')
  assert.match(main, /import '\.\/app\.css'/)
  for (const old of ['styles.css', 'theme.css', 'market.css', 'native.css']) assert.ok(!main.includes(old), old)
})
