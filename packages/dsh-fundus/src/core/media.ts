export interface MediaSniffOk {
  readonly ok: true
  readonly mimeType: string
  readonly widthPx: number | null
  readonly heightPx: number | null
  readonly ext: string
}

export interface MediaSniffErr {
  readonly ok: false
  readonly code: 'UNSUPPORTED_MEDIA_TYPE'
  readonly message: string
}

export type MediaSniffResult = MediaSniffOk | MediaSniffErr

function sniffPng(buf: Buffer): MediaSniffResult | null {
  if (buf.length < 24) return null
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return null
  if (buf[4] !== 0x0d || buf[5] !== 0x0a || buf[6] !== 0x1a || buf[7] !== 0x0a) return null
  return {
    ok: true,
    mimeType: 'image/png',
    widthPx: buf.readUInt32BE(16),
    heightPx: buf.readUInt32BE(20),
    ext: 'png',
  }
}

function sniffGif(buf: Buffer): MediaSniffResult | null {
  if (buf.length < 10) return null
  const sig = buf.subarray(0, 6).toString('ascii')
  if (sig !== 'GIF87a' && sig !== 'GIF89a') return null
  return {
    ok: true,
    mimeType: 'image/gif',
    widthPx: buf.readUInt16LE(6),
    heightPx: buf.readUInt16LE(8),
    ext: 'gif',
  }
}

function sniffJpeg(buf: Buffer): MediaSniffResult | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null
  let off = 2
  while (off + 9 < buf.length) {
    if (buf[off] !== 0xff) {
      off += 1
      continue
    }
    const marker = buf[off + 1]!
    if (marker === 0xd9 || marker === 0xda) break
    const len = buf.readUInt16BE(off + 2)
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    if (isSof && off + 9 < buf.length) {
      return {
        ok: true,
        mimeType: 'image/jpeg',
        heightPx: buf.readUInt16BE(off + 5),
        widthPx: buf.readUInt16BE(off + 7),
        ext: 'jpg',
      }
    }
    off += 2 + len
  }
  return { ok: true, mimeType: 'image/jpeg', widthPx: null, heightPx: null, ext: 'jpg' }
}

function sniffWebp(buf: Buffer): MediaSniffResult | null {
  if (buf.length < 16) return null
  if (buf.toString('ascii', 0, 4) !== 'RIFF') return null
  if (buf.toString('ascii', 8, 12) !== 'WEBP') return null
  const chunk = buf.toString('ascii', 12, 16)
  let widthPx: number | null = null
  let heightPx: number | null = null
  if (chunk === 'VP8X' && buf.length >= 30) {
    widthPx = 1 + (buf[24]! | (buf[25]! << 8) | (buf[26]! << 16))
    heightPx = 1 + (buf[27]! | (buf[28]! << 8) | (buf[29]! << 16))
  } else if (chunk === 'VP8L' && buf.length >= 25 && buf[20] === 0x2f) {
    const bits = buf.readUInt32LE(21)
    widthPx = (bits & 0x3fff) + 1
    heightPx = ((bits >> 14) & 0x3fff) + 1
  } else if (chunk === 'VP8 ' && buf.length >= 30) {
    if (buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
      widthPx = buf.readUInt16LE(26) & 0x3fff
      heightPx = buf.readUInt16LE(28) & 0x3fff
    }
  }
  return { ok: true, mimeType: 'image/webp', widthPx, heightPx, ext: 'webp' }
}

function sniffSvg(buf: Buffer): MediaSniffResult | null {
  const head = buf.subarray(0, Math.min(buf.length, 4096)).toString('utf8')
  const trimmed = head.trimStart()
  if (!trimmed.startsWith('<svg') && !(trimmed.startsWith('<?xml') && /<svg[\s>]/i.test(head))) {
    return null
  }
  let widthPx: number | null = null
  let heightPx: number | null = null
  const wAttr = /\bwidth\s*=\s*["']?\s*([0-9.]+)/i.exec(head)
  const hAttr = /\bheight\s*=\s*["']?\s*([0-9.]+)/i.exec(head)
  if (wAttr) widthPx = Math.round(Number(wAttr[1]))
  if (hAttr) heightPx = Math.round(Number(hAttr[1]))
  if (widthPx === null || heightPx === null) {
    const vb = /viewBox\s*=\s*["']\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)/i.exec(head)
    if (vb) {
      if (widthPx === null) widthPx = Math.round(Number(vb[3]))
      if (heightPx === null) heightPx = Math.round(Number(vb[4]))
    }
  }
  return { ok: true, mimeType: 'image/svg+xml', widthPx, heightPx, ext: 'svg' }
}

export function sniffMedia(buf: Buffer): MediaSniffResult {
  return (
    sniffPng(buf) ??
    sniffGif(buf) ??
    sniffJpeg(buf) ??
    sniffWebp(buf) ??
    sniffSvg(buf) ?? {
      ok: false,
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Unsupported media type; expected PNG, JPEG, GIF, WebP, or SVG',
    }
  )
}
