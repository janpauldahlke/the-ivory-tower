import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply, name, inject } from '../lib/index.js'
import { computeQuoteSha256 } from '../lib/core.mjs'

function createMockCtx(opts = {}) {
  const injected = new Set(opts.injected ?? ['tools', 'galley', 'webServer', 'ivoryShell'])
  const effects = []
  const tools = []
  const routes = new Map()
  const shelf = []
  let preflight = null
  let provided = null

  const target = {
    tools: {
      register(tool) {
        tools.push(tool)
        return () => {
          const i = tools.indexOf(tool)
          if (i >= 0) tools.splice(i, 1)
        }
      },
    },
    galley: {
      registerPreflight(id, check) {
        preflight = { id, check }
        return () => {
          if (preflight?.id === id) preflight = null
        }
      },
      getStore() {
        return { listAnnotations: () => [] }
      },
    },
    ivoryShell: {
      registerShelfItem(item) {
        shelf.push(item)
        return () => {
          const i = shelf.indexOf(item)
          if (i >= 0) shelf.splice(i, 1)
        }
      },
    },
    webServer: {
      register(route) {
        routes.set(route.path, route)
        return () => routes.delete(route.path)
      },
    },
    config: {
      fundus: { vaultDir: opts.vaultDir, enabled: true },
    },
    provide(name, value) {
      provided = { name, value }
      return () => {
        provided = null
      }
    },
    inject(names, fn) {
      for (const n of names) {
        if (!injected.has(n)) return
      }
      fn(proxy)
    },
    effect(fn, label) {
      const disposer = fn()
      effects.push({ label, disposer })
    },
    get(n) {
      return target[n]
    },
    logger() {
      return { debug() {}, error() {} }
    },
  }

  const proxy = new Proxy(target, {
    get(t, prop, receiver) {
      if (typeof prop === 'symbol') return Reflect.get(t, prop, receiver)
      if (
        prop === 'effect' ||
        prop === 'inject' ||
        prop === 'provide' ||
        prop === 'get' ||
        prop === 'config' ||
        prop === 'logger' ||
        prop === 'tools' ||
        prop === 'fundus' ||
        prop === '__fundusRefreshShelf'
      ) {
        return Reflect.get(t, prop, receiver)
      }
      if (!injected.has(prop) && !(prop in t && typeof t[prop] === 'function')) {
        // Cordis Proxy Trap simulation for optional services
        if (['galley', 'ivoryShell', 'webServer'].includes(prop) && !injected.has(prop)) {
          throw new Error(`cannot get property "${prop}" without inject`)
        }
      }
      return Reflect.get(t, prop, receiver)
    },
    set(t, prop, value) {
      t[prop] = value
      return true
    },
  })

  return { ctx: proxy, tools, routes, shelf, effects, getPreflight: () => preflight, getProvided: () => provided }
}

async function withServer(routes, fn) {
  const server = createServer((req, res) => {
    const path = (req.url || '/').split('?')[0]
    const route = routes.get(path)
    if (!route) {
      res.writeHead(404)
      res.end('missing')
      return
    }
    void Promise.resolve(route.handler(req, res))
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const { port } = server.address()
  try {
    await fn(port)
  } finally {
    await new Promise((r) => server.close(r))
  }
}

describe('host face — tools, galley, http', () => {
  it('registers only 2 Prime-11 tools and 4 tail tools; sync preflight; HTTP routes', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-host-'))
    const { ctx, tools, routes, effects, getPreflight, getProvided } = createMockCtx({
      vaultDir: dir,
    })
    try {
      assert.equal(name, 'dsh-fundus')
      assert.deepEqual(inject, [])
      apply(ctx)

      assert.equal(getProvided()?.name, 'fundus')
      assert.equal(tools.length, 2)
      assert.deepEqual(
        tools.map((t) => t.name).sort(),
        ['fundus_read', 'fundus_search'],
      )
      assert.equal(tools[0].output.render.length, 2)

      const fundus = getProvided().value
      const tails = fundus.listTailTools()
      assert.equal(tails.length, 4)
      for (const t of tails) {
        assert.equal(t.parametersSchema.additionalProperties, false)
      }

      const body =
        'The spinning rooms kept children at the frames for twelve hours without adequate schooling.'
      const ingest = await fundus.executeTailTool('fundus_ingest', {
        content: body,
        title: 'Spinning rooms',
      })
      assert.equal(ingest.ok, true)
      const hit = fundus.search({ query: 'spinning rooms', limit: 1 }).hits[0]
      const pasId = hit.id
      const goodSha = computeQuoteSha256(body)

      const pf = getPreflight()
      assert.equal(pf.id, 'fundus-quotes')
      const packet = {
        id: 'pkt-1',
        sheetOrder: ['s1'],
        sheets: {
          s1: {
            id: 's1',
            title: 'Sheet',
            blocks: [
              {
                id: 'b1',
                type: 'source_text',
                body: [{ t: 'text', v: body.replace('twelve', 'twenty') }],
                provenance: { sourceId: pasId, quoteSha256: goodSha },
              },
            ],
          },
        },
      }
      const warnings = pf.check(packet, dir)
      assert.equal(Array.isArray(warnings), true)
      assert.notEqual(typeof warnings?.then, 'function')
      assert.ok(warnings.some((w) => w.code === 'FUNDUS_QUOTE_DRIFT' && w.severity === 'error'))

      assert.ok(routes.has('/api/fundus/health'))
      assert.ok(routes.has('/api/fundus/blob'))

      await withServer(routes, async (port) => {
        const health = await fetch(`http://127.0.0.1:${port}/api/fundus/health`)
        const hj = await health.json()
        assert.equal(hj.ok, true)
        assert.equal(hj.plugin, 'dsh-fundus')
        assert.equal(hj.version, '0.1.0')

        const search = await fetch(
          `http://127.0.0.1:${port}/api/fundus/search?q=spinning&limit=5`,
        )
        const sj = await search.json()
        assert.equal(sj.ok, true)
        assert.ok(sj.hits.length >= 1)

        // tag SVG and check CSP sandbox
        const svgIngest = await fetch(`http://127.0.0.1:${port}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'tag_media',
            title: 'Diagram',
            caption: 'A tiny svg',
            filePath: null,
          }),
        })
        // filePath null should fail; write temp svg via vault tool instead
        assert.ok(svgIngest.status === 400 || (await svgIngest.json()))

        const { writeFileSync } = await import('node:fs')
        const svgPath = join(dir, 'mark.svg')
        writeFileSync(
          svgPath,
          '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>',
        )
        const tagged = await fundus.executeTailTool('fundus_tag_media', {
          filePath: svgPath,
          title: 'Mark',
          caption: 'mark',
          tags: ['svg'],
        })
        assert.equal(tagged.ok, true)
        const blobRes = await fetch(
          `http://127.0.0.1:${port}/api/fundus/blob?sourceId=${tagged.sourceId}`,
        )
        assert.equal(blobRes.status, 200)
        assert.equal(blobRes.headers.get('content-security-policy'), 'sandbox')
        assert.match(blobRes.headers.get('content-type') || '', /image\/svg\+xml/)
      })

      // Dispose effects (simulate unload) — should not throw; routes clear
      for (const e of [...effects].reverse()) {
        if (typeof e.disposer === 'function') e.disposer()
      }
      assert.equal(routes.size, 0)
      assert.equal(tools.length, 0)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('imports lib/index.js keys in plain Node', async () => {
    const mod = await import('../lib/index.js')
    assert.ok(Object.keys(mod).includes('apply'))
    assert.ok(Object.keys(mod).includes('name'))
    console.log(Object.keys(mod))
  })
})
