import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, resolve, sep } from 'node:path'
import type { WebMissionPageJson } from '../shared/types.ts'

/** Default Studio DSH_HOME when the env var is unset (`dsh-attachment-local` objects live here). */
export function defaultDshHome(): string {
  return join(homedir(), '.config', 'ivory-desktop', 'dsh-home')
}

export function resolveDshHome(env: NodeJS.ProcessEnv = process.env): string {
  const raw = typeof env.DSH_HOME === 'string' ? env.DSH_HOME.trim() : ''
  return raw || defaultDshHome()
}

/**
 * Resolve a user/agent path, expanding `~`, `$DSH_HOME` / `${DSH_HOME}`, and
 * absolute attachment-store paths under `$DSH_HOME/attachments/v1/` (or the
 * ivory-desktop default).
 */
export function resolveUserPath(rawPath: string, cwd?: string): string {
  let trimmed = rawPath.trim()
  if (!trimmed) return resolve(cwd || process.cwd(), '.')

  const dshHome = resolveDshHome()
  trimmed = trimmed.replace(/\$\{DSH_HOME\}/g, dshHome).replace(/\$DSH_HOME\b/g, dshHome)

  if (trimmed === '~') return homedir()
  if (trimmed.startsWith('~/')) return resolve(homedir(), trimmed.slice(2))
  if (isAbsolute(trimmed)) return resolve(trimmed)
  return resolve(cwd || process.cwd(), trimmed)
}

function canonicalizePath(absPath: string): string {
  try {
    return realpathSync(absPath)
  } catch {
    return resolve(absPath)
  }
}

/** Known attachment-store roots across Linux / macOS Studio layouts. */
export function attachmentStoreRoots(env: NodeJS.ProcessEnv = process.env): string[] {
  const home = homedir()
  const roots: string[] = []
  const push = (p: string) => {
    const resolved = canonicalizePath(p)
    if (!roots.includes(resolved)) roots.push(resolved)
  }
  const dshHomeRaw = typeof env.DSH_HOME === 'string' ? env.DSH_HOME.trim() : ''
  if (dshHomeRaw) {
    push(join(resolve(dshHomeRaw), 'attachments', 'v1'))
  }
  push(join(home, '.config', 'Ivory Tower', 'dsh-home', 'attachments', 'v1'))
  push(join(home, '.config', 'ivory-desktop', 'dsh-home', 'attachments', 'v1'))
  push(join(home, 'Library', 'Application Support', 'Ivory Tower', 'dsh-home', 'attachments', 'v1'))
  push(join(home, '.dsh', 'attachments', 'v1'))
  push(join(home, '.dsh-ivory', 'attachments', 'v1'))
  return roots
}

/** True when `absPath` sits under a known Studio attachments/v1 store root. */
export function isAttachmentStorePath(absPath: string, env: NodeJS.ProcessEnv = process.env): boolean {
  const target = canonicalizePath(absPath)
  for (const root of attachmentStoreRoots(env)) {
    if (target === root || target.startsWith(root + sep) || target.startsWith(root + '/')) {
      return true
    }
  }
  return false
}

export interface MissionIndexEntry {
  readonly mission_id: string
  readonly note?: string
  readonly status?: string
  readonly started_at?: string
  readonly updated_at?: string
}

export interface MissionPageArtifact {
  readonly missionId: string
  readonly page: WebMissionPageJson
  readonly pageDir: string
}

export function resolveMissionsRoot(cwd: string | undefined, missionsDir?: string): string {
  if (missionsDir && missionsDir.trim()) return resolveUserPath(missionsDir, cwd)
  const base = cwd && cwd.trim() ? resolveUserPath(cwd) : process.cwd()
  return join(base, '.dsh', 'web-missions')
}

export function listMissionIds(missionsRoot: string, missionId?: string, importAll = false): string[] {
  if (missionId) return [missionId]
  if (!existsSync(missionsRoot)) return []
  if (!importAll && !missionId) {
    // Without explicit missionId, still allow scanning when importAll is false
    // but SPEC says defaults to all when importAll: true. We'll list all dirs if no id.
  }
  const ids: string[] = []
  for (const name of readdirSync(missionsRoot, { withFileTypes: true })) {
    if (name.isDirectory() && /^m-[0-9a-f]{8}$/i.test(name.name)) {
      ids.push(name.name.toLowerCase())
    }
  }
  // Also check index.json
  const indexPath = join(missionsRoot, 'index.json')
  if (existsSync(indexPath)) {
    try {
      const idx = JSON.parse(readFileSync(indexPath, 'utf8')) as MissionIndexEntry[]
      if (Array.isArray(idx)) {
        for (const e of idx) {
          if (e?.mission_id && !ids.includes(e.mission_id)) ids.push(e.mission_id)
        }
      }
    } catch {
      /* ignore bad index */
    }
  }
  return ids
}

export function loadMissionPages(missionsRoot: string, missionId: string): MissionPageArtifact[] {
  const missionDir = join(missionsRoot, missionId)
  const pagesDir = join(missionDir, 'pages')
  if (!existsSync(pagesDir)) return []
  const out: MissionPageArtifact[] = []
  for (const ent of readdirSync(pagesDir, { withFileTypes: true })) {
    if (!ent.isDirectory() || !/^p-[0-9a-f]{8}$/i.test(ent.name)) continue
    const pageDir = join(pagesDir, ent.name)
    const pageJsonPath = join(pageDir, 'page.json')
    if (!existsSync(pageJsonPath)) continue
    try {
      const page = JSON.parse(readFileSync(pageJsonPath, 'utf8')) as WebMissionPageJson
      if (!page?.artifact_id) continue
      out.push({ missionId, page, pageDir })
    } catch {
      /* skip bad page */
    }
  }
  return out
}

export function shouldIngestPage(
  page: WebMissionPageJson,
  includeThin: boolean,
): { ingest: boolean; skipReason?: string } {
  const content = (page.content ?? '').trim()
  if (!content) return { ingest: false, skipReason: 'empty' }
  if (page.quality === 'full') return { ingest: true }
  if (includeThin && (page.quality === 'thin' || page.quality === 'blocked')) {
    return { ingest: true }
  }
  return { ingest: false, skipReason: page.quality }
}

export interface UnimportedMissionSummary {
  readonly missionId: string
  readonly title: string
  readonly note?: string
  readonly fullPageCount: number
  readonly unimportedPageCount: number
  readonly sampleTitles: readonly string[]
}

/**
 * List missions under `<cwd>/.dsh/web-missions/` that still have quality=full pages
 * not yet present in Fundus (matched by artifact_id).
 */
export function listUnimportedMissions(
  missionsRoot: string,
  isArtifactImported: (artifactId: string) => boolean,
): UnimportedMissionSummary[] {
  if (!existsSync(missionsRoot)) return []
  const indexNotes = new Map<string, string>()
  const indexPath = join(missionsRoot, 'index.json')
  if (existsSync(indexPath)) {
    try {
      const idx = JSON.parse(readFileSync(indexPath, 'utf8')) as MissionIndexEntry[]
      if (Array.isArray(idx)) {
        for (const e of idx) {
          if (e?.mission_id && e.note) indexNotes.set(e.mission_id, e.note)
        }
      }
    } catch {
      /* ignore */
    }
  }

  const out: UnimportedMissionSummary[] = []
  for (const missionId of listMissionIds(missionsRoot)) {
    const pages = loadMissionPages(missionsRoot, missionId)
    const fullPages = pages.filter((art) => shouldIngestPage(art.page, false).ingest)
    if (fullPages.length === 0) continue
    const unimported = fullPages.filter((art) => !isArtifactImported(art.page.artifact_id))
    if (unimported.length === 0) continue
    const sampleTitles = unimported
      .map((a) => (a.page.title || a.page.artifact_id || '').trim())
      .filter(Boolean)
      .slice(0, 3)
    const title =
      indexNotes.get(missionId) ||
      sampleTitles[0] ||
      missionId
    out.push({
      missionId,
      title,
      note: indexNotes.get(missionId),
      fullPageCount: fullPages.length,
      unimportedPageCount: unimported.length,
      sampleTitles,
    })
  }
  return out
}
