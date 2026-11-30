import { createHash, randomBytes } from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'
import type {
  GalleyServiceLike,
  GalleyStagedMediaReceiptLike,
  PlateMountLink,
  PlateRecord,
  PlateSpec,
  PlateStagedReceipt,
} from '../shared/types.ts'
import { PLATE_ID_RE, PlateCompileError } from '../shared/types.ts'
import { resolvePlatesConfig, type ResolvedPlatesConfig } from './config.ts'
import { compilePlate } from './compile.ts'

export function generatePlateId(): string {
  return `plt-${randomBytes(4).toString('hex')}`
}

export function sha256Hex(buf: Buffer | string): string {
  return createHash('sha256').update(buf).digest('hex')
}

function atomicWriteFileSync(target: string, data: string | Buffer): void {
  const dir = path.dirname(target)
  fs.mkdirSync(dir, { recursive: true })
  const tmp = `${target}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`
  fs.writeFileSync(tmp, data)
  const fd = fs.openSync(tmp, 'r+')
  try {
    fs.fsyncSync(fd)
  } finally {
    fs.closeSync(fd)
  }
  fs.renameSync(tmp, target)
}

interface PlateIndex {
  version: 1
  plates: Record<string, PlateRecord>
}

export interface UpsertPlateArgs {
  readonly spec: PlateSpec
  readonly plateId?: string
  readonly packetId?: string
  readonly stageToGalley?: boolean
  readonly sessionId?: string
  readonly galley?: GalleyServiceLike
}

export interface UpsertPlateResult {
  readonly record: PlateRecord
  readonly staged: PlateStagedReceipt | null
  readonly svg: string
}

export interface HousekeepingResult {
  readonly removedPlates: string[]
  readonly removedOrphanFiles: number
  readonly prunedMountLinks: number
  readonly dryRun?: boolean
}

export interface ExportResult {
  readonly ok: true
  readonly plateId: string
  readonly exportPath: string
  readonly relativePath: string
  readonly bytesSha256: string
}

export interface DeleteResult {
  readonly ok: true
  readonly plateId: string
  readonly keptReferencedAssets: number
}

export class PlateStore {
  readonly cwd: string
  readonly rootDir: string
  readonly svgDir: string
  readonly indexPath: string
  readonly config: ResolvedPlatesConfig

  constructor(cwd: string, rawConfig: unknown = {}) {
    this.cwd = path.resolve(cwd)
    this.rootDir = path.join(this.cwd, '.dsh', 'plates')
    this.svgDir = path.join(this.rootDir, 'svg')
    this.indexPath = path.join(this.rootDir, 'index.json')
    this.config = resolvePlatesConfig(rawConfig)
  }

  private ensureDirs(): void {
    fs.mkdirSync(this.svgDir, { recursive: true })
  }

  private readIndex(): PlateIndex {
    this.ensureDirs()
    if (!fs.existsSync(this.indexPath)) return { version: 1, plates: {} }
    try {
      const raw = JSON.parse(fs.readFileSync(this.indexPath, 'utf8')) as PlateIndex
      if (!raw || raw.version !== 1 || typeof raw.plates !== 'object') {
        return { version: 1, plates: {} }
      }
      return raw
    } catch {
      return { version: 1, plates: {} }
    }
  }

  private writeIndex(index: PlateIndex): void {
    atomicWriteFileSync(this.indexPath, JSON.stringify(index, null, 2) + '\n')
  }

  private svgPath(id: string): string {
    return path.join(this.svgDir, `${id}.svg`)
  }

  list(): PlateRecord[] {
    const index = this.readIndex()
    return Object.values(index.plates).sort((a, b) =>
      a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0,
    )
  }

  get(plateId: string): PlateRecord | null {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError('PLATES_INVALID_ID', `Invalid plateId "${plateId}".`)
    }
    return this.readIndex().plates[plateId] ?? null
  }

  readSvg(plateId: string): string | null {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError('PLATES_INVALID_ID', `Invalid plateId "${plateId}".`)
    }
    const p = this.svgPath(plateId)
    if (!fs.existsSync(p)) return null
    return fs.readFileSync(p, 'utf8')
  }

  upsertPlate(args: UpsertPlateArgs): UpsertPlateResult {
    let plateId = args.plateId
    if (plateId !== undefined) {
      if (!PLATE_ID_RE.test(plateId)) {
        throw new PlateCompileError('PLATES_INVALID_ID', `Invalid plateId "${plateId}".`)
      }
    } else {
      plateId = generatePlateId()
    }

    const compiled = compilePlate(args.spec)
    const svgBytes = Buffer.from(compiled.svg, 'utf8')
    const bytesSha256 = sha256Hex(svgBytes)
    const now = new Date().toISOString()

    const index = this.readIndex()
    const existing = index.plates[plateId]
    const createdAt = existing?.createdAt ?? now
    let mountedIn: PlateMountLink[] = existing?.mountedIn ? [...existing.mountedIn] : []

    // Write SVG first
    atomicWriteFileSync(this.svgPath(plateId), svgBytes)

    const stageToGalley = args.stageToGalley !== false
    let staged: PlateStagedReceipt | null = null
    const galley = args.galley

    const targetPacketId =
      args.packetId ??
      (args.sessionId && galley
        ? galley.getSessionPacketId(this.cwd, args.sessionId)
        : null)

    if (args.packetId && galley) {
      const pkt = galley.getStore(this.cwd).load(args.packetId)
      if (!pkt) {
        throw new PlateCompileError(
          'PLATES_PACKET_NOT_FOUND',
          `Galley packet "${args.packetId}" not found.`,
        )
      }
    }

    if (stageToGalley && galley && targetPacketId) {
      staged = this.stageIntoPacket(galley, targetPacketId, plateId, compiled, bytesSha256, svgBytes, mountedIn)
      // refresh mountedIn from staging
      const link = staged
        ? {
            packetId: staged.packetId,
            assetId: staged.assetId,
            path: staged.path,
            mountedAt: now,
          }
        : null
      if (link) {
        const without = mountedIn.filter((m) => m.packetId !== link.packetId)
        mountedIn = [...without, link]
      }
    }

    // Re-push to other existing mounts on update (skip packet already staged above)
    if (existing && existing.mountedIn.length > 0 && galley) {
      const store = galley.getStore(this.cwd)
      const kept: PlateMountLink[] = []
      for (const link of mountedIn) {
        if (staged && link.packetId === staged.packetId) {
          kept.push(link)
          continue
        }
        const pkt = store.load(link.packetId)
        if (!pkt?.assets?.[link.assetId]) continue
        store.addAsset?.(
          link.packetId,
          {
            id: link.assetId,
            path: `assets/${link.assetId}.svg`,
            bytesSha256,
            mimeType: 'image/svg+xml',
            widthPx: compiled.widthPx,
            heightPx: compiled.heightPx,
          },
          svgBytes,
          { bumpRev: true },
        )
        kept.push(link)
      }
      mountedIn = kept
      if (staged) {
        const s = staged
        if (!mountedIn.some((m) => m.packetId === s.packetId && m.assetId === s.assetId)) {
          mountedIn.push({
            packetId: s.packetId,
            assetId: s.assetId,
            path: s.path,
            mountedAt: now,
          })
        }
      }
    }

    const record: PlateRecord = {
      id: plateId,
      kind: compiled.kind,
      title: compiled.title,
      size: compiled.size,
      widthPx: compiled.widthPx,
      heightPx: compiled.heightPx,
      bytesSha256,
      spec: args.spec,
      createdAt,
      updatedAt: now,
      mountedIn,
    }
    index.plates[plateId] = record
    this.writeIndex(index)

    this.runHousekeeping({
      nowMs: Date.now(),
      galley,
      protectId: plateId,
    })

    return { record, staged, svg: compiled.svg }
  }

  private stageIntoPacket(
    galley: GalleyServiceLike,
    packetId: string,
    plateId: string,
    compiled: { widthPx: number; heightPx: number },
    bytesSha256: string,
    svgBytes: Buffer,
    mountedIn: readonly PlateMountLink[],
  ): PlateStagedReceipt {
    const store = galley.getStore(this.cwd)
    const packet = store.load(packetId)
    if (!packet) {
      throw new PlateCompileError('PLATES_PACKET_NOT_FOUND', `Galley packet "${packetId}" not found.`)
    }

    const existingLink = mountedIn.find((m) => m.packetId === packetId)
    let assetId = existingLink?.assetId
    if (assetId && packet.assets[assetId]) {
      // reuse
    } else {
      let n = packet.nextAssetSeq ?? 1
      while (`a${n}` in packet.assets) n++
      if (Object.keys(packet.assets).length >= 20) {
        throw new PlateCompileError(
          'PLATES_GALLEY_ASSET_LIMIT',
          'Packet already holds the maximum 20 assets; delete or reuse an existing plateId.',
        )
      }
      assetId = `a${n}`
    }

    if (!store.addAsset) {
      throw new PlateCompileError('PLATES_INVALID_SPEC', 'Galley store does not support addAsset.')
    }

    store.addAsset(
      packetId,
      {
        id: assetId,
        path: `assets/${assetId}.svg`,
        bytesSha256,
        mimeType: 'image/svg+xml',
        widthPx: compiled.widthPx,
        heightPx: compiled.heightPx,
      },
      svgBytes,
      { bumpRev: true },
    )

    void plateId
    return { packetId, assetId, path: `assets/${assetId}.svg` }
  }

  stagePlate(
    plateId: string,
    opts: { packetId?: string; sessionId?: string; galley?: GalleyServiceLike },
  ): PlateStagedReceipt {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError('PLATES_INVALID_ID', `Invalid plateId "${plateId}".`)
    }
    const index = this.readIndex()
    const record = index.plates[plateId]
    if (!record) throw new PlateCompileError('PLATES_NOT_FOUND', `Plate "${plateId}" not found.`)
    const galley = opts.galley
    if (!galley) {
      throw new PlateCompileError('PLATES_PACKET_NOT_FOUND', 'Galley is not mounted.')
    }
    const packetId =
      opts.packetId ??
      (opts.sessionId ? galley.getSessionPacketId(this.cwd, opts.sessionId) : null)
    if (!packetId) {
      throw new PlateCompileError('PLATES_PACKET_NOT_FOUND', 'No target Galley packet.')
    }
    const svg = this.readSvg(plateId)
    if (!svg) throw new PlateCompileError('PLATES_NOT_FOUND', `SVG for "${plateId}" missing.`)
    const svgBytes = Buffer.from(svg, 'utf8')
    const staged = this.stageIntoPacket(
      galley,
      packetId,
      plateId,
      record,
      record.bytesSha256,
      svgBytes,
      record.mountedIn,
    )
    const now = new Date().toISOString()
    const without = record.mountedIn.filter((m) => m.packetId !== staged.packetId)
    const mountedIn: PlateMountLink[] = [
      ...without,
      {
        packetId: staged.packetId,
        assetId: staged.assetId,
        path: staged.path,
        mountedAt: now,
      },
    ]
    index.plates[plateId] = { ...record, mountedIn, updatedAt: now }
    this.writeIndex(index)
    return staged
  }

  async stageToGalley(
    plateId: string,
    opts: {
      packetId?: string
      sessionId?: string
      galley?: GalleyServiceLike
      actor?: 'agent' | 'human'
    },
  ): Promise<GalleyStagedMediaReceiptLike | null> {
    if (!PLATE_ID_RE.test(plateId)) return null
    const index = this.readIndex()
    const record = index.plates[plateId]
    if (!record) return null
    const galley = opts.galley
    if (!galley) return null
    const packetId =
      opts.packetId ??
      (opts.sessionId ? galley.getSessionPacketId(this.cwd, opts.sessionId) : null)
    if (!packetId) return null
    const svg = this.readSvg(plateId)
    if (!svg) return null
    const svgBytes = Buffer.from(svg, 'utf8')

    if (typeof galley.stageMedia === 'function') {
      const existingLink = record.mountedIn.find((m) => m.packetId === packetId)
      const caption =
        record.spec.caption && record.spec.caption.trim() ? record.spec.caption.trim() : record.title
      const mediaReceipt = await galley.stageMedia({
        cwd: this.cwd,
        sessionId: opts.sessionId,
        packetId,
        assetId: existingLink?.assetId,
        bytes: svgBytes,
        mimeType: 'image/svg+xml',
        title: record.title,
        caption,
        slotMode: record.size === 'side' ? 'media-right' : 'media-below',
        insertBlock: false,
        ...(opts.actor ? { actor: opts.actor } : {}),
      })
      const now = new Date().toISOString()
      const without = record.mountedIn.filter((m) => m.packetId !== mediaReceipt.packetId)
      const mountedIn: PlateMountLink[] = [
        ...without,
        {
          packetId: mediaReceipt.packetId,
          assetId: mediaReceipt.assetId,
          path: mediaReceipt.path,
          mountedAt: now,
        },
      ]
      index.plates[plateId] = { ...record, mountedIn, updatedAt: now }
      this.writeIndex(index)
      return mediaReceipt
    }

    const staged = this.stagePlate(plateId, opts)
    const slotMode = record.size === 'side' ? 'media-right' : 'media-below'
    const recommendedSlot = {
      mode: slotMode,
      asset: { id: staged.assetId, path: staged.path, alt: record.title },
    } as const
    return {
      ok: true,
      packetId: staged.packetId,
      assetId: staged.assetId,
      path: staged.path,
      mimeType: 'image/svg+xml',
      widthPx: record.widthPx,
      heightPx: record.heightPx,
      insertedBlockId: null,
      recommendedSlot,
      recommendedBlock: {
        type: 'prose',
        body: record.spec.caption?.trim() || record.title,
        slot: recommendedSlot,
      },
    }
  }

  async insertPlateIntoPacket(
    plateId: string,
    opts: {
      packetId?: string
      sessionId?: string
      galley?: GalleyServiceLike
      sheetId?: string
      actor?: 'agent' | 'human'
    },
  ): Promise<{ staged: PlateStagedReceipt; insertedBlockId: string | null }> {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError('PLATES_INVALID_ID', `Invalid plateId "${plateId}".`)
    }
    const index = this.readIndex()
    const record = index.plates[plateId]
    if (!record) throw new PlateCompileError('PLATES_NOT_FOUND', `Plate "${plateId}" not found.`)
    const galley = opts.galley
    if (!galley) {
      throw new PlateCompileError('PLATES_PACKET_NOT_FOUND', 'Galley is not mounted.')
    }
    const packetId =
      opts.packetId ??
      (opts.sessionId ? galley.getSessionPacketId(this.cwd, opts.sessionId) : null)
    if (!packetId) {
      throw new PlateCompileError('PLATES_PACKET_NOT_FOUND', 'No target Galley packet.')
    }
    const svg = this.readSvg(plateId)
    if (!svg) throw new PlateCompileError('PLATES_NOT_FOUND', `SVG for "${plateId}" missing.`)
    const svgBytes = Buffer.from(svg, 'utf8')

    if (typeof galley.stageMedia === 'function') {
      const existingLink = record.mountedIn.find((m) => m.packetId === packetId)
      const caption = record.spec.caption && record.spec.caption.trim() ? record.spec.caption.trim() : record.title
      const mediaReceipt = await galley.stageMedia({
        cwd: this.cwd,
        sessionId: opts.sessionId,
        packetId,
        assetId: existingLink?.assetId,
        bytes: svgBytes,
        mimeType: 'image/svg+xml',
        title: record.title,
        caption,
        slotMode: record.size === 'side' ? 'media-right' : 'media-below',
        insertBlock: true,
        sheetId: opts.sheetId,
        ...(opts.actor ? { actor: opts.actor } : {}),
      })
      const staged: PlateStagedReceipt = {
        packetId: mediaReceipt.packetId,
        assetId: mediaReceipt.assetId,
        path: mediaReceipt.path,
      }
      const now = new Date().toISOString()
      const without = record.mountedIn.filter((m) => m.packetId !== staged.packetId)
      const mountedIn: PlateMountLink[] = [
        ...without,
        {
          packetId: staged.packetId,
          assetId: staged.assetId,
          path: staged.path,
          mountedAt: now,
        },
      ]
      index.plates[plateId] = { ...record, mountedIn, updatedAt: now }
      this.writeIndex(index)
      return { staged, insertedBlockId: mediaReceipt.insertedBlockId ?? null }
    }

    // Fallback when peer Galley lacks `stageMedia` (standalone tests)
    const staged = this.stagePlate(plateId, opts)
    return { staged, insertedBlockId: null }
  }

  insertPlateIntoGalley(
    plateId: string,
    opts: {
      packetId?: string
      sessionId?: string
      galley?: GalleyServiceLike
      sheetId?: string
      actor?: 'agent' | 'human'
    },
  ): Promise<{ staged: PlateStagedReceipt; insertedBlockId: string | null }> {
    return this.insertPlateIntoPacket(plateId, opts)
  }

  exportPlate(
    plateId: string,
    filename?: string,
    opts?: { exportSubdir?: string },
  ): ExportResult {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError('PLATES_INVALID_ID', `Invalid plateId "${plateId}".`)
    }
    const record = this.get(plateId)
    if (!record) throw new PlateCompileError('PLATES_NOT_FOUND', `Plate "${plateId}" not found.`)
    const svg = this.readSvg(plateId)
    if (!svg) throw new PlateCompileError('PLATES_NOT_FOUND', `SVG for "${plateId}" missing.`)

    const rawSubdir = typeof opts?.exportSubdir === 'string' ? opts.exportSubdir.trim() : ''
    if (
      rawSubdir &&
      (!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(rawSubdir) || rawSubdir.includes('..'))
    ) {
      throw new PlateCompileError('PLATES_EXPORT_PATH', `Invalid exportSubdir "${rawSubdir}".`)
    }
    const baseExportDir = path.resolve(this.cwd, 'plates-exports')
    const exportDir = rawSubdir ? path.join(baseExportDir, rawSubdir) : baseExportDir
    fs.mkdirSync(exportDir, { recursive: true })
    const slug =
      filename?.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') ||
      `${record.title.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 48) || plateId}.svg`
    const safeName = slug.endsWith('.svg') ? slug : `${slug}.svg`
    const exportPath = path.resolve(exportDir, safeName)
    if (!exportPath.startsWith(baseExportDir + path.sep) && exportPath !== baseExportDir) {
      throw new PlateCompileError('PLATES_EXPORT_PATH', 'Export path escapes plates-exports/.')
    }
    atomicWriteFileSync(exportPath, svg)
    return {
      ok: true,
      plateId,
      exportPath,
      relativePath: path.relative(this.cwd, exportPath).replace(/\\/g, '/'),
      bytesSha256: record.bytesSha256,
    }
  }

  deletePlate(
    plateId: string,
    opts?: { galley?: GalleyServiceLike },
  ): DeleteResult {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError('PLATES_INVALID_ID', `Invalid plateId "${plateId}".`)
    }
    const index = this.readIndex()
    const record = index.plates[plateId]
    if (!record) throw new PlateCompileError('PLATES_NOT_FOUND', `Plate "${plateId}" not found.`)

    let keptReferencedAssets = 0
    const galley = opts?.galley
    if (galley) {
      const store = galley.getStore(this.cwd)
      for (const link of record.mountedIn) {
        const pkt = store.load(link.packetId)
        if (!pkt) continue
        let referenced = false
        for (const sheetId of pkt.sheetOrder) {
          const sheet = pkt.sheets[sheetId]
          if (!sheet) continue
          for (const block of sheet.blocks) {
            if (block.slot?.asset?.id === link.assetId) {
              referenced = true
              break
            }
          }
          if (referenced) break
        }
        if (referenced) {
          keptReferencedAssets++
        } else {
          store.removeAsset?.(link.packetId, link.assetId)
        }
      }
    }

    delete index.plates[plateId]
    this.writeIndex(index)
    const svgP = this.svgPath(plateId)
    if (fs.existsSync(svgP)) fs.unlinkSync(svgP)

    return { ok: true, plateId, keptReferencedAssets }
  }

  runHousekeeping(opts?: {
    nowMs?: number
    galley?: GalleyServiceLike
    protectId?: string
    dryRun?: boolean
  }): HousekeepingResult {
    const dryRun = opts?.dryRun === true
    if (dryRun && !fs.existsSync(this.indexPath) && !fs.existsSync(this.svgDir)) {
      return { removedPlates: [], removedOrphanFiles: 0, prunedMountLinks: 0, dryRun: true }
    }

    const nowMs = opts?.nowMs ?? Date.now()
    const index = this.readIndex()
    const removedPlates: string[] = []
    let prunedMountLinks = 0

    // 1. Dangling mount reconciliation
    if (opts?.galley) {
      const store = opts.galley.getStore(this.cwd)
      for (const id of Object.keys(index.plates)) {
        const rec = index.plates[id]!
        const kept = rec.mountedIn.filter((link) => {
          const pkt = store.load(link.packetId)
          const ok = Boolean(pkt?.assets?.[link.assetId])
          if (!ok) prunedMountLinks++
          return ok
        })
        if (kept.length !== rec.mountedIn.length) {
          index.plates[id] = { ...rec, mountedIn: kept }
        }
      }
    }

    // 2. TTL sweep
    const ttlMs = this.config.unmountedTtlHours * 3_600_000
    for (const id of Object.keys(index.plates)) {
      if (id === opts?.protectId) continue
      const rec = index.plates[id]!
      if (rec.mountedIn.length > 0) continue
      const updated = Date.parse(rec.updatedAt)
      if (Number.isFinite(updated) && nowMs - updated > ttlMs) {
        removedPlates.push(id)
        delete index.plates[id]
        if (!dryRun) {
          const p = this.svgPath(id)
          if (fs.existsSync(p)) fs.unlinkSync(p)
        }
      }
    }

    // 3. Cap eviction (LRU by updatedAt ascending among unmounted; never evict protectId)
    const unmounted = Object.values(index.plates)
      .filter((r) => r.mountedIn.length === 0)
      .sort((a, b) => (a.updatedAt < b.updatedAt ? -1 : a.updatedAt > b.updatedAt ? 1 : 0))
    while (unmounted.length > this.config.maxUnmountedDrafts) {
      const victimIdx = unmounted.findIndex((r) => r.id !== opts?.protectId)
      if (victimIdx < 0) break
      const victim = unmounted.splice(victimIdx, 1)[0]!
      removedPlates.push(victim.id)
      delete index.plates[victim.id]
      if (!dryRun) {
        const p = this.svgPath(victim.id)
        if (fs.existsSync(p)) fs.unlinkSync(p)
      }
    }

    if (!dryRun) this.writeIndex(index)

    // 4. Orphan file sweep
    let removedOrphanFiles = 0
    if (!dryRun) this.ensureDirs()
    if (fs.existsSync(this.svgDir)) {
      const removedSet = dryRun ? new Set(removedPlates) : null
      for (const name of fs.readdirSync(this.svgDir)) {
        if (!name.endsWith('.svg')) continue
        const id = name.replace(/\.svg$/, '')
        if (removedSet?.has(id)) continue
        if (!index.plates[id]) {
          if (!dryRun) fs.unlinkSync(path.join(this.svgDir, name))
          removedOrphanFiles++
        }
      }
    }

    return {
      removedPlates,
      removedOrphanFiles,
      prunedMountLinks,
      ...(opts?.dryRun !== undefined ? { dryRun } : {}),
    }
  }
}

export function createPlateStore(cwd: string, rawConfig?: unknown): PlateStore {
  return new PlateStore(cwd, rawConfig)
}
