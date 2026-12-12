/**
 * Shared hermetic contracts for `dsh-ivory-shell` (`v0.1.0`).
 * Zero `@deepseek-ai/*` runtime or type dependencies so `lib/core.mjs` stays pure Node/JS.
 */
import type { StudioLeafDescriptor } from '../core/leaves.ts'

export const PLUGIN = 'dsh-ivory-shell' as const
export const VERSION = '0.2.2' as const

export const API_ROUTES = Object.freeze({
  STATUS: '/api/ivory-shell/status',
  COURSES: '/api/ivory-shell/courses',
  DESK: '/api/ivory-shell/desk',
  SELECT_PACKET: '/api/ivory-shell/select-packet',
  REVEAL: '/api/ivory-shell/reveal',
  REPORT_ISSUE: '/api/ivory-shell/report-issue',
  LEAVES: '/api/ivory-shell/leaves',
} as const)

export interface HealthProbe {
  readonly ok: true
  readonly plugin: typeof PLUGIN
  readonly version: string
}

export interface ThemeTokenPair {
  readonly light: string
  readonly dark: string
}

export interface IvoryShellConfig {
  /** Enable client theme & studio shell surfaces. Default: `true`. */
  readonly enabled?: boolean
  /** Root directory for Tier-2 Course workspaces. Default: `~/IvoryTower/Courses` (or `process.env.IVORY_COURSES_ROOT`). */
  readonly coursesRoot?: string
  /** Auto-create a starter `"General"` (`general`) Course on startup if `coursesRoot` and `workspaceRegistry` are empty. Default: `true`. */
  readonly autoSeedGeneralCourse?: boolean
  /** Displayed small-caps brand title in the Shelf header. Default: `'IVORY TOWER'`. */
  readonly brandTitle?: string
  /** Seed `ui-chat` `transcriptView: 'compact'` when the user has not set a preference yet. Default: `true`. */
  readonly compactTranscriptDefault?: boolean
}

export interface ResolvedIvoryShellConfig {
  readonly enabled: boolean
  readonly coursesRoot: string
  readonly autoSeedGeneralCourse: boolean
  readonly brandTitle: string
  readonly compactTranscriptDefault: boolean
}

export interface CourseMetadataFile {
  readonly version: 1
  readonly slug: string
  readonly title: string
  readonly createdAt: string
  readonly updatedAt: string
}

export interface CourseRecord {
  readonly slug: string
  readonly title: string
  readonly path: string
  readonly createdAt: string
  readonly updatedAt: string
  readonly isExternalWorkspace?: boolean
}

export type DocumentStatusDot = 'draft' | 'clean' | 'staged' | 'stale'

export interface LocalizedText {
  readonly en: string
  readonly de?: string
}

export interface CompanionShelfItem {
  readonly id: string
  readonly section: 'sources' | 'unit-plan' | 'custom'
  readonly label: LocalizedText
  readonly badge?: string | number
  /** Right-sidebar tab kind to open when clicked (e.g. `'fundus'`, `'almanac'`). */
  readonly rightTabKind?: string
  /** Optional prompt to stage in composer if clicked on blank session. */
  readonly starterPrompt?: string
}

export interface StarterTaskCard {
  readonly id: string
  readonly title: LocalizedText
  readonly description: LocalizedText
  readonly prompt: LocalizedText
  readonly templateId?: string
  readonly order?: number
}

export interface DeskDocumentSummary {
  readonly id: string
  readonly title: string
  readonly rev: number
  readonly updatedAt: string
  readonly statusDot: DocumentStatusDot
  readonly stagedCount: number
  readonly staleCount: number
  readonly targetPages: number | null
  readonly reviewMode: 'auto' | 'review'
  readonly sessionId?: string | null
}

export interface DeskSnapshotPayload {
  readonly ok: true
  readonly cwd: string | null
  readonly course: (CourseRecord & { readonly isExternalWorkspace?: boolean }) | null
  readonly activePacketId: string | null
  readonly documents: readonly DeskDocumentSummary[]
  readonly starterCards: readonly StarterTaskCard[]
  readonly shelfItems: readonly CompanionShelfItem[]
  readonly galleyMounted: boolean
}

export interface StatusPayload {
  readonly ok: true
  readonly plugin: typeof PLUGIN
  readonly version: string
  readonly brandTitle: string
  readonly coursesRoot: string
  readonly galleyMounted: boolean
}

export interface CoursesListPayload {
  readonly ok: true
  readonly coursesRoot: string
  readonly courses: ReadonlyArray<CourseRecord & { readonly workspaceId: string | null }>
}

export interface CourseCreatePayload {
  readonly ok: true
  readonly created: boolean
  readonly course: CourseRecord
  readonly workspaceId: string | null
}

export interface SelectPacketPayload {
  readonly ok: true
  readonly packetId: string
}

export interface RevealFolderPayload {
  readonly ok: true
  readonly openedPath: string
}

export interface ReportIssuePayload {
  readonly ok: true
  readonly bundleDir: string
  readonly ticketPath: string
  readonly trajectoryPath: string
  readonly windowPngPath: string | null
  readonly revealed: boolean
}

export interface LeavesListPayload {
  readonly ok: true
  readonly leaves: readonly StudioLeafDescriptor[]
}

export type LiveStageOrgan = 'web-missions' | 'fundus' | 'plates' | 'galley'

export interface LiveStageActivity {
  readonly organ: LiveStageOrgan
  readonly tool: string
  readonly label: string
  readonly targetId?: string
  readonly stepCount: number
  readonly updatedAt?: string
}

export interface ApiErrorPayload {
  readonly ok: false
  readonly code: string
  readonly message: string
}

// ── Optional Peer Duck-Typed Interfaces (`dsh-galley@0.2.1` & `dsh-workspace`) ──

export interface GalleyTemplateBlueprintLike {
  readonly id: string
  readonly title: string
  readonly description?: string
  readonly source?: 'builtin' | 'plugin' | 'workspace'
}

export interface GalleyPacketSummaryLike {
  readonly id: string
  readonly title: string
  readonly rev: number
  readonly updatedAt: string
}

export interface GalleyLoadedPacketLike {
  readonly id: string
  readonly title: string
  readonly template: string
  readonly rev: number
  readonly reviewMode: 'auto' | 'review'
  readonly sheetOrder: readonly string[]
  readonly sheets: Readonly<
    Record<
      string,
      {
        readonly id: string
        readonly title: string
        readonly geometry?: { readonly targetPages?: number }
        readonly blocks: readonly { readonly id: string; readonly stale?: unknown | null }[]
      }
    >
  >
}

export interface GalleyProposalLike {
  readonly id: string
  readonly status: 'pending' | 'accepted' | 'rejected' | 'conflicted'
}

export interface GalleyStoreLike {
  list(): GalleyPacketSummaryLike[]
  load(packetId: string): GalleyLoadedPacketLike | null
  listProposals?(packetId: string): GalleyProposalLike[]
}

export interface GalleyServiceLike {
  listTemplates(cwd?: string): GalleyTemplateBlueprintLike[]
  getStore(cwd?: string): GalleyStoreLike
  getSessionPacketId(cwd: string | undefined, sessionId: string): string | null
  getPacketSessionId?(cwd: string | undefined, packetId: string): string | null
  setSessionPacketId(cwd: string | undefined, sessionId: string, packetId: string): void
  getSessionExportFolder?(cwd: string | undefined, sessionId: string): string | null
}

export interface WorkspaceEntityLike {
  readonly id: string
  readonly path: string
  readonly title: string
  readonly createdAt: string
  readonly updatedAt: string
  readonly sessionIds: readonly string[]
  setTitle(title: string): Promise<void>
}

export interface WorkspaceRegistryLike {
  list(): readonly WorkspaceEntityLike[]
  resolveByPath?(path: string): Promise<WorkspaceEntityLike | undefined>
  create(path: string, title?: string): Promise<WorkspaceEntityLike>
}

export interface IvoryShellService {
  getCoursesRoot(): string
  listCourses(): CourseRecord[]
  ensureCourse(input: {
    title: string
    slug?: string
  }): Promise<{ course: CourseRecord; workspaceId?: string; created: boolean }>
  registerShelfItem(item: CompanionShelfItem): () => void
  registerTaskCard(card: StarterTaskCard): () => void
  registerLeaf(descriptor: StudioLeafDescriptor): () => void
}
