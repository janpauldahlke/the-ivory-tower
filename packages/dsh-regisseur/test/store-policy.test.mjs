import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { tmpdir } from 'node:os'
import {
  HousekeeperRegistry,
  MAX_COMPASS_CHARS,
  RegisseurStore,
  checkFilesystemGuard,
  checkModeGuard,
  checkTailCategoryGuard,
  formatRepairSteerPrompt,
  formatStudioCompass,
} from '../lib/core.mjs'

describe('M1 — RegisseurStore LRU, Mode Authority & Federated Sweep', () => {
  it('enforces auto vs human lock authority deterministically', () => {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-store-'))
    try {
      const store = new RegisseurStore(dir)

      // Passive read does not pollute disk with empty state.json
      const initial = store.getSession('sess-1')
      assert.equal(initial.mode, 'build')
      assert.equal(initial.lockedBy, 'auto')
      assert.equal(initial.briefRev, 0)
      assert.equal(fs.existsSync(store.statePath), false)

      // Agent self-shift succeeds when lockedBy === 'auto'
      const shiftPlan = store.setMode('sess-1', 'plan', 'agent')
      assert.equal(shiftPlan.ok, true)
      assert.equal(shiftPlan.mode, 'plan')
      assert.equal(shiftPlan.lockedBy, 'auto')
      assert.equal(fs.existsSync(store.statePath), true)

      // Human clicking Review pins lockedBy === 'human'
      const humanPin = store.setMode('sess-1', 'review', 'human')
      assert.equal(humanPin.ok, true)
      assert.equal(humanPin.mode, 'review')
      assert.equal(humanPin.lockedBy, 'human')

      // Agent escape attempt is deterministically refused
      const escapeAttempt = store.setMode('sess-1', 'build', 'agent')
      assert.equal(escapeAttempt.ok, false)
      assert.equal(escapeAttempt.code, 'REGISSEUR_MODE_LOCKED_BY_HUMAN')
      assert.equal(store.getSession('sess-1').mode, 'review')

      // Human unlock back to Auto while keeping Review, or switching back to Build -> Auto
      const unlockAuto = store.setMode('sess-1', 'review', 'human', 'auto')
      assert.equal(unlockAuto.ok, true)
      assert.equal(unlockAuto.lockedBy, 'auto')

      const agentBackToBuild = store.setMode('sess-1', 'build', 'agent')
      assert.equal(agentBackToBuild.ok, true)
      assert.equal(agentBackToBuild.mode, 'build')
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('evicts oldest sessions down to maxSessions = 30 and bumps briefRev only on real changes', () => {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-lru-'))
    try {
      let tick = 1000
      const store = new RegisseurStore(
        dir,
        { maxSessions: 30 },
        { now: () => new Date(tick++ * 1000).toISOString() },
      )

      for (let i = 1; i <= 35; i++) {
        store.updateBrief(`sess-${String(i).padStart(2, '0')}`, {
          goal: `Goal ${i}`,
        })
      }

      const retained = store.listSessions()
      assert.equal(retained.length, 30)
      const ids = new Set(retained.map((r) => r.sessionId))
      for (let i = 1; i <= 5; i++) {
        assert.equal(ids.has(`sess-${String(i).padStart(2, '0')}`), false, `sess-0${i} should be evicted`)
      }
      for (let i = 6; i <= 35; i++) {
        assert.equal(ids.has(`sess-${String(i).padStart(2, '0')}`), true)
      }

      // Updating with identical values does NOT bump briefRev
      const first = store.getSession('sess-35')
      assert.equal(first.briefRev, 1)
      const same = store.updateBrief('sess-35', { goal: 'Goal 35' })
      assert.equal(same.changed, false)
      assert.equal(same.session.briefRev, 1)

      const mod = store.updateBrief('sess-35', {
        decisions: ['Use media-below for timeline'],
      })
      assert.equal(mod.changed, true)
      assert.equal(mod.session.briefRev, 2)

      const cleared = store.clearBrief('sess-35')
      assert.equal(cleared.changed, true)
      assert.equal(cleared.session.briefRev, 3)
      assert.equal(cleared.session.brief.goal, '')
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('runs federated HousekeeperRegistry sweep with dryRun forwarding and error isolation', async () => {
    const registry = new HousekeeperRegistry()
    const d1 = registry.register('plates', (_cwd, opts) => ({
      removedPlates: ['plt-deadbeef'],
      dryRun: Boolean(opts?.dryRun),
    }))
    registry.register('broken', () => {
      throw new Error('simulated organ failure')
    })

    const res = await registry.sweep('/course/history-9b', { dryRun: true })
    assert.equal(res.ok, true)
    assert.deepEqual(res.results.plates, { removedPlates: ['plt-deadbeef'], dryRun: true })
    assert.equal(res.results.broken.ok, false)

    d1()
    const resAfterDispose = await registry.sweep('/course/history-9b')
    assert.equal('plates' in resAfterDispose.results, false)
  })
})

describe('M1 — Filesystem .dsh/* Shield, 3-Posture Matrix & Compass Cap', () => {
  it('blocks write/edit/apply_patch under .dsh/{galley,plates,regisseur} including path traversal', () => {
    const cwd = '/course'
    assert.ok(
      checkFilesystemGuard('write', { file_path: '/course/.dsh/galley/p-1/packet.json' }, cwd),
    )
    assert.ok(
      checkFilesystemGuard('edit', { file_path: '../course/.dsh/plates/index.json' }, '/course/sub'),
    )
    assert.ok(
      checkFilesystemGuard('write', { path: '.dsh/regisseur/state.json' }, cwd),
    )
    assert.ok(
      checkFilesystemGuard('write', { file_path: '.dsh/morgue/ledger.jsonl' }, cwd),
    )
    assert.ok(
      checkFilesystemGuard('edit', { file_path: '/course/.dsh/morgue/ledger.jsonl' }, cwd),
    )
    assert.ok(
      checkFilesystemGuard(
        'apply_patch',
        { patch: '*** Update File: .dsh/galley/p-1/packet.json\n@@' },
        cwd,
      ),
    )

    // Normal workspace files and non-write tools remain 100% allowed
    assert.equal(checkFilesystemGuard('write', { file_path: '/course/notes.md' }, cwd), undefined)
    assert.equal(
      checkFilesystemGuard('read', { file_path: '/course/.dsh/galley/p-1/packet.json' }, cwd),
      undefined,
    )
  })

  it('enforces the exact 3-posture direct & tail-category matrix', () => {
    // Build: 100% open
    assert.equal(checkModeGuard('build', 'galley_edit_block'), undefined)
    assert.equal(checkModeGuard('build', 'write'), undefined)
    assert.equal(checkModeGuard('build', 'edit'), undefined)
    assert.equal(checkModeGuard('build', 'apply_patch'), undefined)
    assert.equal(checkTailCategoryGuard('build', 'plates'), undefined)

    // Plan: blocks galley mutations/annotate/export, raw FS writes & plates; allows status/read/search/intake/planning
    assert.ok(checkModeGuard('plan', 'galley_open'))
    assert.ok(checkModeGuard('plan', 'galley_edit_block'))
    assert.ok(checkModeGuard('plan', 'galley_annotate'))
    assert.ok(checkModeGuard('plan', 'galley_export'))
    assert.ok(checkModeGuard('plan', 'write'))
    assert.ok(checkModeGuard('plan', 'edit'))
    assert.ok(checkModeGuard('plan', 'apply_patch'))
    assert.equal(checkModeGuard('plan', 'galley_status'), undefined)
    assert.equal(checkModeGuard('plan', 'galley_read_block'), undefined)
    assert.equal(checkModeGuard('plan', 'fundus_search'), undefined)
    assert.ok(checkTailCategoryGuard('plan', 'plates'))
    assert.equal(checkTailCategoryGuard('plan', 'planning'), undefined)
    assert.equal(checkTailCategoryGuard('plan', 'archive-intake'), undefined)

    // Review: blocks galley_open & galley_edit_block + raw FS writes; ALLOWS galley_annotate & galley_read_block
    assert.ok(checkModeGuard('review', 'galley_open'))
    assert.ok(checkModeGuard('review', 'galley_edit_block'))
    assert.ok(checkModeGuard('review', 'write'))
    assert.ok(checkModeGuard('review', 'edit'))
    assert.ok(checkModeGuard('review', 'apply_patch'))
    assert.equal(checkModeGuard('review', 'galley_annotate'), undefined)
    assert.equal(checkModeGuard('review', 'galley_read_block'), undefined)
    assert.equal(checkModeGuard('review', 'galley_status'), undefined)
    assert.ok(checkTailCategoryGuard('review', 'plates'))
    assert.ok(checkTailCategoryGuard('review', 'archive-intake'))
    assert.ok(checkTailCategoryGuard('review', 'planning'))
    assert.equal(checkTailCategoryGuard('review', 'review'), undefined)
  })

  it('blocks APFS case-folded .dsh/* paths and working_directory-relative writes (Wave-7 P1-4 / P3-8)', () => {
    const cwd = '/course'
    assert.ok(checkFilesystemGuard('write', { file_path: '/course/.DSH/morgue/ledger.jsonl' }, cwd))
    assert.ok(checkFilesystemGuard('write', { file_path: '/course/.dsh/Morgue/ledger.jsonl' }, cwd))
    assert.ok(checkFilesystemGuard('write', { file_path: '/course/.Dsh/galley/p-1/packet.json' }, cwd))
    assert.ok(
      checkFilesystemGuard(
        'write',
        { path: 'ledger.jsonl', working_directory: '/course/.dsh/morgue' },
        cwd,
      ),
    )
    assert.ok(
      checkFilesystemGuard(
        'edit',
        { file_path: 'packet.json', workdir: '.dsh/galley/p-1' },
        cwd,
      ),
    )
    assert.equal(
      checkFilesystemGuard('write', { path: 'notes.md', working_directory: '/course/exports' }, cwd),
      undefined,
    )
  })

  it('caps Studio Compass output strictly <= 560 chars and formats repair prompts cleanly', () => {
    const hugeBrief = {
      goal: 'G'.repeat(300),
      audience: 'A'.repeat(200),
      constraints: ['C'.repeat(200), 'D'.repeat(200)],
      decisions: ['E'.repeat(200)],
      pinnedRefs: ['src-111111111111', 'pas-222222222222'],
      openQuestions: ['Q'.repeat(200)],
    }
    const compass = formatStudioCompass({
      record: {
        sessionId: 's1',
        mode: 'plan',
        lockedBy: 'human',
        briefRev: 4,
        brief: hugeBrief,
        createdAt: '2026-11-28T00:00:00.000Z',
        updatedAt: '2026-11-28T00:00:00.000Z',
      },
      cwd: '/home/hagbard/IvoryTower/Courses/geschichte-9b',
      fundusSources: 12,
      platesCount: 3,
      tailToolCount: 11,
      isInitialRitual: true,
    })
    assert.ok(compass.length <= MAX_COMPASS_CHARS, `Expected <= 560, got ${compass.length}`)
    assert.match(compass, /Course: geschichte-9b/)

    const repair = formatRepairSteerPrompt({
      packetId: 'p-12345678',
      rev: 5,
      issues: [
        {
          kind: 'overflow',
          code: 'GALLEY_PAGE_OVERFLOW',
          sheetId: 's1',
          message: 'Sheet s1 overflows targetPages by 3 lines.',
        },
      ],
    })
    assert.match(repair, /p-12345678/)
    assert.match(repair, /GALLEY_PAGE_OVERFLOW @ s1/)
  })
})
