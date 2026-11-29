/**
 * Hermetic Tier-2 Course Store (`{coursesRoot}/{slug}/`) for `dsh-ivory-shell`.
 * Pure `node:fs` + `node:path` — never touches `.dsh/galley/*`.
 */
import fs from 'node:fs'
import path from 'node:path'
import type { CourseMetadataFile, CourseRecord } from '../shared/types.ts'

export type CourseStoreErrorCode =
  | 'INVALID_COURSE_TITLE'
  | 'INVALID_COURSE_SLUG'
  | 'PATH_TRAVERSAL'
  | 'COURSE_IO_ERROR'

export class CourseStoreError extends Error {
  readonly code: CourseStoreErrorCode

  constructor(code: CourseStoreErrorCode, message: string) {
    super(message)
    this.name = 'CourseStoreError'
    this.code = code
  }
}

export const COURSE_METADATA_FILENAME = '.ivory-course.json'
export const MAX_COURSE_SLUG_LENGTH = 48
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * Normalizes German umlauts (`ä→ae`, `ö→oe`, `ü→ue`, `ß→ss`), strips accents via NFKD,
 * lowercases, collapses non-alphanumeric runs to `-`, trims hyphens, and caps at 48 chars.
 */
export function slugifyCourseTitle(input: string): string {
  if (typeof input !== 'string') {
    throw new CourseStoreError('INVALID_COURSE_TITLE', 'Course title must be a string')
  }
  const trimmed = input.trim()
  if (
    trimmed.length === 0 ||
    trimmed === '.' ||
    trimmed === '..' ||
    trimmed.includes('\0') ||
    /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(trimmed)
  ) {
    throw new CourseStoreError(
      'INVALID_COURSE_TITLE',
      `Invalid course title: ${JSON.stringify(input)}`,
    )
  }

  const umlautNormalized = trimmed
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/ẞ/g, 'ss')

  const slug = umlautNormalized
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_COURSE_SLUG_LENGTH)
    .replace(/-+$/g, '')

  if (slug.length === 0 || slug === '.' || slug === '..') {
    throw new CourseStoreError(
      'INVALID_COURSE_TITLE',
      `Course title produced an empty slug: ${JSON.stringify(input)}`,
    )
  }

  return slug
}

/**
 * Validates an explicit course slug (rejecting path separators, `..`, uppercase, or malformed slugs).
 */
export function validateCourseSlug(slug: string): string {
  if (typeof slug !== 'string') {
    throw new CourseStoreError('INVALID_COURSE_SLUG', 'Course slug must be a string')
  }
  const normalized = slug.trim()
  if (
    normalized.length === 0 ||
    normalized.length > MAX_COURSE_SLUG_LENGTH ||
    normalized === '.' ||
    normalized === '..' ||
    normalized.includes('/') ||
    normalized.includes('\\') ||
    normalized.includes('\0') ||
    !SLUG_PATTERN.test(normalized)
  ) {
    throw new CourseStoreError(
      'INVALID_COURSE_SLUG',
      `Invalid course slug: ${JSON.stringify(slug)}`,
    )
  }
  return normalized
}

function safeRealpath(target: string): string {
  try {
    return fs.realpathSync(target)
  } catch {
    return path.resolve(target)
  }
}

function readCourseMetadata(metaPath: string): CourseMetadataFile | null {
  try {
    if (!fs.existsSync(metaPath)) return null
    const raw = fs.readFileSync(metaPath, 'utf8')
    const parsed = JSON.parse(raw) as Partial<CourseMetadataFile>
    if (
      parsed &&
      parsed.version === 1 &&
      typeof parsed.title === 'string' &&
      parsed.title.trim().length > 0 &&
      typeof parsed.createdAt === 'string' &&
      typeof parsed.updatedAt === 'string'
    ) {
      return {
        version: 1,
        slug: typeof parsed.slug === 'string' && parsed.slug.length > 0 ? parsed.slug : '',
        title: parsed.title.trim(),
        createdAt: parsed.createdAt,
        updatedAt: parsed.updatedAt,
      }
    }
  } catch {
    // Fall back to directory stat metadata when `.ivory-course.json` is absent or malformed
  }
  return null
}

function writeJsonAtomic(filePath: string, payload: unknown): void {
  const dir = path.dirname(filePath)
  const tmpPath = path.join(
    dir,
    `${path.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`,
  )
  const content = `${JSON.stringify(payload, null, 2)}\n`
  fs.writeFileSync(tmpPath, content, 'utf8')
  fs.renameSync(tmpPath, filePath)
}

function statIsoTimestamps(dirPath: string): { createdAt: string; updatedAt: string } {
  try {
    const stat = fs.statSync(dirPath)
    const createdMs = stat.birthtimeMs && stat.birthtimeMs > 0 ? stat.birthtimeMs : stat.mtimeMs
    return {
      createdAt: new Date(createdMs).toISOString(),
      updatedAt: new Date(stat.mtimeMs).toISOString(),
    }
  } catch {
    const now = new Date(0).toISOString()
    return { createdAt: now, updatedAt: now }
  }
}

export class CourseStore {
  readonly coursesRoot: string

  constructor(coursesRoot: string) {
    if (typeof coursesRoot !== 'string' || coursesRoot.trim().length === 0) {
      throw new CourseStoreError('COURSE_IO_ERROR', 'coursesRoot must be a non-empty path')
    }
    this.coursesRoot = path.resolve(coursesRoot)
  }

  private assertContainedCourseDir(slug: string): string {
    const rootResolved = this.coursesRoot
    const candidate = path.resolve(rootResolved, slug)
    const rel = path.relative(rootResolved, candidate)
    if (!rel || rel !== slug || rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new CourseStoreError(
        'PATH_TRAVERSAL',
        `Refusing course path outside coursesRoot: ${slug}`,
      )
    }
    if (fs.existsSync(rootResolved) && fs.existsSync(candidate)) {
      const rootReal = safeRealpath(rootResolved)
      const candidateReal = safeRealpath(candidate)
      const relReal = path.relative(rootReal, candidateReal)
      if (!relReal || relReal.startsWith('..') || path.isAbsolute(relReal)) {
        throw new CourseStoreError(
          'PATH_TRAVERSAL',
          `Course symlink escapes coursesRoot: ${slug}`,
        )
      }
    }
    return candidate
  }

  private buildRecordForDir(slug: string, dirPath: string): CourseRecord {
    const metaPath = path.join(dirPath, COURSE_METADATA_FILENAME)
    const meta = readCourseMetadata(metaPath)
    if (meta) {
      return Object.freeze({
        slug,
        title: meta.title,
        path: dirPath,
        createdAt: meta.createdAt,
        updatedAt: meta.updatedAt,
      })
    }
    const { createdAt, updatedAt } = statIsoTimestamps(dirPath)
    return Object.freeze({
      slug,
      title: slug,
      path: dirPath,
      createdAt,
      updatedAt,
    })
  }

  listCourses(): CourseRecord[] {
    if (!fs.existsSync(this.coursesRoot)) {
      return []
    }

    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(this.coursesRoot, { withFileTypes: true })
    } catch {
      return []
    }

    const records: CourseRecord[] = []
    for (const entry of entries) {
      // Skip hidden dirs and reserved `_diagnostics` / other `_`-prefixed bundles
      if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue
      if (!entry.isDirectory()) continue
      const dirPath = path.join(this.coursesRoot, entry.name)
      records.push(this.buildRecordForDir(entry.name, dirPath))
    }

    records.sort((a, b) => {
      const byUpdated = b.updatedAt.localeCompare(a.updatedAt)
      if (byUpdated !== 0) return byUpdated
      return a.title.localeCompare(b.title)
    })

    return records
  }

  ensureCourse(input: { title: string; slug?: string }): { course: CourseRecord; created: boolean } {
    if (!input || typeof input.title !== 'string') {
      throw new CourseStoreError('INVALID_COURSE_TITLE', 'Course title is required')
    }
    const cleanTitle = input.title.trim()
    if (cleanTitle.length === 0 || cleanTitle === '.' || cleanTitle === '..') {
      throw new CourseStoreError('INVALID_COURSE_TITLE', 'Course title must not be empty')
    }

    const slug =
      input.slug !== undefined ? validateCourseSlug(input.slug) : slugifyCourseTitle(cleanTitle)
    const courseDir = this.assertContainedCourseDir(slug)

    const dirExisted = fs.existsSync(courseDir)
    fs.mkdirSync(courseDir, { recursive: true })
    fs.mkdirSync(path.join(courseDir, 'galley-exports'), { recursive: true })
    fs.mkdirSync(path.join(courseDir, 'almanac'), { recursive: true })

    const metaPath = path.join(courseDir, COURSE_METADATA_FILENAME)
    const existingMeta = readCourseMetadata(metaPath)
    const nowIso = new Date().toISOString()

    if (!existingMeta) {
      const metadata: CourseMetadataFile = {
        version: 1,
        slug,
        title: cleanTitle,
        createdAt: nowIso,
        updatedAt: nowIso,
      }
      writeJsonAtomic(metaPath, metadata)
      return {
        course: Object.freeze({
          slug,
          title: metadata.title,
          path: courseDir,
          createdAt: metadata.createdAt,
          updatedAt: metadata.updatedAt,
        }),
        created: !dirExisted,
      }
    }

    return {
      course: Object.freeze({
        slug,
        title: existingMeta.title,
        path: courseDir,
        createdAt: existingMeta.createdAt,
        updatedAt: existingMeta.updatedAt,
      }),
      created: false,
    }
  }

  resolveCourseByCwd(cwd: string | undefined | null): CourseRecord | null {
    if (typeof cwd !== 'string' || cwd.trim().length === 0) {
      return null
    }
    const resolvedCwd = path.resolve(cwd.trim())
    const cwdReal = safeRealpath(resolvedCwd)
    const rootReal = safeRealpath(this.coursesRoot)
    const rel = path.relative(rootReal, cwdReal)

    if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) {
      const topSlug = rel.split(path.sep)[0]
      if (topSlug && !topSlug.startsWith('.')) {
        const canonicalDir = path.join(this.coursesRoot, topSlug)
        if (fs.existsSync(canonicalDir)) {
          return this.buildRecordForDir(topSlug, canonicalDir)
        }
        const { createdAt, updatedAt } = statIsoTimestamps(resolvedCwd)
        return Object.freeze({
          slug: topSlug,
          title: topSlug,
          path: canonicalDir,
          createdAt,
          updatedAt,
        })
      }
    }

    const base = path.basename(resolvedCwd) || resolvedCwd
    const { createdAt, updatedAt } = statIsoTimestamps(resolvedCwd)
    return Object.freeze({
      slug: base,
      title: base,
      path: resolvedCwd,
      createdAt,
      updatedAt,
      isExternalWorkspace: true,
    })
  }
}
