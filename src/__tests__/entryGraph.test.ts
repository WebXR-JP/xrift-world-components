import { describe, expect, it } from 'vitest'

/**
 * 本体の入口（src/index.ts）から VR のエミュレーターに届かないことを確かめる。
 *
 * 本体はワールドのビルドで Module Federation の shared のフォールバックとして丸ごと同梱される。
 * そこからエミュレーター（iwer・@iwer/devui）に届くと、そのチャンクが dist に出力され、
 * xrift upload のセキュリティチェックで弾かれる（xrift-world-template#153）。
 * エミュレーターを読むのは開発用の入口（src/dev.ts）だけにする
 */

declare global {
  interface ImportMeta {
    // Vite（vitest）が展開する。このプロジェクトは vite/client の型を読んでいないので、使う形だけ宣言する
    glob: (
      pattern: string,
      options: { query: '?raw'; import: 'default'; eager: true },
    ) => Record<string, string>
  }
}

// キーはこのファイルからの相対パス（'../index.ts' など）。中身はソースの文字列
const SOURCES = import.meta.glob('../**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const EMULATOR_FILE = '../components/DevEnvironment/components/DevXR/emulator.ts'

// `import ... from './x'`・`export ... from './x'`・`import './x'`・`import('./x')` の相対パスを拾う。
// `import type` / `export type` は実行時のコードを持たないので辿らない
const STATIC_IMPORT_PATTERN = /(?:^|\n)\s*(import|export)\s+(type\s+)?(?:[\s\S]*?\sfrom\s+)?'(\.[^']+)'/g
const DYNAMIC_IMPORT_PATTERN = /import\(\s*'(\.[^']+)'\s*\)/g
const EXTENSIONS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']

/** 'a/b/../c' のような相対パスを、SOURCES のキーと同じ形にそろえる */
function normalizePath(path: string): string {
  const parts: string[] = []
  for (const part of path.split('/')) {
    if (part === '.' || part === '') continue
    const last = parts[parts.length - 1]
    if (part === '..' && last !== undefined && last !== '..') parts.pop()
    else parts.push(part)
  }
  return parts.join('/')
}

function resolveImport(fromFile: string, specifier: string): string | null {
  const dir = fromFile.slice(0, fromFile.lastIndexOf('/'))
  const base = normalizePath(`${dir}/${specifier}`)
  const found = EXTENSIONS.map((extension) => base + extension).find((path) => path in SOURCES)
  return found ?? null
}

function collectReachableFiles(entry: string): Set<string> {
  const visited = new Set<string>()
  const queue = [entry]
  while (queue.length > 0) {
    const file = queue.pop()
    if (!file || visited.has(file)) continue
    visited.add(file)
    const source = SOURCES[file] ?? ''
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
  it('ソースを読めている（glob のパスが壊れていないことの確認）', () => {
    expect('../index.ts' in SOURCES).toBe(true)
    expect(EMULATOR_FILE in SOURCES).toBe(true)
  })

  it('本体（index.ts）からはエミュレーターに届かない', () => {
    const reachable = collectReachableFiles('../index.ts')
    expect(reachable.has(EMULATOR_FILE)).toBe(false)
  })

  it('開発用の入口（dev.ts）からはエミュレーターに届く（辿り方が壊れていないことの確認）', () => {
    const reachable = collectReachableFiles('../dev.ts')
    expect(reachable.has(EMULATOR_FILE)).toBe(true)
  })
})
