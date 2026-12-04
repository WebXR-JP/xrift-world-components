import { describe, expect, it } from 'vitest'
import {
  baseUrlFromSceneUrl,
  createPlacementIdRegistry,
  placeholderLabel,
  placeholderLabelLayout,
} from '../utils'

describe('baseUrlFromSceneUrl', () => {
  it('remoteEntry.js を除いた末尾 / 付きの URL を返す', () => {
    expect(
      baseUrlFromSceneUrl('https://cdn.example/users/u/items/i/abc123/remoteEntry.js'),
    ).toBe('https://cdn.example/users/u/items/i/abc123/')
  })

  it('スラッシュが無ければルート', () => {
    expect(baseUrlFromSceneUrl('remoteEntry.js')).toBe('/')
  })
})

describe('placeholderLabel', () => {
  it('読み込み中と失敗の理由ごとに英数字の短い文を返す', () => {
    expect(placeholderLabel('loading')).toBe('Item: loading...')
    expect(placeholderLabel('error', 'NOT_DECLARED')).toContain('xrift.json')
    expect(placeholderLabel('error', 'LOGIN_REQUIRED')).toContain('xrift login')
    expect(placeholderLabel('error', 'LOAD_FAILED')).toBe('Item: failed to load')
  })

  it('ワールドのレンダラーに対応していないことを not found と分けて伝える', () => {
    expect(placeholderLabel('error', 'UNSUPPORTED_RENDERER')).toBe(
      'Item: not supported on this renderer',
    )
    expect(placeholderLabel('error', 'NOT_FOUND')).toBe('Item: not found')
  })

  it('どの理由の文も英数字と記号だけ（どの端末の既定フォントでも描ける）', () => {
    const codes = [
      'NOT_AVAILABLE',
      'NOT_DECLARED',
      'NOT_FOUND',
      'FORBIDDEN',
      'LOGIN_REQUIRED',
      'UNSUPPORTED_RENDERER',
      'LOAD_FAILED',
    ] as const
    for (const code of codes) {
      expect(placeholderLabel('error', code)).toMatch(/^[\x20-\x7e]+$/)
    }
  })
})

describe('placeholderLabelLayout', () => {
  it('文字の幅に左右の余白を足したキャンバスにし、板は文字の大きさに合わせて縮める', () => {
    const layout = placeholderLabelLayout(500, 64, 0.08)
    // 左右に 0.35 文字分ずつ、高さは 1.4 文字分
    expect(layout.canvasWidth).toBe(Math.ceil(500 + 64 * 0.35 * 2))
    expect(layout.canvasHeight).toBe(Math.ceil(64 * 1.4))
    // 64px が 0.08m になる縮尺
    expect(layout.width).toBeCloseTo((layout.canvasWidth * 0.08) / 64)
    expect(layout.height).toBeCloseTo((layout.canvasHeight * 0.08) / 64)
  })

  it('キャンバスの大きさは整数で、板の縦横比はキャンバスと同じ', () => {
    const layout = placeholderLabelLayout(123.4, 64, 0.08)
    expect(Number.isInteger(layout.canvasWidth)).toBe(true)
    expect(Number.isInteger(layout.canvasHeight)).toBe(true)
    expect(layout.width / layout.height).toBeCloseTo(layout.canvasWidth / layout.canvasHeight)
  })
})

describe('createPlacementIdRegistry', () => {
  it('同じ id が2つ目に登録されたときだけ重複と知らせ、外れたら解除される', () => {
    const registry = createPlacementIdRegistry()
    expect(registry.register('a')).toBe(false)
    expect(registry.register('a')).toBe(true)
    // 3つ目以降は知らせない（同じ警告を繰り返さない）
    expect(registry.register('a')).toBe(false)
    registry.unregister('a')
    registry.unregister('a')
    registry.unregister('a')
    // 全部外れたあとに置き直せば、また知らせる
    expect(registry.register('a')).toBe(false)
    expect(registry.register('a')).toBe(true)
    expect(registry.register('b')).toBe(false)
  })
})
