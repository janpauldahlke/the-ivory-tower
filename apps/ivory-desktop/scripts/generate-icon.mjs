#!/usr/bin/env node
// Generate a crisp 512x512 transparent-background circular crest PNG icon
// (`apps/ivory-desktop/build/icon.png`) from `media/tower_2.jpeg` via `@resvg/resvg-js`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const repoRoot = resolve(appRoot, '..', '..')
const requireFromGalley = createRequire(join(repoRoot, 'packages', 'dsh-galley', 'package.json'))
const { Resvg } = requireFromGalley('@resvg/resvg-js')

const jpegBytes = readFileSync(join(repoRoot, 'media', 'tower_2.jpeg'))
const b64 = jpegBytes.toString('base64')

// Crop out the outer white JPEG margin and clip cleanly to the circular Ivory Tower emblem
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <clipPath id="crest">
      <circle cx="256" cy="256" r="240" />
    </clipPath>
  </defs>
  <g clip-path="url(#crest)">
    <image x="-118" y="-118" width="748" height="748" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${b64}" />
  </g>
</svg>`

const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 512 } })
const pngBytes = resvg.render().asPng()

const outPath = join(appRoot, 'build', 'icon.png')
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, pngBytes)
console.log(`[ivory-desktop] wrote 512x512 crest icon -> ${outPath} (${pngBytes.length} bytes)`)
