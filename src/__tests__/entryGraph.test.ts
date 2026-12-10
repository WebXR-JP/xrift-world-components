import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * 本体の入口（src/index.ts）から VR のエミュレーターに届かないことを確かめる。
 *
 * 本体はワールドのビルドで Module Federation の shared のフォールバックとして丸ごと同梱される。
 * そこからエミュレーター（iwer・@iwer/devui）に届くと、そのチャンクが dist に出力され、
 * xrift upload のセキュリティチェックで弾かれる（xrift-world-template#153）。
 * エミュレーターを読むのは開発用の入口（src/dev.ts）だけにする
 */

const SRC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const EMULATOR_FILE = resolve(SRC_DIR, 'components/DevEnvironment/components/DevXR/emulator.ts')

// `import ... from './x'`・`export ... from './x'`・`import './x'`・`import('./x')` の相対パスを拾う。
// `import type` / `export type` は実行時のコードを持たないので辿らない
const STATIC_IMPORT_PATTERN = /(?:^|\n)\s*(import|export)\s+(type\s+)?(?:[\s\S]*?\sfrom\s+)?'(\.[^']+)'/g
const DYNAMIC_IMPORT_PATTERN = /import\(\s*'(\.[^']+)'\s*\)/g
const EXTENSIONS = ['.ts', '.tsx', '/index.ts', '/index.tsx']

function resolveImport(fromFile: string, specifier: string): string | null {
  const base = resolve(dirname(fromFile), specifier)
  if (existsSync(base) && /\.tsx?$/.test(base)) return base
  const found = EXTENSIONS.map((extension) => base + extension).find((path) => existsSync(path))
  return found ?? null
}

function collectReachableFiles(entry: string): Set<string> {
  const visited = new Set<string>()
  const queue = [entry]
  while (queue.length > 0) {
    const file = queue.pop()
    if (!file || visited.has(file)) continue
    visited.add(file)
    const source = readFileSync(file, 'utf8')
    const specifiers = [
      ...[...source.matchAll(STATIC_IMPORT_PATTERN)]
        .filter((match) => !match[2])
        .map((match) => match[3]),
      ...[...source.matchAll(DYNAMIC_IMPORT_PATTERN)].map((match) => match[1]),
    ]
    for (const specifier of specifiers) {
      const resolved = resolveImport(file, specifier)
      if (resolved) queue.push(resolved)
    }
  }
  return visited
}

describe('入口ごとの依存', () => {
  it('本体（index.ts）からはエミュレーターに届かない', () => {
    const reachable = collectReachableFiles(resolve(SRC_DIR, 'index.ts'))
    expect(reachable.has(EMULATOR_FILE)).toBe(false)
  })

  it('開発用の入口（dev.ts）からはエミュレーターに届く（辿り方が壊れていないことの確認）', () => {
    const reachable = collectReachableFiles(resolve(SRC_DIR, 'dev.ts'))
    expect(reachable.has(EMULATOR_FILE)).toBe(true)
  })
})
