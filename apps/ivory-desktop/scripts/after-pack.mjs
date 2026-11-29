// apps/ivory-desktop/scripts/after-pack.mjs — Verbatim Staged Runtime Copier.
//
// electron-builder's default extraResources globber silently filters top-level `node_modules`
// and certain dotfiles inside nested packages. Copying `.staged/{dsh-cli,studio-seed}` in
// `afterPack` guarantees 100% verbatim runtime fidelity across Linux, macOS, and Windows.
import { cpSync, existsSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const stagedRoot = join(appRoot, '.staged')

export default async function afterPack(context) {
  const isMac = context.electronPlatformName === 'darwin'
  const appName = context.packager.appInfo.productFilename
  const resourcesDir = isMac
    ? join(context.appOutDir, `${appName}.app`, 'Contents', 'Resources')
    : join(context.appOutDir, 'resources')

  for (const sub of ['dsh-cli', 'studio-seed']) {
    const src = join(stagedRoot, sub)
    const dst = join(resourcesDir, sub)
    if (!existsSync(src)) {
      throw new Error(`[after-pack] Missing staged directory: ${src} (run stage:runtime first)`)
    }
    rmSync(dst, { recursive: true, force: true })
    console.log(`[after-pack] copying ${sub} -> ${dst}`)
    cpSync(src, dst, { recursive: true, dereference: true })
  }

  const iconSrc = join(appRoot, 'build', 'icon.png')
  if (existsSync(iconSrc)) {
    const iconDst = join(resourcesDir, 'icon.png')
    console.log(`[after-pack] copying build/icon.png -> ${iconDst}`)
    cpSync(iconSrc, iconDst)
  }
}
