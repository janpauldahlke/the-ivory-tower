import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  COURSE_METADATA_FILENAME,
  CourseStore,
  CourseStoreError,
  slugifyCourseTitle,
  validateCourseSlug,
} from '../lib/core.mjs'

const tempDirs = []
function makeTempDir(prefix = 'ivory-courses-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
})

describe('M1 — slugifyCourseTitle & path-traversal guards', () => {
  it('normalizes German umlauts, ß, accents, punctuation, and length deterministically', () => {
    assert.equal(
      slugifyCourseTitle('Geschichte 9b — Industrialisierung!'),
      'geschichte-9b-industrialisierung',
    )
    assert.equal(
      slugifyCourseTitle('Ökonomie & Übung: Ästhetik der Straße'),
      'oekonomie-uebung-aesthetik-der-strasse',
    )
    assert.equal(slugifyCourseTitle("Français — Étude d'été"), 'francais-etude-d-ete')

    const longSlug = slugifyCourseTitle(`${'a'.repeat(47)}-tail-overflow`)
    assert.ok(longSlug.length <= 48)
    assert.equal(longSlug.endsWith('-'), false)
  })

  it('rejects empty, dot, and traversal titles/slugs with structured CourseStoreError', () => {
    for (const badTitle of ['', '   ', '.', '..', '../../../etc/passwd', '../../etc/passwd', '!!!']) {
      assert.throws(
        () => slugifyCourseTitle(badTitle),
        (err) => err instanceof CourseStoreError && err.code === 'INVALID_COURSE_TITLE',
        `Expected INVALID_COURSE_TITLE for ${JSON.stringify(badTitle)}`,
      )
    }

    for (const badSlug of ['', '../escape', 'a/b', 'a\\b', '..', '.hidden', 'UpperCase', 'bad_slug']) {
      assert.throws(
        () => validateCourseSlug(badSlug),
        (err) => err instanceof CourseStoreError && err.code === 'INVALID_COURSE_SLUG',
        `Expected INVALID_COURSE_SLUG for ${JSON.stringify(badSlug)}`,
      )
    }
  })

  it('blocks direct slug escape and symlink escape in CourseStore.ensureCourse', () => {
    const root = makeTempDir()
    const outside = makeTempDir('ivory-outside-')
    const store = new CourseStore(root)

    assert.throws(
      () => store.ensureCourse({ title: 'Escape', slug: '../escape' }),
      (err) => err instanceof CourseStoreError && err.code === 'INVALID_COURSE_SLUG',
    )

    // Symlink inside coursesRoot pointing outside coursesRoot must be rejected
    fs.symlinkSync(outside, path.join(root, 'evil-link'))
    assert.throws(
      () => store.ensureCourse({ title: 'Evil Link', slug: 'evil-link' }),
      (err) => err instanceof CourseStoreError && err.code === 'PATH_TRAVERSAL',
    )
  })
})

describe('M1 — CourseStore scaffolding, manual-folder discovery & cwd resolution', () => {
  it('scaffolds course directory, galley-exports, almanac, and .ivory-course.json without touching .dsh/galley', () => {
    const root = makeTempDir()
    const store = new CourseStore(root)

    assert.deepEqual(store.listCourses(), [])

    const first = store.ensureCourse({ title: 'Geschichte 9b — Industrialisierung!' })
    assert.equal(first.created, true)
    assert.equal(first.course.slug, 'geschichte-9b-industrialisierung')
    assert.equal(first.course.title, 'Geschichte 9b — Industrialisierung!')
    assert.equal(first.course.path, path.join(root, 'geschichte-9b-industrialisierung'))

    assert.equal(fs.existsSync(path.join(first.course.path, 'galley-exports')), true)
    assert.equal(fs.existsSync(path.join(first.course.path, 'almanac')), true)
    assert.equal(fs.existsSync(path.join(first.course.path, COURSE_METADATA_FILENAME)), true)
    assert.equal(fs.existsSync(path.join(first.course.path, '.dsh')), false)

    // Idempotent second ensure preserves existing metadata and reports created: false
    const second = store.ensureCourse({
      title: 'Changed Title Ignored When Already Seeded',
      slug: 'geschichte-9b-industrialisierung',
    })
    assert.equal(second.created, false)
    assert.equal(second.course.title, 'Geschichte 9b — Industrialisierung!')
  })

  it('discovers manually created folders alongside seeded courses and ignores hidden directories', () => {
    const root = makeTempDir()
    const store = new CourseStore(root)

    store.ensureCourse({ title: 'Biology 10a' })
    const manualDir = path.join(root, 'seminar-ethics')
    fs.mkdirSync(manualDir, { recursive: true })
    fs.mkdirSync(path.join(root, '.hidden-cache'), { recursive: true })

    const list = store.listCourses()
    assert.equal(list.length, 2)
    const slugs = list.map((c) => c.slug).sort()
    assert.deepEqual(slugs, ['biology-10a', 'seminar-ethics'])

    const manual = list.find((c) => c.slug === 'seminar-ethics')
    assert.equal(manual?.title, 'seminar-ethics')
  })

  it('resolves CourseRecord for course cwds (including nested paths) and marks external folders', () => {
    const root = makeTempDir()
    const externalDir = makeTempDir('external-project-')
    const store = new CourseStore(root)

    const { course } = store.ensureCourse({ title: 'Literature Seminar' })

    const exact = store.resolveCourseByCwd(course.path)
    assert.equal(exact?.slug, 'literature-seminar')
    assert.equal(exact?.title, 'Literature Seminar')
    assert.equal(exact?.isExternalWorkspace, undefined)

    const nested = store.resolveCourseByCwd(path.join(course.path, 'almanac'))
    assert.equal(nested?.slug, 'literature-seminar')
    assert.equal(nested?.title, 'Literature Seminar')

    const external = store.resolveCourseByCwd(externalDir)
    assert.equal(external?.isExternalWorkspace, true)
    assert.equal(external?.title, path.basename(externalDir))
    assert.equal(external?.path, externalDir)

    assert.equal(store.resolveCourseByCwd(null), null)
    assert.equal(store.resolveCourseByCwd('   '), null)
  })
})
