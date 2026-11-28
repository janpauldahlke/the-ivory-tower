import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import * as http from 'node:http'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { createPlatesService, PLATE_ID_RE } from '../lib/core.mjs'
import {
  apply,
  createPlatesHttpHandler,
  PLATES_HTTP_ROUTES,
} from '../lib/index.js'

function request(port, method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: urlPath,
        method,
        headers: { 'content-type': 'application/json' },
      },
      (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          })
        })
      },
    )
    req.on('error', reject)
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body))
    req.end()
  })
}

describe('StudioTailToolProvider schemas', () => {
  it('exposes 5 strict flat schemas; receipts omit raw svg', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'plates-tools-'))
    try {
      const plates = createPlatesService({ defaultCwd: cwd })
      const tools = plates.listTailTools()
      assert.equal(tools.length, 5)
      for (const t of tools) {
        assert.equal(t.category, 'plates')
        assert.equal(t.owner, 'dsh-plates')
        assert.equal(t.parametersSchema.additionalProperties, false)
        assert.equal(t.parametersSchema.type, 'object')
        for (const [key, prop] of Object.entries(t.parametersSchema.properties)) {
          assert.ok(
            ['string', 'number', 'integer', 'boolean', 'array'].includes(prop.type),
            key,
          )
          if (prop.type === 'array') {
            assert.ok(prop.items)
            assert.ok(['string', 'number', 'integer', 'boolean'].includes(prop.items.type))
          }
        }
      }
      const receipt = await plates.executeTailTool(
        'plates_timeline',
        {
          title: 'T',
          events: ['1 | A', '2 | B'],
          stageToGalley: false,
        },
        { cwd },
      )
      assert.equal(receipt.ok, true)
      assert.ok(PLATE_ID_RE.test(receipt.plateId))
      assert.equal(JSON.stringify(receipt).includes('<svg'), false)
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })
})

describe('checkPlatesLayout preflight', () => {
  it('is synchronous and emits missing-asset + wide-svg warnings', () => {
    const plates = createPlatesService()
    const packet = {
      id: 'p1',
      title: 'P',
      rev: 1,
      sheetOrder: ['s1'],
      sheets: {
        s1: {
          id: 's1',
          title: 'S',
          blocks: [
            {
              id: 'b1',
              type: 'p',
              slot: { mode: 'media-below', asset: { id: 'a9', path: 'assets/a9.svg', alt: 'x' } },
            },
            {
              id: 'b2',
              type: 'p',
              slot: {
                mode: 'media-right',
                asset: { id: 'a1', path: 'assets/a1.svg', alt: 'wide' },
              },
            },
          ],
        },
      },
      assets: {
        a1: {
          id: 'a1',
          path: 'assets/a1.svg',
          bytesSha256: 'x',
          mimeType: 'image/svg+xml',
          widthPx: 680,
          heightPx: 200,
        },
      },
    }
    const res = plates.checkPlatesLayout(packet, '/tmp')
    assert.equal(Array.isArray(res), true)
    assert.ok(res.some((w) => w.code === 'PLATES_MISSING_ASSET' && w.severity === 'error'))
    assert.ok(res.some((w) => w.code === 'PLATES_WIDE_SVG_IN_SIDE_SLOT' && w.severity === 'warn'))
  })
})

describe('/api/plates HTTP', () => {
  let server
  let port
  let cwd
  let plates

  before(async () => {
    cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'plates-http-'))
    plates = createPlatesService({ defaultCwd: cwd })
    await plates.executeTailTool(
      'plates_chart',
      {
        title: 'HTTP Chart',
        chartType: 'bar',
        xLabels: ['A', 'B'],
        series: ['S: 1, 2'],
        stageToGalley: false,
      },
      { cwd },
    )
    const handler = createPlatesHttpHandler({
      plates,
      getGalley: () => undefined,
    })
    server = http.createServer((req, res) => {
      void handler(req, res)
    })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = server.address().port
  })

  after(async () => {
    await new Promise((resolve) => server.close(resolve))
    fs.rmSync(cwd, { recursive: true, force: true })
  })

  it('health + list + svg CSP + path-traversal 400', async () => {
    const health = await request(port, 'GET', '/api/plates/health')
    assert.equal(health.status, 200)
    const hj = JSON.parse(health.body)
    assert.equal(hj.ok, true)
    assert.equal(hj.plugin, 'dsh-plates')
    assert.equal(hj.version, '0.1.3')

    const list = await request(port, 'GET', `/api/plates/list?cwd=${encodeURIComponent(cwd)}`)
    assert.equal(list.status, 200)
    const lj = JSON.parse(list.body)
    assert.ok(lj.plates.length >= 1)
    const id = lj.plates[0].id

    const svg = await request(
      port,
      'GET',
      `/api/plates/svg?cwd=${encodeURIComponent(cwd)}&id=${id}`,
    )
    assert.equal(svg.status, 200)
    assert.match(svg.headers['content-type'], /image\/svg\+xml/)
    assert.equal(
      svg.headers['content-security-policy'],
      "default-src 'none'; style-src 'unsafe-inline'",
    )
    assert.equal(svg.headers['x-content-type-options'], 'nosniff')
    assert.match(svg.body, /^<svg /)

    const bad = await request(
      port,
      'GET',
      `/api/plates/svg?cwd=${encodeURIComponent(cwd)}&id=${encodeURIComponent('../etc/passwd')}`,
    )
    assert.equal(bad.status, 400)
  })
})

describe('apply(ctx) Cordis seams', () => {
  it('registers preflight, shelf, routes; effect disposer unregisters on unload only', async () => {
    const registered = new Map()
    const effectDisposers = []

    const webServer = {
      register({ path, handler }) {
        registered.set(path, handler)
        return () => {
          registered.delete(path)
        }
      },
    }
    const preflights = new Map()
    const galley = {
      registerPreflight(id, check) {
        preflights.set(id, check)
        return () => preflights.delete(id)
      },
      getStore: () => ({ load: () => null }),
      getSessionPacketId: () => null,
    }
    const shelf = new Map()
    const ivoryShell = {
      registerShelfItem(item) {
        shelf.set(item.id, item)
        return () => shelf.delete(item.id)
      },
    }

    function attachEffect(target) {
      target.effect = (fn) => {
        // Cordis: run immediately; return value is disposer
        const d = fn()
        if (typeof d === 'function') effectDisposers.push(d)
      }
    }

    const ctx = {
      provide(name, value) {
        ctx[name] = value
        return () => {
          delete ctx[name]
        }
      },
      get(name) {
        if (!(name in ctx)) throw new Error(`cannot get property "${name}" without inject`)
        return ctx[name]
      },
      inject(names, fn) {
        const inner = {
          webServer,
          galley,
          ivoryShell,
        }
        attachEffect(inner)
        // Proxy guard: only allow injected names
        const proxy = new Proxy(inner, {
          get(t, prop) {
            if (prop === 'effect') return t.effect
            if (names.includes(prop) || prop in t) return t[prop]
            throw new Error(`cannot get property "${String(prop)}" without inject`)
          },
        })
        fn(proxy)
      },
      logger: () => ({ debug() {} }),
    }
    attachEffect(ctx)

    apply(ctx)

    assert.ok(ctx.plates)
    assert.equal(typeof ctx.plates.listTailTools, 'function')
    assert.equal(preflights.has('plates-layout'), true)
    assert.equal(shelf.get('plates-board')?.rightTabKind, 'plates')
    assert.equal(shelf.get('plates-board')?.badge, undefined)
    assert.equal(registered.size, PLATES_HTTP_ROUTES.length)
    // Must still be mounted after apply (disposer not invoked yet)
    for (const p of PLATES_HTTP_ROUTES) assert.ok(registered.has(p))

    // Agent tail-tool mutation refreshes ivoryShell shelf badge automatically
    const tmpCwd = fs.mkdtempSync(path.join(os.tmpdir(), 'plates-badge-'))
    try {
      await ctx.plates.executeTailTool(
        'plates_timeline',
        { title: 'Badge Sync', events: ['1989 | Mauerfall', '1990 | Einheit'], stageToGalley: false },
        { cwd: tmpCwd },
      )
      assert.equal(shelf.get('plates-board')?.badge, 1)
    } finally {
      fs.rmSync(tmpCwd, { recursive: true, force: true })
    }

    const before = registered.size
    assert.ok(before > 0)
    for (const d of effectDisposers) d()
    assert.equal(registered.size, 0)
    assert.equal(preflights.has('plates-layout'), false)
  })
})
