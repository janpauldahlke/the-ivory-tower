/**
 * `dsh-ivory-shell` — Browser client entry (`lib/client.js`, ModuleLoader CJS bundle).
 *
 * Registers at top level of `apply(ctx)`:
 * 1. Paper/Desk/Ink `{ light, dark }` token overrides via `ctx.theme.overrideTokens`.
 * 2. Embedded `<style data-dsh-ivory-shell>` stylesheet (zero `.css` sidecar output).
 * 3. Bilingual `en` + `de` (+ `zh` fallback) locale bundle via `ctx.locale.register`.
 * 4. Default `ui-chat` `compact` transcript folding seed (without overwriting user preference).
 * 5. All 7 Studio UI slots at `priority: -10` / `order: -10`.
 */
import type { ClientConfigFormsServiceLike, Context } from '@deepseek-ai/cordis'
import { PLUGIN, VERSION } from '../shared/types.ts'
import { DE_MESSAGES, EN_MESSAGES } from '../shared/i18n.ts'
import { IVORY_THEME_TOKENS, buildIvoryStylesheet } from '../core/theme.ts'
import {
  COURSE_SELECT_REFRESH_THROTTLE_MS,
  UI_ZOOM_FACTORS,
  UI_ZOOM_STORAGE_KEY,
  applyUiZoomFactor,
  createIvoryDeskStore,
  createThrottledFn,
  getIvoryDesktopBridge,
  insertComposerMention,
  openCourseConversation,
  readCurrentLocale,
  readStoredZoomFactor,
  restoreMainConversationPanel,
  safeClientGet,
  syncCourseTitleToDesktop,
} from './deskClient.ts'
import { IvoryBrandMark, IvoryHeroBrandMark, createIvoryBrandName } from './Brand.tsx'
import { createStudioShelf } from './StudioShelf.tsx'
import { createStudioLeavesFooter } from './IvoryTowerSvg.tsx'
import { createStartDeskFrame } from './StartDesk.tsx'
import { createStagedBanner } from './StagedBanner.tsx'
import {
  AUTO_FOLLOW_STORAGE_KEY,
  createStatusBar,
  formatLiveStagePill,
  isManualRightbarTabTarget,
  readAutoFollowPref,
  shouldTriggerAutoFollow,
  writeAutoFollowPref,
} from './StatusBar.tsx'
import { StudioLeavesModal } from './StudioLeavesModal.tsx'

export const name = PLUGIN
export const inject = ['slots', 'theme', 'locale']
export {
  AUTO_FOLLOW_STORAGE_KEY,
  COURSE_SELECT_REFRESH_THROTTLE_MS,
  StudioLeavesModal,
  UI_ZOOM_FACTORS,
  UI_ZOOM_STORAGE_KEY,
  applyUiZoomFactor,
  createIvoryDeskStore,
  createStatusBar,
  createStudioShelf,
  createThrottledFn,
  formatLiveStagePill,
  getIvoryDesktopBridge,
  insertComposerMention,
  isManualRightbarTabTarget,
  openCourseConversation,
  readAutoFollowPref,
  readCurrentLocale,
  readStoredZoomFactor,
  restoreMainConversationPanel,
  shouldTriggerAutoFollow,
  syncCourseTitleToDesktop,
  writeAutoFollowPref,
}

function seedCompactTranscriptOnce(ctx: Context): () => void {
  const formsSvc = safeClientGet<ClientConfigFormsServiceLike>(ctx, 'configForms')
  const chatForm = formsSvc?.get?.('ui-chat')
  if (!chatForm || typeof chatForm.getSnapshot !== 'function') {
    return () => {}
  }

  let settled = false
  let unsubscribe: (() => void) | undefined

  const tryApplySeed = (): void => {
    if (settled) return
    const snap = chatForm.getSnapshot()
    const val = snap?.value
    if (!val || typeof val !== 'object') return
    settled = true
    unsubscribe?.()
    unsubscribe = undefined

    if (val.transcriptView == null) {
      void chatForm.set('transcriptView', 'compact')
    }
    if (val.performanceUsage == null) {
      void chatForm.set('performanceUsage', 'compact')
    }
  }

  tryApplySeed()
  if (!settled && typeof chatForm.subscribe === 'function') {
    unsubscribe = chatForm.subscribe(() => {
      tryApplySeed()
    })
  }

  return () => {
    settled = true
    unsubscribe?.()
    unsubscribe = undefined
  }
}

export function apply(ctx: Context): void {
  const deskStore = createIvoryDeskStore()
  ctx.effect(
    () => () => {
      deskStore.dispose()
    },
    'ivory-shell: desk store',
  )

  // 1. Paper-First Theme Tokens (`{ light, dark }` pairs)
  if (ctx.theme && typeof ctx.theme.overrideTokens === 'function') {
    const disposeTheme = ctx.theme.overrideTokens(PLUGIN, IVORY_THEME_TOKENS)
    ctx.effect(() => disposeTheme, 'ivory-shell: theme tokens')
  }

  // 2. Embedded `<style data-dsh-ivory-shell>` (zero `.css` sidecar)
  ctx.effect(() => {
    if (typeof document === 'undefined' || !document.head) {
      return undefined
    }
    const styleEl = document.createElement('style')
    styleEl.setAttribute('data-dsh-ivory-shell', VERSION)
    styleEl.textContent = buildIvoryStylesheet()
    document.head.appendChild(styleEl)
    return () => {
      styleEl.remove()
    }
  }, 'ivory-shell: embedded stylesheet')

  // 3. Locale Bundle (`en`, `de`, plus `zh: en` baseline fallback)
  if (ctx.locale && typeof ctx.locale.register === 'function') {
    const disposeLocale = ctx.locale.register('ivoryShell', {
      en: EN_MESSAGES,
      de: DE_MESSAGES,
      zh: EN_MESSAGES,
    })
    ctx.effect(() => disposeLocale, 'ivory-shell: locale')
  }

  // 4. Seed `ui-chat` `compact` transcript view once when user preference is unset
  ctx.effect(() => seedCompactTranscriptOnce(ctx), 'ivory-shell: ui-chat compact seed')

  // 5. Register all 7 Studio UI Slots at top level (`priority: -10` / `order: -10`)
  const slots = ctx.slots
  if (!slots || typeof slots.register !== 'function') {
    return
  }

  const BrandName = createIvoryBrandName(deskStore)
  const StudioShelf = createStudioShelf(ctx, deskStore)
  const StudioLeavesFooter = createStudioLeavesFooter(ctx)
  const StartDeskFrame = createStartDeskFrame(ctx, deskStore)
  const StagedBanner = createStagedBanner(ctx, deskStore)
  const StatusBar = createStatusBar(ctx, deskStore)

  const disposeBrandMark = slots.register(
    { name: 'sidebar.brand.mark', priority: -10 },
    IvoryBrandMark,
  )
  ctx.effect(() => disposeBrandMark, 'ivory-shell: slot sidebar.brand.mark')

  const disposeBrandName = slots.register(
    { name: 'sidebar.brand.name', priority: -10 },
    BrandName,
  )
  ctx.effect(() => disposeBrandName, 'ivory-shell: slot sidebar.brand.name')

  const disposeWorkspaces = slots.register(
    { name: 'sidebar.workspaces', priority: -10 },
    StudioShelf,
  )
  ctx.effect(() => disposeWorkspaces, 'ivory-shell: slot sidebar.workspaces')

  const registerFooterAction = () =>
    slots.register(
      { name: 'sidebar.footer.action', id: 'ivory-studio-leaves', order: -10 },
      StudioLeavesFooter,
    )
  const disposeFooterAction =
    typeof slots.inject === 'function'
      ? slots.inject('sidebar.footer.action', registerFooterAction)
      : registerFooterAction()
  ctx.effect(() => disposeFooterAction, 'ivory-shell: slot sidebar.footer.action')

  const disposeHeroMark = slots.register(
    { name: 'conversation.hero.brand.mark', priority: -10 },
    IvoryHeroBrandMark,
  )
  ctx.effect(() => disposeHeroMark, 'ivory-shell: slot conversation.hero.brand.mark')

  const disposeHeroFrame = slots.register(
    { name: 'conversation.hero.frame', id: 'ivory-start-desk', order: -10 },
    StartDeskFrame,
  )
  ctx.effect(() => disposeHeroFrame, 'ivory-shell: slot conversation.hero.frame')

  const disposeInputDock = slots.register(
    { name: 'conversation.input.dock', id: 'ivory-staged-banner', order: -10 },
    StagedBanner,
  )
  ctx.effect(() => disposeInputDock, 'ivory-shell: slot conversation.input.dock')

  const disposeBottom = slots.register(
    { name: 'shell.bottom', priority: -10 },
    StatusBar,
  )
  ctx.effect(() => disposeBottom, 'ivory-shell: slot shell.bottom')
}
