import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { compareBrickPack, parsePackJsonOutput } from '../migration/compare-pack.mjs'

describe('migration/compare-pack.mjs — tarball & manifest invariant gate', () => {
  const baselineManifest = {
    name: 'dsh-sample',
    version: '0.1.0',
    exports: { '.': './lib/index.js', './client': './lib/client.js' },
    files: ['lib', 'README.md', 'LICENSE'],
    bin: null,
    dependencies: { '@resvg/resvg-js': '^2.6.2' },
    peerDependencies: {},
    devDependencies: {
      '@types/node': '^22.0.0',
      'dsh-build-tools': '^0.2.0',
      esbuild: '^0.25.0',
      typescript: '^5.6.0',
    },
  }

  const baselineNpmPackRaw = JSON.stringify(
    [
      {
        name: 'dsh-sample',
        version: '0.1.0',
        files: [
          { path: 'LICENSE', size: 1092 },
          { path: 'README.md', size: 800 },
          { path: 'lib/client.js', size: 1200 },
          { path: 'lib/index.js', size: 2400 },
          { path: 'package.json', size: 950 },
        ],
      },
    ],
    null,
    2,
  )

  const validPnpmPackWithPrepareBanner =
    '[dsh-sample] built lib/index.js + lib/client.js for dsh-sample\n' +
    JSON.stringify(
      {
        name: 'dsh-sample',
        version: '0.1.0',
        files: [
          { path: 'package.json' },
          { path: 'lib/index.js' },
          { path: 'lib/client.js' },
          { path: 'README.md' },
          { path: 'LICENSE' },
        ],
      },
      null,
      2,
    )

  it('parses pnpm pack JSON cleanly even when preceded by [dsh-*] prepare stdout banners', () => {
    const parsed = parsePackJsonOutput(validPnpmPackWithPrepareBanner)
    assert.equal(parsed.name, 'dsh-sample')
    assert.equal(parsed.files.length, 5)
  })

  it('accepts identical file lists with §7 allowed workspace:* and exact esbuild/typescript pins', () => {
    const res = compareBrickPack({
      brick: 'dsh-sample',
      baselineManifest,
      baselinePackRaw: baselineNpmPackRaw,
      currentManifest: {
        ...baselineManifest,
        devDependencies: {
          '@types/node': '^22.0.0',
          'dsh-build-tools': 'workspace:*',
          esbuild: '0.25.12',
          typescript: '5.9.3',
        },
      },
      currentPackRaw: validPnpmPackWithPrepareBanner,
    })
    assert.equal(res.ok, true)
    assert.equal(res.fileCount, 5)
    assert.deepEqual(res.errors, [])
  })

  it('fails loud on mutated fixture: leaked tarball file, missing file, runtime dep drift, or rogue devDep', () => {
    const mutatedPnpmPack = JSON.stringify(
      {
        name: 'dsh-sample',
        version: '0.1.0',
        files: [
          { path: 'package.json' },
          { path: 'lib/index.js' },
          // missing lib/client.js!
          { path: 'README.md' },
          { path: 'LICENSE' },
          { path: 'agent/SPEC.md' }, // leaked file!
        ],
      },
      null,
      2,
    )

    const res = compareBrickPack({
      brick: 'dsh-sample',
      baselineManifest,
      baselinePackRaw: baselineNpmPackRaw,
      currentManifest: {
        ...baselineManifest,
        version: '0.1.1', // disallowed version bump
        dependencies: { '@resvg/resvg-js': '^2.6.2', lodash: '^4.17.21' }, // disallowed runtime dep
        devDependencies: {
          ...baselineManifest.devDependencies,
          'some-unapproved-pkg': '^1.0.0',
        },
      },
      currentPackRaw: mutatedPnpmPack,
    })

    assert.equal(res.ok, false)
    assert.equal(res.errors.some((e) => e.includes('missing files') && e.includes('lib/client.js')), true)
    assert.equal(res.errors.some((e) => e.includes('extra files') && e.includes('agent/SPEC.md')), true)
    assert.equal(res.errors.some((e) => e.includes('package.json#version drifted')), true)
    assert.equal(res.errors.some((e) => e.includes('package.json#dependencies drifted')), true)
    assert.equal(res.errors.some((e) => e.includes('undeclared new devDependency "some-unapproved-pkg"')), true)
  })
})
