/**
 * Default SSRF guard: block loopback / link-local / RFC1918 / ULA targets when
 * the egress allowlist is off (unless `allowPrivateHosts: true`).
 */
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { StoreError } from './store.ts'

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  let n = 0
  for (const p of parts) {
    const o = Number(p)
    if (!Number.isInteger(o) || o < 0 || o > 255) return null
    n = (n << 8) + o
  }
  return n >>> 0
}

function inCidrV4(ip: string, base: string, prefix: number): boolean {
  const a = ipv4ToInt(ip)
  const b = ipv4ToInt(base)
  if (a === null || b === null) return false
  if (prefix <= 0) return true
  if (prefix >= 32) return a === b
  const mask = (0xffffffff << (32 - prefix)) >>> 0
  return (a & mask) === (b & mask)
}

/** Expand a compressed IPv6 address into 8 hextets. */
function expandIpv6(ip: string): number[] | null {
  const lower = ip.toLowerCase().split('%')[0]!
  if (lower.includes('.')) {
    // IPv4-mapped — handle via isIP / mapped form below
    const mapped = lower.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/)
    if (mapped) {
      const v4 = ipv4ToInt(mapped[1]!)
      if (v4 === null) return null
      return [0, 0, 0, 0, 0, 0xffff, (v4 >>> 16) & 0xffff, v4 & 0xffff]
    }
    return null
  }
  const [head, tail] = lower.split('::')
  const headParts = head && head.length ? head.split(':') : []
  const tailParts = tail !== undefined ? (tail.length ? tail.split(':') : []) : []
  if (tail === undefined) {
    if (headParts.length !== 8) return null
    const out: number[] = []
    for (const h of headParts) {
      const n = Number.parseInt(h || '0', 16)
      if (!Number.isFinite(n) || n < 0 || n > 0xffff) return null
      out.push(n)
    }
    return out
  }
  const missing = 8 - headParts.length - tailParts.length
  if (missing < 0) return null
  const out: number[] = []
  for (const h of headParts) {
    const n = Number.parseInt(h || '0', 16)
    if (!Number.isFinite(n) || n < 0 || n > 0xffff) return null
    out.push(n)
  }
  for (let i = 0; i < missing; i += 1) out.push(0)
  for (const h of tailParts) {
    const n = Number.parseInt(h || '0', 16)
    if (!Number.isFinite(n) || n < 0 || n > 0xffff) return null
    out.push(n)
  }
  return out.length === 8 ? out : null
}

export function isPrivateOrLoopbackIp(ip: string): boolean {
  const ver = isIP(ip)
  if (ver === 4) {
    return (
      inCidrV4(ip, '127.0.0.0', 8) ||
      inCidrV4(ip, '10.0.0.0', 8) ||
      inCidrV4(ip, '172.16.0.0', 12) ||
      inCidrV4(ip, '192.168.0.0', 16) ||
      inCidrV4(ip, '169.254.0.0', 16) ||
      inCidrV4(ip, '0.0.0.0', 8)
    )
  }
  if (ver === 6) {
    const parts = expandIpv6(ip)
    if (!parts) return true
    // ::1
    if (
      parts[0] === 0 &&
      parts[1] === 0 &&
      parts[2] === 0 &&
      parts[3] === 0 &&
      parts[4] === 0 &&
      parts[5] === 0 &&
      parts[6] === 0 &&
      parts[7] === 1
    ) {
      return true
    }
    // fe80::/10 link-local
    if ((parts[0]! & 0xffc0) === 0xfe80) return true
    // fc00::/7 ULA
    if ((parts[0]! & 0xfe00) === 0xfc00) return true
    // IPv4-mapped
    if (
      parts[0] === 0 &&
      parts[1] === 0 &&
      parts[2] === 0 &&
      parts[3] === 0 &&
      parts[4] === 0 &&
      parts[5] === 0xffff
    ) {
      const v4 = `${(parts[6]! >> 8) & 0xff}.${parts[6]! & 0xff}.${(parts[7]! >> 8) & 0xff}.${parts[7]! & 0xff}`
      return isPrivateOrLoopbackIp(v4)
    }
    return false
  }
  return false
}

export function isPrivateOrLoopbackHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '')
  if (!host) return true
  if (host === 'localhost' || host.endsWith('.localhost')) return true
  if (isIP(host)) return isPrivateOrLoopbackIp(host)
  return false
}

/**
 * Refuse private/loopback targets before spawning browser39.
 * Throws StoreError `private_host_denied`.
 */
export async function assertPublicFetchHost(url: string): Promise<void> {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new StoreError('private_host_denied', `unparsable URL blocked: ${url}`)
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, '')
  if (isPrivateOrLoopbackHostname(host)) {
    throw new StoreError(
      'private_host_denied',
      `${host} is a private/loopback host — set allowlist:"on" with an explicit rule, or allowPrivateHosts:true`,
    )
  }
  if (isIP(host)) return
  // DNS rebinding / SSRF: resolve and reject private answers.
  try {
    const results = await lookup(host, { all: true, verbatim: true })
    for (const r of results) {
      if (isPrivateOrLoopbackIp(r.address)) {
        throw new StoreError(
          'private_host_denied',
          `${host} resolves to private address ${r.address} — set allowlist:"on" with an explicit rule, or allowPrivateHosts:true`,
        )
      }
    }
  } catch (err) {
    if (err instanceof StoreError) throw err
    // DNS failure is not a private-host denial; let the fetcher surface it.
  }
}
