/**
 * dsh-fundus — client locale helper following DSH_PLUGIN_CONTRACT §6.4:
 * always read `ctx.locale.getSnapshot().active` and subscribe via `ctx.locale.subscribe`.
 */
import { useEffect, useState } from 'react'
import type { LocaleCode } from '../shared/i18n.ts'

export interface LocaleRuntimeLike {
  getSnapshot?: () => { active?: string }
  subscribe?: (fn: () => void) => (() => void) | void
}

export interface LocaleContextLike {
  locale?: LocaleRuntimeLike
  get?: (k: string) => unknown
  inject?: (deps: string[], fn: (innerCtx: LocaleContextLike) => void) => void
}

function normalizeLocale(raw: unknown): LocaleCode {
  return String(raw ?? '').toLowerCase().startsWith('de') ? 'de' : 'en'
}

export function readLocaleCode(
  ctx?: LocaleContextLike,
  injectedLoc?: LocaleRuntimeLike,
): LocaleCode {
  try {
    const loc =
      injectedLoc ??
      (typeof ctx?.get === 'function' ? (ctx.get('locale') as LocaleRuntimeLike | undefined) : undefined)
    const active = loc?.getSnapshot?.()?.active
    if (typeof active === 'string' && active.trim()) {
      return normalizeLocale(active)
    }
    const docLang =
      typeof document !== 'undefined' &&
      typeof document.documentElement?.lang === 'string' &&
      document.documentElement.lang.trim()
        ? document.documentElement.lang.trim()
        : undefined
    if (docLang) return normalizeLocale(docLang)
    if (typeof navigator !== 'undefined' && navigator.language) {
      return normalizeLocale(navigator.language)
    }
    return 'en'
  } catch {
    return 'en'
  }
}

export function useFundusLocale(ctx?: LocaleContextLike): LocaleCode {
  const [locale, setLocale] = useState<LocaleCode>(() => readLocaleCode(ctx))

  useEffect(() => {
    setLocale(readLocaleCode(ctx))
    let directUnsub: (() => void) | undefined
    let injectedUnsub: (() => void) | undefined
    try {
      const loc =
        typeof ctx?.get === 'function' ? (ctx.get('locale') as LocaleRuntimeLike | undefined) : undefined
      const u = loc?.subscribe?.(() => setLocale(readLocaleCode(ctx, loc)))
      if (typeof u === 'function') directUnsub = u
      if (!directUnsub && typeof ctx?.inject === 'function') {
        ctx.inject(['locale'], (lCtx) => {
          const lSvc = (lCtx?.locale ?? lCtx?.get?.('locale')) as LocaleRuntimeLike | undefined
          setLocale(readLocaleCode(lCtx, lSvc))
          const iu = lSvc?.subscribe?.(() => setLocale(readLocaleCode(lCtx, lSvc)))
          if (typeof iu === 'function') injectedUnsub = iu
        })
      }
    } catch {
      /* fail open to fallback locale */
    }
    return () => {
      directUnsub?.()
      injectedUnsub?.()
    }
  }, [ctx])

  return locale
}
