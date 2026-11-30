import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { zstdCompressSync } from 'node:zlib'
import {
  COURSE_SELECT_REFRESH_THROTTLE_MS,
  CREATE_COURSE_SCHEMA,
  CREATE_COURSE_SEARCH_TERMS,
  CourseStore,
  DIAGNOSTICS_DIRNAME,
  NEXT_STEP_DE,
  NEXT_STEP_EN,
  PNG_MAGIC,
  REPORT_ISSUE_SCHEMA,
  REPORT_ISSUE_SEARCH_TERMS,
  createIvoryTailToolProvider,
  createThrottledFn,
  redactSecrets,
  sanitizeTrajectoryTail,
  writeIssueReport,
} from '../lib/core.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tempDirs = []

function makeTempDir(prefix = 'ivory-w54-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true })
  }
})

describe('W5-4 #E1 — studio_create_course tail tool', () => {
  it('exposes a closed planning schema with DE/EN search terms and creates + syncs a course', async () => {
    assert.equal(CREATE_COURSE_SCHEMA.additionalProperties, false)
    assert.deepEqual(CREATE_COURSE_SCHEMA.required, ['title'])
    assert.ok(CREATE_COURSE_SCHEMA.properties.title)
    assert.ok(CREATE_COURSE_SCHEMA.properties.slug)
    assert.ok(CREATE_COURSE_SEARCH_TERMS.includes('kurs'))
    assert.ok(CREATE_COURSE_SEARCH_TERMS.includes('anlegen'))

    const coursesRoot = makeTempDir()
    const store = new CourseStore(coursesRoot)
    const synced = []
    const provider = createIvoryTailToolProvider({
      ensureCourseAndSync: async (input) => {
        const { course, created } = store.ensureCourse(input)
        synced.push(course.slug)
        return { course, created, workspaceId: `ws-${course.slug}` }
      },
      getCoursesRoot: () => coursesRoot,
      resolveActiveCourse: () => null,
      getOrganStatus: () => ({ ok: true }),
    })

    const tools = provider.listTailTools()
    const create = tools.find((t) => t.name === 'studio_create_course')
    assert.ok(create)
    assert.equal(create.category, 'planning')
    assert.equal(create.parametersSchema.additionalProperties, false)

    const res = await provider.executeTailTool('studio_create_course', {
      title: 'Geschichte 9b',
    })
    assert.equal(res.ok, true)
    assert.equal(res.created, true)
    assert.equal(res.course.slug, 'geschichte-9b')
    assert.equal(res.workspaceId, 'ws-geschichte-9b')
    assert.equal(res.nextStepDe, NEXT_STEP_DE)
    assert.equal(res.nextStepEn, NEXT_STEP_EN)
    assert.deepEqual(synced, ['geschichte-9b'])
    assert.ok(fs.existsSync(path.join(coursesRoot, 'geschichte-9b', '.ivory-course.json')))
  })

  it('persona prefix forbids cwd escape and mentions studio_create_course; ui-permission is disabled', () => {
    const patch = fs.readFileSync(path.join(ROOT, 'cordis.patch.yml'), 'utf8')
    assert.match(patch, /studio_create_course/)
    assert.match(patch, /working_directory/)
    assert.match(patch, /cd \.\./)
    assert.match(patch, /- id:\s*ui-permission\s*\n\s*disabled:\s*true/)
    // #W6-1: ui-sidebar-documentpreview MUST stay enabled so clicking presented PDF/DOCX cards opens preview
    assert.doesNotMatch(patch, /- id:\s*ui-sidebar-documentpreview\s*\n\s*disabled:\s*true/)
    assert.match(patch, /working in Ivory Tower/)
    for (const id of [
      'ui-sidebar-browser',
      'ui-account-notifications',
      'ui-schedule',
      'ui-jobs',
      'ui-goal',
      'ui-plan',
      'ui-agent-preset',
      'entry-customization',
      'ui-cordis',
      'ui-agent-team',
      'ui-subagent',
      'ui-workflow-run',
    ]) {
      assert.match(patch, new RegExp(`- id:\\s*${id}\\s*\\n\\s*disabled:\\s*true`))
    }
  })
})

describe('W5-4 #E15 — studio_report_issue + secret redaction', () => {
  it('scrubs sk-/Bearer/API keys/.env/.credentials.yaml from free text and trajectory tails', () => {
    const dirty =
      'token sk-abcDEF1234567890 and Bearer eyJhbGciOiJIUz and api_key=supersecret plus .env and .credentials.yaml'
    const clean = redactSecrets(dirty)
    assert.doesNotMatch(clean, /sk-abc/)
    assert.doesNotMatch(clean, /Bearer eyJ/)
    assert.doesNotMatch(clean, /supersecret/)
    assert.match(clean, /\[REDACTED\]/)

    const pauline = redactSecrets('PAULINE_API_KEY=super-secret-pauline SERPER_API_KEY=serper-leak')
    assert.doesNotMatch(pauline, /super-secret-pauline/)
    assert.doesNotMatch(pauline, /serper-leak/)
    assert.match(pauline, /\[REDACTED\]/)

    const traj = sanitizeTrajectoryTail(
      [
        JSON.stringify({
          type: 'tools/result',
          data: {
            name: 'write',
            durationMs: 12,
            isError: true,
            message: 'failed with sk-LEAKEDKEY99999999',
          },
        }),
        JSON.stringify({ type: 'compaction/start', data: { kind: 'compaction' } }),
        JSON.stringify({ type: 'user/message', data: { text: 'hi' } }),
        JSON.stringify({
          type: 'ivory:attachment-admitted',
          data: {
            actor: 'human',
            attachmentId: 'att-1',
            filename: 'scan.pdf',
            ok: false,
            errorCode: 'FUNDUS_PDF_NO_TEXT_LAYER',
            errorMessage: 'PDF has no extractable text layer',
          },
        }),
        JSON.stringify({
          type: 'user/message',
          data: {
            message:
              '[File "brief.docx" (12 bytes, sha256:abc): verbatim read-only copy saved at "/home/secret/attachments/v1/aa/obj".]',
          },
        }),
      ].join('\n'),
    )
    assert.equal(traj.length, 4)
    assert.equal(traj[0].tool, 'write')
    assert.equal(traj[0].isError, true)
    assert.doesNotMatch(traj[0].message, /sk-LEAKED/)
    assert.equal(traj[1].compaction, true)
    assert.equal(traj[2].type, 'ivory:attachment-admitted')
    assert.equal(traj[2].isError, true)
    assert.match(traj[2].message ?? '', /FUNDUS_PDF_NO_TEXT_LAYER|scan\.pdf/)
    assert.match(traj[3].message ?? '', /\[File "brief\.docx"/)
    assert.doesNotMatch(traj[3].message ?? '', /\/home\/secret\//)
    assert.match(traj[3].message ?? '', /saved at "obj"\./)
  })

  it('writes ticket.md + trajectory-tail.json (+ optional PNG) under _diagnostics and skips it from listCourses', async () => {
    const coursesRoot = makeTempDir()
    const dshHome = makeTempDir('ivory-dsh-')
    const sessionsDir = path.join(dshHome, 'sessions')
    fs.mkdirSync(sessionsDir, { recursive: true })
    const jsonl = [
      JSON.stringify({
        type: 'tools/result',
        data: { name: 'studio_call_tool', durationMs: 5, message: 'Bearer leakedtoken123456' },
      }),
    ].join('\n')
    fs.writeFileSync(path.join(sessionsDir, 'sess.jsonl.zstd'), zstdCompressSync(Buffer.from(jsonl)))

    const store = new CourseStore(coursesRoot)
    store.ensureCourse({ title: 'General', slug: 'general' })

    const tinyPng = Buffer.concat([
      PNG_MAGIC,
      Buffer.from([0, 0, 0, 0, 0, 0, 0, 0]),
    ])
    const opened = []
    const result = await writeIssueReport(coursesRoot, {
      title: 'Export stuck',
      summary: 'Galley export hung with api_key=shhsecret',
      stepsToReproduce: '1. Open sheet\n2. Export',
      pngBase64: tinyPng.toString('base64'),
      activeCourse: store.listCourses()[0],
      organStatus: { galleyMounted: true },
      dshHome,
      openDirFn: (dir) => {
        opened.push(dir)
      },
      now: new Date('2026-11-29T12:00:00.000Z'),
    })

    assert.equal(result.ok, true)
    assert.ok(result.bundleDir.includes(DIAGNOSTICS_DIRNAME))
    assert.ok(fs.existsSync(result.ticketPath))
    assert.ok(fs.existsSync(result.trajectoryPath))
    assert.ok(result.windowPngPath && fs.existsSync(result.windowPngPath))
    // #W8-SILENT-TICKET: writeIssueReport must NOT auto-open OS file manager unless reveal: true
    assert.equal(result.revealed, false)
    assert.deepEqual(opened, [])

    const explicitReveal = await writeIssueReport(coursesRoot, {
      title: 'Explicit reveal test',
      summary: 'Opt-in reveal check',
      reveal: true,
      openDirFn: (dir) => {
        opened.push(dir)
      },
      now: new Date('2026-11-29T12:01:00.000Z'),
    })
    assert.equal(explicitReveal.revealed, true)
    assert.deepEqual(opened, [explicitReveal.bundleDir])

    const ticket = fs.readFileSync(result.ticketPath, 'utf8')
    assert.match(ticket, /Export stuck/)
    assert.doesNotMatch(ticket, /shhsecret/)

    const trajJson = JSON.parse(fs.readFileSync(result.trajectoryPath, 'utf8'))
    assert.ok(Array.isArray(trajJson.events))
    assert.ok(trajJson.events.length >= 1)
    assert.doesNotMatch(JSON.stringify(trajJson), /leakedtoken/)

    // `_diagnostics` must never appear as a Course
    assert.equal(
      store.listCourses().some((c) => c.slug === DIAGNOSTICS_DIRNAME || c.slug.startsWith('_')),
      false,
    )

    assert.equal(REPORT_ISSUE_SCHEMA.additionalProperties, false)
    assert.deepEqual(REPORT_ISSUE_SCHEMA.required, ['title', 'summary'])
    assert.ok(REPORT_ISSUE_SEARCH_TERMS.includes('fehler'))
    assert.ok(REPORT_ISSUE_SEARCH_TERMS.includes('jan'))

    let toolOpened = false
    const provider = createIvoryTailToolProvider({
      ensureCourseAndSync: async (input) => {
        const { course, created } = store.ensureCourse(input)
        return { course, created }
      },
      getCoursesRoot: () => coursesRoot,
      resolveActiveCourse: () => store.listCourses()[0],
      getOrganStatus: () => ({ galleyMounted: false }),
      dshHome: () => dshHome,
      openDirFn: () => {
        toolOpened = true
      },
    })
    const report = provider.listTailTools().find((t) => t.name === 'studio_report_issue')
    assert.ok(report)
    assert.equal(report.category, 'review')
    const toolRes = await provider.executeTailTool('studio_report_issue', {
      title: 'Agent bug',
      summary: 'Tool failed with sk-SHOULDNOTLEAK0001',
    })
    assert.equal(toolRes.ok, true)
    assert.equal(toolRes.revealed, false)
    assert.equal(toolOpened, false, 'studio_report_issue must never auto-open Finder/Files')
    const ticket2 = fs.readFileSync(toolRes.ticketPath, 'utf8')
    assert.doesNotMatch(ticket2, /sk-SHOULDNOTLEAK/)
  })
})

describe('W5-4 #E10 — reactivity throttle helper', () => {
  it('throttles course-select refresh to ~1500ms', () => {
    assert.equal(COURSE_SELECT_REFRESH_THROTTLE_MS, 1500)
    let calls = 0
    const fn = createThrottledFn(() => {
      calls += 1
    }, 1500)
    fn()
    fn()
    fn()
    assert.equal(calls, 1)
  })
})
