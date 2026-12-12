import assert from 'node:assert/strict'
import test from 'node:test'
import { DESKTOP_DE, DESKTOP_EN, resolveDesktopLocale, tDesktop } from '../src/i18n.mjs'

test('DESKTOP_EN and DESKTOP_DE maintain 100% key and placeholder parity', () => {
  const enKeys = Object.keys(DESKTOP_EN).sort()
  const deKeys = Object.keys(DESKTOP_DE).sort()
  assert.deepEqual(deKeys, enKeys)

  const placeholdersOf = (str) =>
    [...String(str).matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort()

  for (const key of enKeys) {
    assert.ok(DESKTOP_EN[key].trim().length > 0, `EN[${key}] must be non-empty`)
    assert.ok(DESKTOP_DE[key].trim().length > 0, `DE[${key}] must be non-empty`)
    assert.deepEqual(
      placeholdersOf(DESKTOP_DE[key]),
      placeholdersOf(DESKTOP_EN[key]),
      `placeholder mismatch on key "${key}"`,
    )
  }
})

test('resolveDesktopLocale prefers explicit preset locale, falls back to OS locale, defaults to en', () => {
  assert.equal(resolveDesktopLocale('de', 'en-US'), 'de')
  assert.equal(resolveDesktopLocale('en', 'de-DE'), 'en')
  assert.equal(resolveDesktopLocale(undefined, 'de-DE'), 'de')
  assert.equal(resolveDesktopLocale('', 'de-AT'), 'de')
  assert.equal(resolveDesktopLocale(undefined, 'en-GB'), 'en')
  assert.equal(resolveDesktopLocale(undefined, undefined), 'en')
})

test('tDesktop interpolates variables cleanly in EN and DE', () => {
  assert.equal(
    tDesktop('en', 'updateAvailableMessage', { current: '0.2.9', latest: '0.3.0' }),
    'A new version is available: v0.2.9 → v0.3.0',
  )
  assert.equal(
    tDesktop('de', 'updateAvailableMessage', { current: '0.2.9', latest: '0.3.0' }),
    'Neue Version verfügbar: v0.2.9 → v0.3.0',
  )
})
