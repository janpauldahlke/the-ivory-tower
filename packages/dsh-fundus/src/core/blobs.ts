import { createHash, randomBytes } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve, sep } from 'node:path'

export interface BlobPutResult {
  readonly sha256: string
  readonly relPath: string
  readonly sizeBytes: number
  readonly deduplicated: boolean
}

export function sha256Hex(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex')
}

function normalizeExt(extHint?: string): string {
  const raw = (extHint ?? 'bin').replace(/^\./, '').toLowerCase()
  if (/^[a-z0-9]{1,8}$/.test(raw)) return raw
  return 'bin'
}

export class BlobStore {
  readonly blobsRoot: string

  constructor(readonly vaultDir: string) {
    this.blobsRoot = join(vaultDir, 'blobs')
    mkdirSync(join(this.blobsRoot, 'sha256'), { recursive: true })
  }

  putBlob(bytes: Buffer, extHint?: string): BlobPutResult {
    const sha256 = sha256Hex(bytes)
    const ext = normalizeExt(extHint)
    const prefix = sha256.slice(0, 2)
    const dir = join(this.blobsRoot, 'sha256', prefix)
    mkdirSync(dir, { recursive: true })

    const existing = this.findExisting(dir, sha256)
    if (existing) {
      return {
        sha256,
        relPath: existing,
        sizeBytes: bytes.length,
        deduplicated: true,
      }
    }

    const fileName = `${sha256}.${ext}`
    const abs = join(dir, fileName)
    const tmp = `${abs}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`
    writeFileSync(tmp, bytes)
    renameSync(tmp, abs)
    const relPath = join('blobs', 'sha256', prefix, fileName).split(sep).join('/')
    return { sha256, relPath, sizeBytes: bytes.length, deduplicated: false }
  }

  readBlob(relPath: string): Buffer | null {
    const abs = this.resolveSafe(relPath)
    if (!abs || !existsSync(abs)) return null
    return readFileSync(abs)
  }

  absolutePath(relPath: string): string | null {
    return this.resolveSafe(relPath)
  }

  deleteBlob(relPath: string): void {
    const abs = this.resolveSafe(relPath)
    if (!abs || !existsSync(abs)) return
    try {
      unlinkSync(abs)
    } catch {
      /* ignore */
    }
  }

  private findExisting(dir: string, sha256: string): string | null {
    if (!existsSync(dir)) return null
    for (const name of readdirSync(dir)) {
      if (name.startsWith(`${sha256}.`) && !name.includes('.tmp-')) {
        const prefix = sha256.slice(0, 2)
        return join('blobs', 'sha256', prefix, name).split(sep).join('/')
      }
    }
    return null
  }

  private resolveSafe(relPath: string): string | null {
    const normalized = relPath.replace(/\\/g, '/')
    if (normalized.includes('..') || normalized.startsWith('/')) return null
    const abs = resolve(this.vaultDir, normalized)
    const root = resolve(this.blobsRoot)
    if (abs !== root && !abs.startsWith(root + sep)) return null
    return abs
  }
}
