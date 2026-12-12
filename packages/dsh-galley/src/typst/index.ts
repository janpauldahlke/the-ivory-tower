/**
 * dsh-galley — typst module (HERMETIC core).
 *
 * Pure block-model → deterministic `.typ` source + receipt derivation. Zero
 * dsh-harness (provider) imports and zero native imports, so it bundles
 * standalone (`lib/typst-render.mjs`) and `node --test` runs without booting dsh
 * (guardrail 6). The render ARMS (native/WASM/CLI) live in the host face and
 * consume the `.typ` string this module produces + the SVG it returns.
 *
 * ── Escaping (why user text can NEVER break Typst) ────────────────────────
 * Arbitrary text is emitted as a CODE-MODE string literal passed to `text(…)`,
 * e.g. `#text("…")`. A string literal terminates at the first unescaped `"`
 * and treats `\` as an escape introducer, so escaping `\` and `"` is total.
 * A markup-mode `"…"` (no `#`) is NOT inert to `#`/`$`/`_` — only a code-mode
 * literal is (verified in M0). `#text(…)` is that literal, rendered as the
 * surrounding paragraph's text.
 *
 * ── Block attribution (M1 correction to spec 03 §4.2) ─────────────────────
 * 0.14.2 has NO user-definable introspectable element (`element(…)` is not a
 * public function; `query(heading, offset)` returns 0 for every element and
 * there is no `page` field). So block→page cannot come from `query`. Instead:
 *   • LEXICAL: every block is preceded by a `// @@g <id>@@` marker. Compile
 *     errors carry `file:line:col` (CLI arm) or a source span (native), which
 *     map to the nearest preceding marker → `blockId`.
 *   • GEOMETRIC: every block emits a tiny `rect` with a unique fill
 *     `rgb(i+1, 0, 0)` (→ SVG `<path fill="#0(i)0000">`). The stacked SVG is
 *     segmented by `<g class="typst-page">` byte offsets (`parseSvgPages`); an
 *     anchor's page is the page segment whose byte range contains it — no
 *     transform math (more robust on multi-page output than a y-walk).
 */

import type {
  Block,
  GalleyLocale,
  GalleySheet,
  Inline,
  BlockId,
  SheetId,
  LayoutSlot,
  ProofHitBand,
  RenderDiagnostic,
} from '../shared/types.ts'
import { formatProvenanceCitation, getGalleyStrings, resolveColophonText } from '../shared/i18n.ts'
import { serializeInlines } from '../shared/inlineMarkup.ts'

// ── M0 legacy API (kept so the 11-test baseline + health probe stay green) ──

export type GalleyBlockKind =
  | 'header'
  | 'heading'
  | 'prose'
  | 'task'
  | 'answer'
  | 'callout'
  | 'source_text'
  | 'table'

/** One block in a sheet (M0 simple model). `id` is a stable short id (b1, …). */
export interface GalleyBlock {
  id: string
  kind: GalleyBlockKind
  text: string
  /** heading level (1–6); only meaningful for kind: 'heading'. */
  level?: number
}

/** Escape arbitrary text into a Typst double-quoted string literal (M0). */
export function typstStringLiteral(raw: string): string {
  const escaped = raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return '"' + escaped + '"'
}

/** One M0 block → deterministic `.typ` line(s). */
export function blockToTypst(b: GalleyBlock): string {
  const lit = typstStringLiteral(b.text)
  const label = `#label(${typstStringLiteral(b.id)})`
  const content = `#text(${lit})`
  switch (b.kind) {
    case 'heading': {
      const level = Math.max(1, Math.min(6, b.level ?? 1))
      return `${'='.repeat(level)} ${label} ${content}`
    }
    case 'header':
      return `${label} ${content}`
    case 'task':
    case 'answer':
      return `${label}   ${content}`
    default:
      return `${label} ${content}`
  }
}

export interface RenderOptions {
  paper?: string
  sizePt?: number
}

/** M0: block list → a complete, self-contained `.typ` document (A4 default). */
export function renderTypstSource(blocks: GalleyBlock[], opts: RenderOptions = {}): string {
  const lines: string[] = []
  lines.push(`#set page(paper: ${typstStringLiteral(opts.paper ?? 'a4')}, margin: (top: 2cm, bottom: 2cm, left: 2.5cm, right: 2.5cm))`)
  lines.push(`#set text(size: ${opts.sizePt ?? 11}pt, font: ("Liberation Sans", "Liberation Serif", "Libertinus Serif"), lang: "en")`)
  lines.push(`#show raw: set text(font: ("Liberation Mono", "DejaVu Sans Mono"))`)
  lines.push(`#show math.equation: set text(font: ("New Computer Modern Math", "Noto Sans Math"))`)
  lines.push('')
  for (const b of blocks) {
    lines.push(blockToTypst(b))
    lines.push('')
  }
  return lines.join('\n')
}

// ───────────────────────────────────────────────────────────────────────────
// M1 core — spec 01 types, spec 03 §4–§5
// ───────────────────────────────────────────────────────────────────────────

/** Paper dimensions in pt (spec 01 geometry; used for receipt page math). */
export const PAPER_PT: Record<'a4' | 'letter', { w: number; h: number }> = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
}
export const PT_PER_CM = 72 / 2.54 // 28.3464566929

/**
 * Exhaustive value → Typst literal (spec 03 §5). Strings go through the
 * total `\`/`"` escape; every other kind is representable as a literal, so a
 * user value can never inject code.
 */
export function typString(v: unknown): string {
  if (v === null) return 'none'
  switch (typeof v) {
    case 'string': {
      // JS string escaping == Typst string-literal escaping for the chars that
      // break a parse; JSON.stringify handles `\`, `"`, and control chars.
      return JSON.stringify(v)
    }
    case 'number':
      return Number.isFinite(v) ? String(v) : '0'
    case 'boolean':
      return v ? 'true' : 'false'
    default:
      return JSON.stringify(String(v))
  }
}

function extractBalancedBraces(src: string, openIdx: number): { content: string; endIdx: number } | null {
  if (src[openIdx] !== '{') return null
  let depth = 0
  for (let i = openIdx; i < src.length; i++) {
    if (src[i] === '\\' && i + 1 < src.length) {
      i += 1
      continue
    }
    if (src[i] === '{') depth += 1
    else if (src[i] === '}') {
      depth -= 1
      if (depth === 0) {
        return { content: src.slice(openIdx + 1, i), endIdx: i + 1 }
      }
    }
  }
  return null
}

const LATEX_MATH_MACROS: Readonly<Record<string, string>> = {
  cdot: 'dot',
  times: 'times',
  div: 'div',
  pm: 'plus.minus',
  mp: 'minus.plus',
  leq: '<=',
  le: '<=',
  geq: '>=',
  ge: '>=',
  neq: '!=',
  ne: '!=',
  approx: 'approx',
  equiv: 'equiv',
  sim: 'tilde.op',
  propto: 'prop',
  infty: 'infinity',
  partial: 'diff',
  nabla: 'nabla',
  forall: 'forall',
  exists: 'exists',
  in: 'in',
  notin: 'in.not',
  subset: 'subset',
  subseteq: 'subset.eq',
  supset: 'supset',
  supseteq: 'supset.eq',
  cup: 'union',
  cap: 'sect',
  emptyset: 'emptyset',
  varnothing: 'emptyset',
  sum: 'sum',
  prod: 'product',
  int: 'integral',
  leftrightarrow: '<->',
  Leftrightarrow: '<==>',
  longleftrightarrow: 'arrow.l.r.long',
  longrightarrow: 'arrow.r.long',
  longleftarrow: 'arrow.l.long',
  Longrightarrow: 'arrow.r.double.long',
  Longleftarrow: 'arrow.l.double.long',
  rightleftharpoons: 'harpoons.rtlb',
  leftrightharpoons: 'harpoons.ltrb',
  Rightarrow: '=>',
  Leftarrow: 'arrow.l.double',
  rightarrow: '->',
  to: '->',
  leftarrow: '<-',
  mapsto: '|->',
  dots: '...',
  ldots: '...',
  cdots: '...',
  quad: 'quad',
  qquad: 'wide',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  cot: 'cot',
  sec: 'sec',
  csc: 'csc',
  arcsin: 'arcsin',
  arccos: 'arccos',
  arctan: 'arctan',
  sinh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  log: 'log',
  ln: 'ln',
  exp: 'exp',
  min: 'min',
  max: 'max',
  lim: 'lim',
  det: 'det',
  deg: 'deg',
  alpha: 'alpha',
  beta: 'beta',
  gamma: 'gamma',
  delta: 'delta',
  epsilon: 'epsilon',
  varepsilon: 'epsilon.alt',
  zeta: 'zeta',
  eta: 'eta',
  theta: 'theta',
  vartheta: 'theta.alt',
  iota: 'iota',
  kappa: 'kappa',
  lambda: 'lambda',
  mu: 'mu',
  nu: 'nu',
  xi: 'xi',
  pi: 'pi',
  varpi: 'pi.alt',
  rho: 'rho',
  varrho: 'rho.alt',
  sigma: 'sigma',
  varsigma: 'sigma.alt',
  tau: 'tau',
  upsilon: 'upsilon',
  phi: 'phi',
  varphi: 'phi.alt',
  chi: 'chi',
  psi: 'psi',
  omega: 'omega',
  Gamma: 'Gamma',
  Delta: 'Delta',
  Theta: 'Theta',
  Lambda: 'Lambda',
  Xi: 'Xi',
  Pi: 'Pi',
  Sigma: 'Sigma',
  Upsilon: 'Upsilon',
  Phi: 'Phi',
  Psi: 'Psi',
  Omega: 'Omega',
}

function replaceLatexMacrosOutsideQuotes(src: string): string {
  // Split into Typst string literals `"..."` vs unquoted math source so `"..."` stays untouched.
  const segments: { quoted: boolean; text: string }[] = []
  let i = 0
  let start = 0
  while (i < src.length) {
    if (src[i] === '"') {
      if (i > start) segments.push({ quoted: false, text: src.slice(start, i) })
      let j = i + 1
      while (j < src.length) {
        if (src[j] === '\\' && j + 1 < src.length) {
          j += 2
          continue
        }
        if (src[j] === '"') {
          j += 1
          break
        }
        j += 1
      }
      segments.push({ quoted: true, text: src.slice(i, j) })
      i = j
      start = j
    } else {
      i += 1
    }
  }
  if (start < src.length) segments.push({ quoted: false, text: src.slice(start) })

  return segments
    .map((seg) => {
      if (seg.quoted) return seg.text
      const withSpacing = seg.text.replace(/\\([,;:])/g, ' ')
      return withSpacing.replace(/\\([A-Za-z]+)(?![A-Za-z])/g, (full, cmd: string, offset: number, whole: string) => {
        const mapped = LATEX_MATH_MACROS[cmd]
        if (!mapped) return full
        const prev = offset > 0 ? whole[offset - 1] : ''
        const next = whole[offset + full.length] ?? ''
        const leadSpace = /^[A-Za-z]/.test(mapped) && /[A-Za-z0-9)]/.test(prev) ? ' ' : ''
        const trailSpace = /[A-Za-z]$/.test(mapped) && /[A-Za-z0-9]/.test(next) ? ' ' : ''
        return `${leadSpace}${mapped}${trailSpace}`
      })
    })
    .join('')
}

/**
 * Normalize common LaTeX math idioms inside `$...$` into valid Typst 0.14 math
 * while leaving native Typst math expressions untouched (CR-003 §2.3).
 */
export function normalizeMathForTypst(raw: string): string {
  let s = raw.trim()
  if (!s) return ''

  // 1. Strip LaTeX \left / \right delimiter sizing modifiers
  s = s
    .replace(/\\left\s*(\(|\[|\\\{|\||\.|<|>)/g, (_m, d: string) => (d === '.' ? '' : d))
    .replace(/\\right\s*(\)|\]|\\\}|\||\.|<|>)/g, (_m, d: string) => (d === '.' ? '' : d))

  // 2. \xrightarrow{\text{A}} / \xrightarrow{A} -> arrow.r^(#text("A"))
  for (let guard = 0; guard < 16; guard++) {
    const m = /\\xrightarrow\s*(?:\[[^\]]*\])?\s*\{/.exec(s)
    if (!m) break
    const openIdx = m.index + m[0].length - 1
    const arg = extractBalancedBraces(s, openIdx)
    if (!arg) break
    const unwrapped = arg.content.replace(/^\s*\\(?:text|mathrm|textrm)\s*\{([\s\S]*)\}\s*$/, '$1').trim()
    const prev = m.index > 0 ? s[m.index - 1] : ''
    const next = s[arg.endIdx] ?? ''
    const lead = prev && !/\s/.test(prev) ? ' ' : ''
    const trail = next && !/\s/.test(next) ? ' ' : ''
    s = `${s.slice(0, m.index)}${lead}arrow.r^(#text(${typString(unwrapped)}))${trail}${s.slice(arg.endIdx)}`
  }

  // 3. \text{A} / \mathrm{A} / \textrm{A} -> "A", \mathbf{A} / \textbf{A} -> bold(A)
  for (let guard = 0; guard < 24; guard++) {
    const m = /\\(text|mathrm|textrm|mathbf|textbf)\s*\{/.exec(s)
    if (!m) break
    const cmd = m[1]
    const openIdx = m.index + m[0].length - 1
    const arg = extractBalancedBraces(s, openIdx)
    if (!arg) break
    const prev = m.index > 0 ? s[m.index - 1] : ''
    const lead = prev && /[A-Za-z0-9)]/.test(prev) ? ' ' : ''
    const rep =
      cmd === 'mathbf' || cmd === 'textbf'
        ? `${lead}bold(${normalizeMathForTypst(arg.content)})`
        : `${lead}${typString(arg.content)}`
    s = `${s.slice(0, m.index)}${rep}${s.slice(arg.endIdx)}`
  }

  // 4. \frac{A}{B} -> frac(A, B) and \sqrt[N]{A} / \sqrt{A} -> root(N, A) / sqrt(A)
  for (let guard = 0; guard < 32; guard++) {
    const fm = /\\(?:d|t)?frac\s*\{/.exec(s)
    if (fm) {
      const openA = fm.index + fm[0].length - 1
      const argA = extractBalancedBraces(s, openA)
      if (argA) {
        let posB = argA.endIdx
        while (posB < s.length && /\s/.test(s[posB])) posB++
        const argB = extractBalancedBraces(s, posB)
        if (argB) {
          const prev = fm.index > 0 ? s[fm.index - 1] : ''
          const lead = prev && /[A-Za-z0-9)]/.test(prev) ? ' ' : ''
          const normA = normalizeMathForTypst(argA.content)
          const normB = normalizeMathForTypst(argB.content)
          s = `${s.slice(0, fm.index)}${lead}frac(${normA}, ${normB})${s.slice(argB.endIdx)}`
          continue
        }
      }
    }
    const sm = /\\sqrt\s*(?:\[([^\]]+)\])?\s*\{/.exec(s)
    if (sm) {
      const openA = sm.index + sm[0].length - 1
      const argA = extractBalancedBraces(s, openA)
      if (argA) {
        const prev = sm.index > 0 ? s[sm.index - 1] : ''
        const lead = prev && /[A-Za-z0-9)]/.test(prev) ? ' ' : ''
        const normA = normalizeMathForTypst(argA.content)
        const rep = sm[1]
          ? `${lead}root(${normalizeMathForTypst(sm[1])}, ${normA})`
          : `${lead}sqrt(${normA})`
        s = `${s.slice(0, sm.index)}${rep}${s.slice(argA.endIdx)}`
        continue
      }
    }
    const om = /\\(stackrel|overset|underset)\s*\{/.exec(s)
    if (om) {
      const cmd = om[1]
      const openA = om.index + om[0].length - 1
      const argA = extractBalancedBraces(s, openA)
      if (argA) {
        let posB = argA.endIdx
        while (posB < s.length && /\s/.test(s[posB])) posB++
        const argB = extractBalancedBraces(s, posB)
        if (argB) {
          const prev = om.index > 0 ? s[om.index - 1] : ''
          const next = s[argB.endIdx] ?? ''
          const lead = prev && !/\s/.test(prev) ? ' ' : ''
          const trail = next && !/\s/.test(next) ? ' ' : ''
          const normA = normalizeMathForTypst(argA.content)
          const normB = normalizeMathForTypst(argB.content)
          const op = cmd === 'underset' ? '_' : '^'
          s = `${s.slice(0, om.index)}${lead}limits(${normB})${op}(${normA})${trail}${s.slice(argB.endIdx)}`
          continue
        }
      }
    }
    break
  }

  // 5. Braced subscripts `_{...}` and superscripts `^{...}` (outside quoted strings)
  for (let guard = 0; guard < 32; guard++) {
    let mutated = false
    let inQuote = false
    for (let idx = 0; idx < s.length; idx++) {
      if (s[idx] === '\\' && idx + 1 < s.length) {
        idx += 1
        continue
      }
      if (s[idx] === '"') {
        inQuote = !inQuote
        continue
      }
      if (inQuote) continue
      if (s[idx] === '_' || s[idx] === '^') {
        const op = s[idx]
        let braceIdx = idx + 1
        while (braceIdx < s.length && s[braceIdx] === ' ') braceIdx++
        if (s[braceIdx] === '{') {
          const br = extractBalancedBraces(s, braceIdx)
          if (br) {
            const trimmedInner = br.content.trim()
            const innerOut =
              op === '_' && /^[A-Za-zÄÖÜäöüß]{2,}$/.test(trimmedInner)
                ? typString(trimmedInner)
                : normalizeMathForTypst(br.content)
            s = `${s.slice(0, idx)}${op}(${innerOut})${s.slice(br.endIdx)}`
            mutated = true
            break
          }
        }
      }
    }
    if (!mutated) break
  }

  // 6. Greek letters, operators, and spacing macros (outside quoted strings)
  s = replaceLatexMacrosOutsideQuotes(s)
  return s.trim()
}

/**
 * Render a plain text run into Typst markup, replacing Unicode ballot-box
 * checkboxes (`☐`, `☑`, `☒`) with crisp self-contained inline Typst vector
 * boxes. None of the bundled Liberation/NotoMath fonts carry U+2610..U+2612,
 * which caused macOS system-font fallback (`Apple Symbols` / `Apple Color Emoji`)
 * and WASM builds to render distorted or tofu checkboxes on worksheets.
 */
function textRunToTypst(raw: string): string {
  if (!/[☐☑☒]/.test(raw)) {
    return `#text(${typString(raw)})`
  }
  const out: string[] = []
  let buf = ''
  const flush = () => {
    if (buf.length > 0) {
      out.push(`#text(${typString(buf)})`)
      buf = ''
    }
  }
  for (const ch of raw) {
    if (ch === '☐') {
      flush()
      out.push(`#box(width: 0.78em, height: 0.78em, baseline: 12%, stroke: 0.7pt + luma(40), radius: 1pt)`)
    } else if (ch === '☑') {
      flush()
      out.push(
        `#box(width: 0.78em, height: 0.78em, baseline: 12%, stroke: 0.7pt + luma(40), radius: 1pt)[#place(top + left, curve(stroke: (paint: luma(30), thickness: 0.85pt, cap: "round", join: "round"), curve.move((0.15em, 0.42em)), curve.line((0.34em, 0.62em)), curve.line((0.64em, 0.2em))))]`,
      )
    } else if (ch === '☒') {
      flush()
      out.push(
        `#box(width: 0.78em, height: 0.78em, baseline: 12%, stroke: 0.7pt + luma(40), radius: 1pt)[#place(top + left, line(start: (0.16em, 0.16em), end: (0.62em, 0.62em), stroke: 0.75pt + luma(30)))#place(top + left, line(start: (0.62em, 0.16em), end: (0.16em, 0.62em), stroke: 0.75pt + luma(30)))]`,
      )
    } else {
      buf += ch
    }
  }
  flush()
  return out.join('')
}

/** `#`-safe inline emitter: text → code-mode literal, markup → balanced. */
function inlineToContent(inlines: Inline[], depth = 0): string {
  const parts: string[] = []
  for (const it of inlines) {
    switch (it.t) {
      case 'text':
        parts.push(textRunToTypst(it.v))
        break
      case 'strong':
        parts.push(`#strong[${inlineToContent(it.c, depth + 1)}]`)
        break
      case 'emph':
        parts.push(`#emph[${inlineToContent(it.c, depth + 1)}]`)
        break
      case 'code':
        parts.push(`#${it.v === '' ? 'raw("")' : `raw(${JSON.stringify(it.v)})`}`)
        break
      case 'cloze': {
        const n = Math.max(1, (it.hint ?? '').length + 1)
        parts.push(`#underline(${typString(' '.repeat(n))})`)
        break
      }
      case 'math': {
        // math.v is normalized for common LaTeX idioms before wrapping in `$...$`.
        const normMath = normalizeMathForTypst(it.v)
        parts.push(normMath === '' ? '' : `$${normMath}$`)
        break
      }
      case 'newline':
        // Trailing space is mandatory in Typst markup mode so `\` + `#text(...)`
        // never forms `\#` (an escaped literal `#` character!).
        parts.push(' \\ ')
        break
      default:
        break
    }
  }
  return parts.join('')
}

/** Deterministic anchor color for block at 0-based index i (spec 03 §4.2). */
export function anchorHexFor(i: number): string {
  const v = (i + 1) & 0xff // 1..255; sheets never exceed 255 blocks
  return '#' + v.toString(16).padStart(2, '0') + '0000'
}

/** `// @@g <id>@@` lexical marker (spec 03 §4.2). */
export function markerComment(id: string): string {
  return `// @@g ${id}@@`
}

/**
 * The block's geometric anchor: a sub-point, OUT-OF-FLOW colored rect
 * (`#place`) so it contributes zero to document flow while still being
 * measurable in the SVG. `#place` defaults to the current (top-left) position,
 * so the anchor sits at the top of its block.
 */
function anchorRect(i: number): string {
  return `#place(rect(width: 0.001pt, height: 0.001pt, fill: rgb(${(i + 1) & 0xff}, 0, 0)))`
}

/** Callout tone → fill + left accent. 0.14.2 `rgb()` takes 0–255 ints (or %);
 *  0..1 floats and `#hex` literals are NOT valid in code mode. */
const CALLOUT_TONES: Record<'info' | 'hint' | 'warning', { fill: string; accent: string }> = {
  info: { fill: 'rgb(232, 240, 254)', accent: 'rgb(26, 115, 232)' },
  hint: { fill: 'rgb(230, 244, 234)', accent: 'rgb(24, 128, 56)' },
  warning: { fill: 'rgb(252, 232, 230)', accent: 'rgb(217, 48, 37)' },
}

/**
 * Resolve a media slot's asset to a `#image(…)` reference (M1.5 H2.2). The
 * `assets` map holds `AssetMeta` records (keyed by id); the reference is the
 * asset's packet-relative `path` (e.g. `assets/a1.png`), JSON-quoted so it is
 * inert to any metacharacters. The arms map that path to the asset bytes
 * (native `mapShadow`) so the image resolves offline.
 */
function mediaImage(
  assets: Record<string, unknown> | undefined,
  assetId: string,
  widthCm?: number,
): string {
  const meta = assets?.[assetId] as
    | { path?: string; mimeType?: string; widthPx?: number; heightPx?: number }
    | undefined
  if (!meta?.path) return ''
  const p = JSON.stringify(meta.path)
  if (widthCm !== undefined && Number.isFinite(widthCm) && widthCm > 0) {
    return `#image(${p}, width: ${widthCm}cm)`
  }
  // Safety height clamp for un-sized portrait / tall raster images in `media-below`
  // so dropping a tall photo never blows past an A4 page. Wide landscapes & SVGs stay 100%.
  const isSvg = meta.mimeType === 'image/svg+xml' || meta.path.toLowerCase().endsWith('.svg')
  const wPx = typeof meta.widthPx === 'number' ? meta.widthPx : 0
  const hPx = typeof meta.heightPx === 'number' ? meta.heightPx : 0
  if (!isSvg && wPx > 0 && hPx > 0 && hPx / wPx > 0.85) {
    return `#block(breakable: false)[#layout(sz => { let img = image(${p}, width: sz.width); if measure(img).height > 11cm { image(${p}, width: sz.width, height: 11cm, fit: "contain") } else { img } })]`
  }
  return `#image(${p}, width: 100%)`
}

/**
 * Side-slot (`media-right` / `media-left`) image emitter with vertical height clamp (`9.5cm`)
 * and `breakable: false` so tall/wide slot images never bleed past the bottom page margin (CR-004 §1.6.4).
 */
function sideSlotMediaImage(
  assets: Record<string, unknown> | undefined,
  assetId: string,
  widthCm?: number,
): string {
  const meta = assets?.[assetId] as { path?: string } | undefined
  if (!meta?.path) return ''
  const p = JSON.stringify(meta.path)
  const hasExplicitW = widthCm !== undefined && Number.isFinite(widthCm) && widthCm > 0
  const wExpr = hasExplicitW ? `calc.min(${widthCm}cm, sz.width)` : 'sz.width'
  return `#block(breakable: false)[#layout(sz => { let img = image(${p}, width: ${wExpr}); if measure(img).height > 9.5cm { image(${p}, width: ${wExpr}, height: 9.5cm, fit: "contain") } else { img } })]`
}

/** Split a block's inline body into discrete card cell contents for `card-grid` (spec 01 §3 / spec 03 §5.2). */
function cardCellsFromBlock(block: Block, renderedFallback: string): string[] {
  const body = (block as { body?: Inline[] }).body
  if (!body || body.length === 0) return [renderedFallback]
  // Split on explicit newline runs or `\n` inside text runs first.
  const hasLineBreaks = body.some((it) => it.t === 'newline' || (it.t === 'text' && it.v.includes('\n')))
  if (hasLineBreaks) {
    const groups: Inline[][] = []
    let cur: Inline[] = []
    for (const it of body) {
      if (it.t === 'newline') {
        groups.push(cur)
        cur = []
      } else if (it.t === 'text' && it.v.includes('\n')) {
        const parts = it.v.split('\n')
        parts.forEach((p, idx) => {
          if (idx > 0) {
            groups.push(cur)
            cur = []
          }
          if (p.length > 0) cur.push({ t: 'text', v: p })
        })
      } else {
        cur.push(it)
      }
    }
    groups.push(cur)
    const nonEmpty = groups.filter((g) => g.length > 0)
    if (nonEmpty.length > 0) return nonEmpty.map((g) => inlineToContent(g))
  }
  // Otherwise multiple top-level inline items each become one card cell (spec 01 §3).
  if (body.length > 1) return body.map((it) => inlineToContent([it]))
  return [renderedFallback]
}

/** Wrap a rendered block body in its layout slot (spec 03 §4.1, M1.6). */
function wrapSlot(block: Block, body: string, assets?: Record<string, unknown>): string {
  const slot = block.slot
  switch (slot?.mode) {
    case 'media-right': {
      const explicitW = slot.asset?.widthCm
      const img = slot.asset ? sideSlotMediaImage(assets, slot.asset.id, explicitW) : ''
      const cols = explicitW && Number.isFinite(explicitW) && explicitW > 0 ? `(1fr, ${explicitW}cm)` : `(65%, 35%)`
      return `#grid(columns: ${cols}, column-gutter: 12pt)[${body}][${img}]`
    }
    case 'media-left': {
      const explicitW = slot.asset?.widthCm
      const img = slot.asset ? sideSlotMediaImage(assets, slot.asset.id, explicitW) : ''
      const cols = explicitW && Number.isFinite(explicitW) && explicitW > 0 ? `(${explicitW}cm, 1fr)` : `(35%, 65%)`
      return `#grid(columns: ${cols}, column-gutter: 12pt)[${img}][${body}]`
    }
    case 'media-below': {
      const img = slot.asset ? mediaImage(assets, slot.asset.id, slot.asset.widthCm) : ''
      if (!img) return body
      if (!body.trim()) return `#align(center)[${img}]`
      return `#stack(dir: ttb, spacing: 8pt, [${body}], align(center)[${img}])`
    }
    case 'two-column':
      return `#columns(2, gutter: 12pt)[${body}]`
    case 'card-grid': {
      const cols = slot.columns ?? 3
      const h = ((slot.cardHeightCm ?? 6) * PT_PER_CM).toFixed(1)
      const colSpec = `(${Array.from({ length: cols }, () => '1fr').join(', ')})`
      const cards = cardCellsFromBlock(block, body).map(
        (c) =>
          `block(width: 100%, height: ${h}pt, inset: 8pt, fill: luma(251), stroke: (paint: luma(130), thickness: 0.6pt, dash: "dashed"))[${c}]`,
      )
      return `#grid(columns: ${colSpec}, column-gutter: 8pt, row-gutter: 8pt, ${cards.join(', ')})`
    }
    default:
      return body
  }
}

/**
 * One block → deterministic `.typ` (marker + zero-flow anchor + typed body,
 * wrapped in the block's layout slot). `index` is the block's 0-based POSITION
 * in the sheet (the anchor color tracks position so a re-render after reorder
 * stays consistent with the `anchors` array).
 */
export function blockTypst(
  block: Block,
  index: number,
  assets?: Record<string, unknown>,
  taskNum?: number,
  locale?: GalleyLocale,
): string {
  const pStr = getGalleyStrings(locale).print
  const prefixLines: string[] = [
    markerComment(block.id),
    ...(block.pageBreakBefore ? ['#pagebreak(weak: true)'] : []),
    anchorRect(index),
  ]
  const prefixLen = prefixLines.length
  const lines: string[] = [...prefixLines]
  switch (block.type) {
    case 'header': {
      const f = block.fields ?? ({} as Record<string, string | undefined>)
      const meta: string[] = []
      if (f.fach) meta.push(`#text(size: 9pt, fill: luma(110), ${typString(f.fach)})`)
      if (f.klasse) {
        const groupText = f.klasse.includes(':') ? f.klasse : `${pStr.groupPrefix}${f.klasse}`
        meta.push(`#text(size: 9pt, fill: luma(110), ${typString(groupText)})`)
      }
      if (f.meta) {
        meta.push(`#text(size: 9pt, fill: luma(110), ${typString(f.meta)})`)
      }
      if (f.datum) meta.push(`#text(size: 9pt, fill: luma(110), ${typString(f.datum)})`)
      const right = `[${meta.length ? meta.join('#linebreak()') : ''}]`
      const left: string[] = []
      if (f.titel) left.push(`#text(size: 17pt, weight: "bold", ${typString(f.titel)})`)
      if (f.subtitle) left.push(`#text(size: 10.5pt, fill: luma(85), ${typString(f.subtitle)})`)
      if (f.name !== undefined) {
        const nameVal = f.name.trim() ? f.name : '________________________'
        left.push(`#text(size: 9pt, fill: luma(110), ${typString(pStr.namePrefix + nameVal)})`)
      }
      const leftBox = `[${left.length ? `${left.join('#linebreak()')}#linebreak()` : ''}]`
      const rightMaxLen = Math.max(
        0,
        f.fach?.length ?? 0,
        f.klasse?.length ?? 0,
        f.meta?.length ?? 0,
        f.datum?.length ?? 0,
      )
      const wideMeta = rightMaxLen > 28
      const hdrSlot = block.slot
      if (hdrSlot?.asset && (hdrSlot.mode === 'media-right' || hdrSlot.mode === 'media-left')) {
        const crestW = hdrSlot.asset.widthCm ?? 1.8
        const crestImg = `[${mediaImage(assets, hdrSlot.asset.id, crestW)}]`
        const bannerRow =
          hdrSlot.mode === 'media-left'
            ? `#grid(columns: (${crestW}cm, ${wideMeta ? '3fr, 2fr' : '1fr, auto'}), column-gutter: 10pt, align: (horizon, top, ${wideMeta ? 'top + right' : 'top'}))${crestImg}${leftBox}${right}`
            : `#grid(columns: (${wideMeta ? '3fr, 2fr' : '1fr, auto'}, ${crestW}cm), column-gutter: 10pt, align: (top, ${wideMeta ? 'top + right' : 'top'}, horizon))${leftBox}${right}${crestImg}`
        lines.push(bannerRow, `#rect(width: 100%, height: 0.6pt, fill: luma(170))`)
        return lines.join('\n')
      }
      lines.push(
        `#grid(columns: (${wideMeta ? '3fr, 2fr' : '1fr, auto'}), column-gutter: 12pt, align: (top, ${wideMeta ? 'top + right' : 'top'}))${leftBox}${right}`,
        `#rect(width: 100%, height: 0.6pt, fill: luma(170))`,
      )
      break
    }
    case 'heading': {
      const level = block.level ?? 1
      lines.push(`${'='.repeat(level)} ${inlineToContent(block.body)}`)
      break
    }
    case 'prose':
      lines.push(inlineToContent(block.body))
      break
    case 'source_text': {
      // Break the inline body into visual lines (text-run `\n` and explicit
      // newline runs both terminate a line).
      const lineRuns: Inline[][] = []
      let cur: Inline[] = []
      for (const it of block.body) {
        if (it.t === 'text') {
          const parts = it.v.split('\n')
          parts.forEach((p, i) => {
            if (i > 0) {
              lineRuns.push(cur)
              cur = []
            }
            if (p.length > 0) cur.push({ t: 'text', v: p })
          })
        } else if (it.t === 'newline') {
          lineRuns.push(cur)
          cur = []
        } else {
          cur.push(it)
        }
      }
      lineRuns.push(cur)
      const rawLn = block.lineNumbers as { every?: number; start?: number } | boolean | undefined
      const ln =
        rawLn === true
          ? { every: 5, start: 1 }
          : rawLn && typeof rawLn === 'object'
            ? rawLn
            : undefined
      if (block.title) {
        // Blank line (`''`) ends the title paragraph so `#set par.line` inside `#[...]`
        // starts a fresh paragraph scope (Typst evaluates par.line per paragraph).
        lines.push(`#strong[#text(${typString(block.title)})]`, '')
      }
      const paragraphs: string[][] = []
      let curPara: string[] = []
      for (const runs of lineRuns) {
        const rendered = inlineToContent(runs)
        if (rendered.length === 0) {
          if (curPara.length > 0) {
            paragraphs.push(curPara)
            curPara = []
          }
        } else {
          curPara.push(rendered)
        }
      }
      if (curPara.length > 0) paragraphs.push(curPara)

      if (ln) {
        // Per-block marginal line numbers (Typst 0.14.2): a block-scoped `state`
        // anchors this block's first rendered physical line `f`, so each `source_text`
        // block resets cleanly to `start` (default 1) even when multiple sources sit
        // on the same sheet or span across page breaks.
        const every = Math.max(1, ln.every ?? 5)
        const startOff = (ln.start ?? 1) - 1
        const stateKey = typString(`g_ln_${block.id}_${index}`)
        const kExpr =
          startOff === 0
            ? `(if f == none { 1 } else { n - f + 1 })`
            : `((if f == none { 1 } else { n - f + 1 }) + ${startOff})`
        const joinedBody = paragraphs.map((p) => p.join(' \\ ')).join('\n#v(0.35em)\n')
        lines.push(
          `#[`,
          `#let _gln = state(${stateKey}, none)`,
          `#set par.line(numbering: n => context { let f = _gln.get(); let k = ${kExpr}; if f == none { _gln.update(n) }; if calc.rem(k, ${every}) == 0 { text(size: 8pt, fill: luma(110))[#k] } }, numbering-scope: "document")`,
          joinedBody,
          `]`,
        )
      } else {
        lines.push(paragraphs.map((p) => p.join('\\ ')).join('\n#v(0.35em)\n'))
      }
      if (block.provenance) {
        const cite = formatProvenanceCitation(block.provenance, locale)
        if (cite) {
          lines.push('', `#emph[#text(size: 8.5pt, fill: luma(100), ${typString(cite)})]`)
        }
      }
      break
    }
    case 'task': {
      // Avoid double prefix ("Task 1 Task 1:" / "Aufgabe 1 Aufgabe 1:") when already written in `body`.
      const firstNode = block.body?.[0]
      const leadingText =
        firstNode?.t === 'text'
          ? firstNode.v
          : firstNode?.t === 'strong' && firstNode.c?.[0]?.t === 'text'
            ? firstNode.c[0].v
            : ''
      if (/^\s*(?:Task|Problem|Question|Exercise|Aufgabe)\s+\d+\b/i.test(leadingText)) {
        lines.push(inlineToContent(block.body))
      } else {
        // Clean `Task N:` / `Aufgabe N:` — strip a leading body colon to avoid `::`.
        const bodyStartsWithColon = /^\s*:/.test(leadingText)
        const prefixLabel = taskNum
          ? `${pStr.taskPrefix} ${taskNum}${bodyStartsWithColon ? '' : ':'}`
          : `${pStr.taskPrefix}${bodyStartsWithColon ? '' : ':'}`
        lines.push(`#text(weight: "bold", ${typString(prefixLabel)}) ${inlineToContent(block.body)}`)
      }
      break
    }
    case 'table': {
      const isEmptyFillIn = (cells: Inline[]): boolean => {
        const plain = serializeInlines(cells).trim()
        return plain.length === 0
      }
      const cell = (cells: Inline[], handwriting = false): string => {
        if (handwriting && isEmptyFillIn(cells)) {
          // ~8.5 mm writable student row height (inset y ≈ 9.5pt).
          return `[#table.cell(inset: (x: 6pt, y: 9.5pt))[${inlineToContent(cells)}]]`
        }
        return `[${inlineToContent(cells)}]`
      }
      const headerCell = (cells: Inline[]): string => `[#strong[${inlineToContent(cells)}]]`
      const cols = Math.max(1, block.headers.length, ...block.rows.map((r) => r.length))
      const pad = (cells: Inline[][]): Inline[][] => {
        const out: Inline[][] = [...cells]
        while (out.length < cols) out.push([])
        return out
      }
      const hdr = pad(block.headers).map(headerCell)
      const bodyCells = block.rows.flatMap((r) => {
        const padded = pad(r)
        const rowHasEmpty = padded.some((c) => isEmptyFillIn(c))
        return padded.map((c) => cell(c, rowHasEmpty))
      })
      let columnsSpec = String(cols)
      if (Array.isArray(block.colWidths) && block.colWidths.length > 0) {
        const safeSpecs: string[] = []
        for (let ci = 0; ci < cols; ci++) {
          const w = block.colWidths[ci]
          if (typeof w === 'number' && Number.isFinite(w) && w > 0) {
            safeSpecs.push(`${w}fr`)
          } else if (typeof w === 'string' && /^(\d+(\.\d+)?(%|fr|pt|cm|mm|em)|auto)$/.test(w.trim())) {
            safeSpecs.push(w.trim())
          } else {
            safeSpecs.push('1fr')
          }
        }
        columnsSpec = `(${safeSpecs.join(', ')})`
      }
      const tableArgs = [
        `columns: ${columnsSpec}`,
        `inset: 6pt`,
        `fill: (_, y) => if y == 0 { luma(245) } else { rgb(255, 255, 255) }`,
        `stroke: 0.5pt + luma(180)`,
        `table.header(${hdr.join(', ')})`,
        ...bodyCells,
      ]
      lines.push(`#table(${tableArgs.join(', ')})`)
      break
    }
    case 'callout': {
      const tone = block.tone ?? 'info'
      const t = CALLOUT_TONES[tone]
      const toneLabel = pStr.calloutLabels[tone] ?? tone
      const calloutTitle = typeof block.title === 'string' && block.title.trim() ? block.title.trim() : null
      // When an explicit title is set, suppress the redundant tone eyebrow (Tipp + "Tipp").
      const headerLines = calloutTitle
        ? [`#strong[#text(${typString(calloutTitle)})]`]
        : [`#text(size: 8pt, weight: "bold", fill: ${t.accent}, ${typString(toneLabel)})`]
      lines.push(
        `#block(width: 100%, inset: 8pt, fill: ${t.fill}, stroke: (left: 3pt + ${t.accent}))[`,
        ...headerLines,
        `#linebreak()`,
        inlineToContent(block.body),
        `]`,
      )
      break
    }
    case 'answer':
      lines.push(inlineToContent(block.body))
      break
  }
  // Keep marker + optional weak pagebreak + zero-flow anchor OUTSIDE the layout slot
  // so multi-column / card-grid wrappers never displace or duplicate the anchor.
  const body = lines.slice(prefixLen).join('\n')
  lines.length = prefixLen
  lines.push(wrapSlot(block, body, assets))
  return lines.join('\n')
}

export interface CompileSheetOptions {
  /** Opt-in packet/template colophon (`true` for localized neutral default, or custom string). */
  colophon?: boolean | string | null
}

export interface CompileSheetResult {
  /** The complete, self-contained `.typ` document for the sheet. */
  typ: string
  /** Deterministic anchor hex per block (for block→page & hit-band receipt). */
  anchors: { blockId: BlockId; hex: string }[]
  /** pageHeight in pt (for the receipt page math). */
  pageHeightPt: number
  /** pageWidth in pt. */
  pageWidthPt: number
  /** bottom margin in pt (excludes colophon footer from body line/overflow counts). */
  bottomMarginPt: number
  /** targetPages from the sheet geometry (undefined = unbounded). */
  targetPages: number | undefined
}

/** Preamble (0.14.2 surface, spec 03 §3; M1.5 H3.2; 0.2.4 opt-in colophon). */
function preamble(sheet: GalleySheet, locale?: GalleyLocale, colophonText?: string | null): string[] {
  const g = sheet.geometry
  const m = g.margin
  const isLandscape = g.orientation === 'landscape'
  const typstLang = getGalleyStrings(locale).print.typstLang
  const L: string[] = []
  L.push(
    `// galley preamble — sheet ${sheet.id} "${sheet.title}" (${g.paper}${isLandscape ? ' landscape' : ''}, margins ${m.top}/${m.right}/${m.bottom}/${m.left} cm)`,
  )
  const flippedArg = isLandscape ? ', flipped: true' : ''
  // Opt-in colophon footer: 7.5pt #8A8379 (`rgb(138, 131, 121)`) in bottom margin.
  const footerArg = colophonText
    ? `, footer: align(left)[#text(size: 7.5pt, fill: rgb(138, 131, 121), ${typString(colophonText)})]`
    : ''
  L.push(
    `#set page(paper: ${typString(g.paper)}${flippedArg}, margin: (top: ${m.top}cm, bottom: ${m.bottom}cm, left: ${m.left}cm, right: ${m.right}cm)${footerArg})`,
  )
  L.push(`#set text(size: 10pt, font: ("Liberation Sans", "Liberation Serif", "Libertinus Serif"), lang: ${typString(typstLang)})`)
  L.push(`#show raw: set text(font: ("Liberation Mono", "DejaVu Sans Mono"))`)
  L.push(`#show math.equation: set text(font: ("New Computer Modern Math", "Noto Sans Math"))`)
  L.push(`#set par(justify: true, leading: 0.75em)`)
  L.push(`#set heading(numbering: none)`)
  // Suppress `#title` when a `header` block carries the title OR block 0 is already
  // a level-1 `heading` (prevents duplicate top-level headings on multi-sheet keys).
  const firstBlk = sheet.blocks[0]
  const hasOwnBanner =
    sheet.blocks.some((b) => b.type === 'header') ||
    (firstBlk?.type === 'heading' && (firstBlk.level ?? 1) === 1)
  if (!hasOwnBanner) {
    L.push(`#title(${typString(sheet.title)})`)
  }
  return L
}

/** Deterministic pure function: sheet → `.typ` (spec 03 §4; M1.6; 0.2.4 colophon). */
export function compileSheet(
  sheet: GalleySheet,
  assets?: Record<string, unknown>,
  locale?: GalleyLocale,
  opts?: CompileSheetOptions,
): CompileSheetResult {
  const rawDim = PAPER_PT[sheet.geometry.paper]
  const isLandscape = sheet.geometry.orientation === 'landscape'
  const pageWidthPt = isLandscape ? rawDim.h : rawDim.w
  const pageHeightPt = isLandscape ? rawDim.w : rawDim.h
  const bottomMarginPt = Math.round(sheet.geometry.margin.bottom * PT_PER_CM * 100) / 100
  const colophonText = resolveColophonText(opts?.colophon, locale)
  const lines: string[] = [...preamble(sheet, locale, colophonText), '']
  const anchors: { blockId: BlockId; hex: string }[] = []
  let taskCount = 0
  sheet.blocks.forEach((block, i) => {
    if (block.type === 'task') taskCount += 1
    lines.push(blockTypst(block, i, assets, block.type === 'task' ? taskCount : undefined, locale))
    lines.push('')
    anchors.push({ blockId: block.id, hex: anchorHexFor(i) })
  })
  return {
    typ: lines.join('\n'),
    anchors,
    pageHeightPt,
    pageWidthPt,
    bottomMarginPt,
    targetPages: sheet.geometry.targetPages,
  }
}

// ── Receipt derivation (pure; SVG in, numbers + block→page out) ───────────

/**
 * Walk a stacked Typst SVG, returning absolute positions of all
 * `typst-text` groups (lines) and `typst-shape` paths (incl. anchors).
 * Matches real `<g>`/`<path>` open/close tags — NOT `<glyph>`/`<outline_glyph>`
 * (which also start with `<g`); self-closing tags never push to the stack.
 */
export function parseSvgPositions(svg: string): { textYs: number[]; shapes: { hex: string; ay: number }[] } {
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)\/?>/g
  const stack: { ax: number; ay: number; sx: number; sy: number }[] = []
  const textYs: number[] = []
  const shapes: { hex: string; ay: number }[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(svg)) !== null) {
    const closing = m[1] === '/'
    const name = m[2]
    const attrs = m[3] || ''
    const selfClose = /\/\s*>/.test(attrs.trimEnd())
    if (closing) {
      stack.pop()
      continue
    }
    let x = 0
    let y = 0
    let sx = 1
    let sy = 1
    const tr = attrs.match(/transform="([^"]*)"/)
    if (tr) {
      const t = tr[1].match(/translate\(([-\d.]+)[,\s]+([-\d.]+)\)/)
      const sc = tr[1].match(/scale\(([-\d.]+)[,\s]+([-\d.]+)\)/)
      if (t) {
        x = +t[1]
        y = +t[2]
      }
      if (sc) {
        sx = +sc[1]
        sy = +sc[2]
      }
    }
    const p = stack[stack.length - 1]
    const ax = (p ? p.ax : 0) + (p ? p.sx : 1) * x
    const ay = (p ? p.ay : 0) + (p ? p.sy : 1) * y
    if (name === 'g' && /class="typst-text"/.test(attrs)) {
      textYs.push(Math.round(ay * 100) / 100)
    } else if (name === 'path' && /class="typst-shape"/.test(attrs)) {
      const fill = attrs.match(/fill="([^"]+)"/)
      if (fill) shapes.push({ hex: fill[1], ay: Math.round(ay * 100) / 100 })
    }
    if (!selfClose) stack.push({ ax, ay, sx, sy })
  }
  return { textYs, shapes }
}

/** Cluster y-values into visual lines (tolerance in pt). */
export function clusterLines(ys: number[], tol = 2.5): number[] {
  if (ys.length === 0) return []
  const sorted = [...ys].sort((a, b) => a - b)
  const out: number[] = []
  for (const y of sorted) {
    if (out.length === 0 || y - out[out.length - 1] > tol) out.push(y)
  }
  return out
}

interface PageSliceMetrics {
  lineCount: number
  maxContentYPt: number
  anchors: { hex: string; yPt: number }[]
}

function parsePageSliceMetrics(svgSlice: string, maxBodyYPt?: number): PageSliceMetrics {
  const re = /<(\/?)(g|path|image)\b((?:"[^"]*"|'[^']*'|[^"'>])*)\/?>/g
  const stack: { ay: number; sy: number }[] = []
  const textYs: number[] = []
  const anchors: { hex: string; yPt: number }[] = []
  let maxContentYPt = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(svgSlice)) !== null) {
    const closing = m[1] === '/'
    const name = m[2]
    const attrs = m[3] || ''
    const selfClose = /\/\s*>$/.test(m[0])
    if (closing) {
      if (name === 'g') stack.pop()
      continue
    }
    let y = 0
    let sy = 1
    // Ignore the outer `<g class="typst-page" transform="translate(0, pageY)">` offset so
    // coordinates stay strictly page-local (`0..pageHeightPt`).
    const isPageRoot = name === 'g' && /\bclass="typst-page"/.test(attrs)
    const tr = !isPageRoot ? attrs.match(/transform="([^"]*)"/) : null
    if (tr) {
      const t = tr[1].match(/translate\(([-\d.]+)[,\s]+([-\d.]+)\)/)
      const sc = tr[1].match(/scale\(([-\d.]+)[,\s]+([-\d.]+)\)/)
      if (t) y = +t[2]
      if (sc) sy = +sc[2]
    }
    const parent = stack[stack.length - 1]
    const curSy = (parent ? parent.sy : 1) * sy
    const ay = (parent ? parent.ay : 0) + (parent ? parent.sy : 1) * y
    const roundedY = Math.round(ay * 100) / 100

    if (name === 'g') {
      if (/\bclass="typst-text"/.test(attrs)) {
        if (maxBodyYPt === undefined || roundedY <= maxBodyYPt + 3) {
          textYs.push(roundedY)
          if (roundedY > maxContentYPt) maxContentYPt = roundedY
        }
      }
      if (!selfClose) {
        stack.push({ ay, sy: curSy })
      }
    } else if (name === 'image') {
      const hm = attrs.match(/\bheight="([\d.]+)"/)
      const imgBottom = roundedY + (hm ? Math.abs(curSy) * Number(hm[1]) : 0)
      if ((maxBodyYPt === undefined || imgBottom <= maxBodyYPt + 6) && imgBottom > maxContentYPt) {
        maxContentYPt = Math.round(imgBottom * 100) / 100
      }
    } else if (name === 'path' && /\bclass="typst-shape"/.test(attrs)) {
      const fill = attrs.match(/fill="([^"]+)"/)
      if (fill) {
        let anchorY = roundedY
        if (!tr) {
          const dm = attrs.match(/\bd="M\s*[-\d.]+[,\s]+([-\d.]+)/)
          if (dm) anchorY = Math.round((ay + (parent ? parent.sy : 1) * Number(dm[1])) * 100) / 100
        }
        anchors.push({ hex: fill[1], yPt: anchorY })
      }
    }
  }
  return {
    lineCount: clusterLines(textYs, 2.5).length,
    maxContentYPt,
    anchors,
  }
}

/**
 * Robust page-aware SVG parse (M1 + M4.0.1 y-clustered line tally + 0.2.4 page-local anchor yPt).
 * Typst's stacked SVG wraps each page in `<g class="typst-page" transform="translate(x, y)">`;
 * within each page segment, `<g class="typst-text">` runs are y-clustered (`tol = 2.5pt`) while
 * excluding bottom-margin colophon footers (`maxBodyYPt`), and `#010000..#ff0000` anchors retain
 * their exact page-local `yPt` for `ProofView` click-to-block hit-bands.
 */
export function parseSvgPages(
  svg: string,
  opts?: { maxBodyYPt?: number },
): {
  pageCount: number
  linesPerPage: number[]
  maxContentYPerPage: number[]
  anchors: { hex: string; page: number; yPt: number }[]
} {
  const pageStarts: number[] = []
  const pageRe = /<g class="typst-page"/g
  let pm: RegExpExecArray | null
  while ((pm = pageRe.exec(svg)) !== null) pageStarts.push(pm.index)
  const pageCount = Math.max(1, pageStarts.length)

  const linesPerPage = new Array<number>(pageCount).fill(0)
  const maxContentYPerPage = new Array<number>(pageCount).fill(0)
  const anchors: { hex: string; page: number; yPt: number }[] = []

  if (pageStarts.length === 0) {
    const m = parsePageSliceMetrics(svg, opts?.maxBodyYPt)
    linesPerPage[0] = m.lineCount
    maxContentYPerPage[0] = m.maxContentYPt
    for (const a of m.anchors) anchors.push({ hex: a.hex, page: 0, yPt: a.yPt })
  } else {
    const closeSvg = svg.lastIndexOf('</svg>')
    const endBound = closeSvg > pageStarts[0] ? closeSvg : svg.length
    for (let p = 0; p < pageStarts.length; p++) {
      const start = pageStarts[p]
      const end = p + 1 < pageStarts.length ? pageStarts[p + 1] : endBound
      const m = parsePageSliceMetrics(svg.slice(start, end), opts?.maxBodyYPt)
      linesPerPage[p] = m.lineCount
      maxContentYPerPage[p] = m.maxContentYPt
      for (const a of m.anchors) anchors.push({ hex: a.hex, page: p, yPt: a.yPt })
    }
  }

  return { pageCount, linesPerPage, maxContentYPerPage, anchors }
}

function scopeTypstCss(svgFragment: string): string {
  return svgFragment.replace(/<style[^>]*>([\s\S]*?)<\/style>/g, (_full, css: string) => {
    const scoped = css
      .replace(/(^|\}|\s)svg\s*\{/g, '$1svg.typst-doc {')
      .replace(/\.tsel\s+span,\s*\.tsel\s*\{[^}]*\}/g, '.tsel, .tsel span { display: none !important; }')
    return `<style type="text/css">${scoped}</style>`
  })
}

function namespaceSvgIds(svgFragment: string, prefix: string): string {
  const ids = new Set<string>()
  const idRe = /\bid="([^"]+)"/g
  let m: RegExpExecArray | null
  while ((m = idRe.exec(svgFragment)) !== null) ids.add(m[1])
  if (ids.size === 0) return svgFragment
  return svgFragment
    .replace(/\bid="([^"]+)"/g, (full, id: string) => (ids.has(id) ? `id="${prefix}${id}"` : full))
    .replace(/\b(xlink:href|href)="#([^"]+)"/g, (full, attr: string, id: string) =>
      ids.has(id) ? `${attr}="#${prefix}${id}"` : full,
    )
    .replace(/url\(#([^)]+)\)/g, (full, id: string) => (ids.has(id) ? `url(#${prefix}${id})` : full))
}

function filterPageGlyphDefs(preamble: string, pageBody: string): string {
  const used = new Set<string>()
  const refRe = /\b(?:xlink:href|href)="#([^"]+)"/g
  let m: RegExpExecArray | null
  while ((m = refRe.exec(pageBody)) !== null) used.add(m[1])
  return preamble.replace(/<defs class="glyph">([\s\S]*?)<\/defs>/g, (_full, inner: string) => {
    const filtered = inner.replace(/<path\b[^>]*\bid="([^"]+)"[^>]*\/>/g, (tag, id: string) =>
      used.has(id) ? tag : '',
    )
    return `<defs class="glyph">${filtered}</defs>`
  })
}

/**
 * Split a stacked multi-page Typst SVG into standalone, DOM-isolated per-page
 * `<svg class="typst-doc">` strings (spec 04 §3). Scopes embedded `<style>`
 * rules so inline SVGs cannot bleed onto host chrome icons, resets each page's
 * outer `translate(0, y)` to `(0, 0)`, filters unused glyph defs per page, and
 * namespaces internal `<defs>` IDs to prevent cross-page DOM collisions.
 */
export function splitSvgPages(
  svg: string,
  pageCount: number,
  perPageDims: { wPt: number; hPt: number }[],
  scopePrefix = 'galley',
): string[] {
  const count = Math.max(1, pageCount)
  const fallbackDim = perPageDims[0] ?? { wPt: 595.28, hPt: 841.89 }
  const blankPage = (idx: number): string => {
    const dim = perPageDims[idx] ?? fallbackDim
    return `<svg xmlns="http://www.w3.org/2000/svg" class="typst-doc" viewBox="0 0 ${dim.wPt} ${dim.hPt}" width="100%" style="display:block;width:100%;height:auto;background:#ffffff;color:#000000;"></svg>`
  }

  const openEnd = svg.indexOf('>')
  const closeStart = svg.lastIndexOf('</svg>')
  if (openEnd < 0 || closeStart <= openEnd) {
    return Array.from({ length: count }, (_, i) => blankPage(i))
  }

  const pageStarts: number[] = []
  const pageRe = /<g class="typst-page"/g
  let pm: RegExpExecArray | null
  while ((pm = pageRe.exec(svg)) !== null) pageStarts.push(pm.index)

  if (pageStarts.length === 0) {
    const dim = perPageDims[0] ?? fallbackDim
    const inner = scopeTypstCss(svg.slice(openEnd + 1, closeStart))
    const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:h5="http://www.w3.org/1999/xhtml" class="typst-doc" viewBox="0 0 ${dim.wPt} ${dim.hPt}" width="100%" style="display:block;width:100%;height:auto;background:#ffffff;color:#000000;">${inner}</svg>`
    const first = namespaceSvgIds(wrapped, `${scopePrefix}_p0_`)
    const out = [first]
    for (let i = 1; i < count; i++) out.push(blankPage(i))
    return out
  }

  const preamble = scopeTypstCss(svg.slice(openEnd + 1, pageStarts[0]))
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    if (i >= pageStarts.length) {
      out.push(blankPage(i))
      continue
    }
    const start = pageStarts[i]
    const end = i + 1 < pageStarts.length ? pageStarts[i + 1] : closeStart
    const rawPage = svg
      .slice(start, end)
      .replace(/^<g class="typst-page"([^>]*?)\btransform="translate\([^"]*\)"/, '<g class="typst-page"$1transform="translate(0, 0)"')
    const dim = perPageDims[i] ?? fallbackDim
    // Honour Typst's integer-rounded data-page-width/height if present so viewBox matches glyph coordinates.
    const mw = rawPage.match(/\bdata-page-width="([\d.]+)"/)
    const mh = rawPage.match(/\bdata-page-height="([\d.]+)"/)
    const vw = mw ? Number(mw[1]) : dim.wPt
    const vh = mh ? Number(mh[1]) : dim.hPt
    const pageDefs = filterPageGlyphDefs(preamble, rawPage)
    const assembled = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:h5="http://www.w3.org/1999/xhtml" class="typst-doc" viewBox="0 0 ${vw} ${vh}" width="100%" style="display:block;width:100%;height:auto;background:#ffffff;color:#000000;">${pageDefs}${rawPage}</svg>`
    const safePrefix = scopePrefix.replace(/[^A-Za-z0-9_-]/g, '_')
    out.push(namespaceSvgIds(assembled, `${safePrefix}_p${i}_`))
  }
  return out
}

export interface Receipt {
  pages: number
  perPage: number[]
  lastPageLineCount: number
  overflowLinesOnLastPage: number
  blockToPage: Record<BlockId, number>
  hitBands: ProofHitBand[]
}

/** Compute non-overlapping page-local `(pageIndex, yTopPt, yBottomPt, blockId)` bands from matched SVG anchors. */
export function deriveHitBands(
  anchors: { blockId: BlockId; hex: string }[],
  found: { hex: string; page: number; yPt: number }[],
  pageHeightPt: number,
  bottomMarginPt = 56.69,
  maxContentYPerPage: number[] = [],
): ProofHitBand[] {
  const byPage = new Map<number, { blockId: BlockId; yPt: number; docIdx: number }[]>()
  anchors.forEach((a, docIdx) => {
    const targetHex = a.hex.toLowerCase()
    const hit = found.find((f) => f.hex.toLowerCase() === targetHex)
    if (!hit) return
    const list = byPage.get(hit.page) ?? []
    list.push({ blockId: a.blockId, yPt: hit.yPt, docIdx })
    byPage.set(hit.page, list)
  })

  const bands: ProofHitBand[] = []
  const sortedPages = [...byPage.keys()].sort((a, b) => a - b)
  const safePageH = pageHeightPt > 0 ? pageHeightPt : 841.89
  const bodyLimit = Math.max(48, safePageH - Math.max(0, bottomMarginPt))

  for (const pageIndex of sortedPages) {
    const items = byPage.get(pageIndex)!
    items.sort((a, b) => (a.yPt !== b.yPt ? a.yPt - b.yPt : a.docIdx - b.docIdx))
    const pageMaxY = maxContentYPerPage[pageIndex] ?? 0

    for (let k = 0; k < items.length; k++) {
      const cur = items[k]
      const next = items[k + 1]
      const yTop = Math.max(0, Math.min(safePageH - 12, Math.round((cur.yPt - 3) * 100) / 100))
      let yBottom: number
      if (next) {
        yBottom = Math.max(yTop + 12, Math.round((next.yPt - 2) * 100) / 100)
      } else {
        const contentBottom = pageMaxY > yTop ? pageMaxY + 14 : yTop + 34
        yBottom = Math.min(bodyLimit, Math.max(yTop + 18, contentBottom))
      }
      yBottom = Math.min(safePageH, Math.max(yTop + 10, Math.round(yBottom * 100) / 100))
      bands.push({
        pageIndex,
        yTopPt: yTop,
        yBottomPt: yBottom,
        blockId: cur.blockId,
      })
    }
  }
  return bands
}

/** Pure receipt math: stacked SVG + anchors → per-page lines + block→page + hitBands. */
export function deriveReceipt(
  svg: string,
  pages: number,
  pageHeightPt: number,
  targetPages: number | undefined,
  anchors: { blockId: BlockId; hex: string }[],
  bottomMarginPt = 56.69,
): Receipt {
  const safePageH = pageHeightPt > 0 ? pageHeightPt : 841.89
  const maxBodyYPt = Math.max(48, safePageH - Math.max(0, bottomMarginPt))
  const { linesPerPage, maxContentYPerPage, anchors: found } = parseSvgPages(svg, { maxBodyYPt })
  // Per-page line counts, padded/truncated to the authoritative page count
  // (the arm's numOfPages, which is the truth — the SVG may omit trailing
  // blank pages).
  const perPage: number[] = []
  for (let p = 0; p < pages; p++) perPage.push(linesPerPage[p] ?? 0)
  const lastPageLineCount = perPage.length > 0 ? perPage[perPage.length - 1] : 0
  const overflowLinesOnLastPage =
    targetPages !== undefined && pages > targetPages ? lastPageLineCount : 0
  const blockToPage: Record<BlockId, number> = {}
  for (const a of anchors) {
    const targetHex = a.hex.toLowerCase()
    const hit = found.find((f) => f.hex.toLowerCase() === targetHex)
    blockToPage[a.blockId] = hit ? hit.page : 0
  }
  const hitBands = deriveHitBands(anchors, found, safePageH, bottomMarginPt, maxContentYPerPage)
  return { pages, perPage, lastPageLineCount, overflowLinesOnLastPage, blockToPage, hitBands }
}

/**
 * Map compile diagnostics (with `file:line:col`) to block ids via the
 * `// @@g <id>@@` markers in the generated `.typ`. Nearest preceding marker
 * wins (spec 03 §4.2).
 */
export function mapDiagnosticsToBlocks(
  typ: string,
  diags: { message: string; line?: number }[],
): { message: string; blockId: BlockId | null; line?: number }[] {
  const markers: { line: number; id: BlockId }[] = []
  typ.split('\n').forEach((l, i) => {
    const mm = l.match(/\/\/ @@g (\S+)@@/)
    if (mm) markers.push({ line: i + 1, id: mm[1] })
  })
  return diags.map((d) => {
    let blockId: BlockId | null = null
    if (d.line) {
      for (const mk of markers) if (mk.line <= d.line) blockId = mk.id
    }
    return { message: d.message, blockId, line: d.line }
  })
}

/**
 * Extract `file:line:col` triples from a CLI stderr string (the CLI arm is the
 * only arm that prints source positions).
 */
export function parseCliDiagnostics(stderr: string): { line?: number; col?: number; message?: string }[] {
  const out: { line?: number; col?: number; message?: string }[] = []
  const re = /\.typ:(\d+):(\d+)/g
  const msgRe = /error:\s*([^\n]+)/g
  const msgs: string[] = []
  let mm: RegExpExecArray | null
  while ((mm = msgRe.exec(stderr)) !== null) msgs.push(mm[1].trim())
  let k = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(stderr)) !== null) {
    out.push({ line: +m[1], col: +m[2], message: msgs.length > 0 ? msgs[k % msgs.length] : undefined })
    k++
  }
  return out
}

export type { Block, GalleySheet, Inline, BlockId, SheetId }
