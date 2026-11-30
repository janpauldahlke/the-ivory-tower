import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { tmpdir } from 'node:os'
import { VERSION, apply } from '../lib/index.js'

describe('CR-002 Wave-3 dogfood completion (dsh-regisseur@0.1.2)', () => {
  it('makes op optional on studio_brief with deterministic update / set_mode / read inference while rejecting invalid explicit op', async () => {
    assert.equal(VERSION, '0.1.4')
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-cr002-'))
    const effects = []
    const registeredTools = new Map()
    const services = {
      tools: {
        register(def) {
          registeredTools.set(def.name, def)
          return () => registeredTools.delete(def.name)
        },
        guard: () => () => {},
      },
    }
    const ctx = {
      logger: { debug() {}, info() {}, warn() {}, error() {} },
      effect(fn) {
        const d = fn()
        if (typeof d === 'function') effects.push(d)
      },
      provide(name, val) {
        services[name] = val
        return () => delete services[name]
      },
      get: (n) => services[n],
      inject(names, cb) {
        if (names.every((n) => services[n])) cb(ctx)
      },
      on: () => () => {},
    }

    apply(ctx)
    const briefTool = registeredTools.get('studio_brief')
    assert.ok(briefTool)
    assert.equal(briefTool.parameters.additionalProperties, false)
    assert.deepEqual(briefTool.parameters.required, [])
    assert.match(briefTool.parameters.properties.op.description, /Optional: defaults to "update"/)

    const agent = {
      session: { id: 'sess-politik', header: { id: 'sess-politik', cwd: dir } },
    }

    try {
      // 1. Omitting `op` when brief fields are supplied defaults to `"update"`
      const upd = await briefTool.execute(
        {
          goal: 'BNPL 10c',
          audience: 'Politik Klasse 10c',
          constraints: ['45m', '1 Seite AB'],
          decisions: ['Wirkungsgefüge mit plates_flow'],
        },
        { agent },
      )
      assert.equal(upd.ok, true)
      assert.equal(upd.op, 'update')
      assert.equal(upd.session.briefRev, 1)
      assert.equal(upd.session.brief.goal, 'BNPL 10c')
      assert.deepEqual(upd.session.brief.constraints, ['45m', '1 Seite AB'])

      // 2. Omitting `op` when only `mode` is supplied shifts auto-locked posture
      const shifted = await briefTool.execute({ mode: 'review' }, { agent })
      assert.equal(shifted.ok, true)
      assert.equal(shifted.session.mode, 'review')
      assert.equal(shifted.session.briefRev, 1, 'mode shift alone does not mutate briefRev')

      // 3. Omitting `op` with `{}` reads current session state & brief with 0 mutations
      const readRes = await briefTool.execute({}, { agent })
      assert.equal(readRes.ok, true)
      assert.equal(readRes.op, 'read')
      assert.equal(readRes.session.mode, 'review')
      assert.equal(readRes.session.briefRev, 1)
      assert.equal(readRes.session.brief.goal, 'BNPL 10c')

      // 4. Explicit invalid `op: 'bogus'` still returns `REGISSEUR_INVALID_BRIEF_OP`
      const bad = await briefTool.execute({ op: 'bogus' }, { agent })
      assert.equal(bad.ok, false)
      assert.equal(bad.code, 'REGISSEUR_INVALID_BRIEF_OP')
    } finally {
      for (const d of effects.reverse()) await d()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
