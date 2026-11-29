import type { ItemLoadErrorCode } from '../../contexts/ItemLoaderContext'

/** remoteEntry.js の URL から、アイテムが相対パスで読むアセットの基準（末尾 / 付き）を作る */
export function baseUrlFromSceneUrl(sceneUrl: string): string {
  const index = sceneUrl.lastIndexOf('/')
  return index === -1 ? '/' : sceneUrl.substring(0, index + 1)
}

/**
 * 仮の箱に出す短い説明（英数字のみ。どの端末にもある既定のフォントで描くので、日本語は避ける）
 */
export function placeholderLabel(status: 'loading' | 'error', code?: ItemLoadErrorCode): string {
  if (status === 'loading') return 'Item: loading...'
  switch (code) {
    case 'NOT_DECLARED':
      return 'Item: not declared in xrift.json'
    case 'LOGIN_REQUIRED':
      return 'Item: run `xrift login`'
    case 'FORBIDDEN':
      return 'Item: no permission'
    case 'NOT_FOUND':
      return 'Item: not found'
    case 'NOT_AVAILABLE':
      return 'Item: loader not available'
    case 'UNSUPPORTED_RENDERER':
      return 'Item: not supported on this renderer'
    default:
      return 'Item: failed to load'
  }
}

/**
 * いま画面にある配置の id を数える（重複の検出用）
 *
 * 同じ id を2つ書くと、アイテムが共有状態のキーに使ったときに2つが連動した1つのように
 * 振る舞う。自動で振り直すとクライアントごとにずれるので、名前は変えずに開発者へ知らせるだけにする
 */
export function createPlacementIdRegistry() {
  const counts = new Map<string, number>()
  const warned = new Set<string>()
  return {
    /** 登録して、重複していれば true（最初の1回だけ） */
    register(id: string): boolean {
      const next = (counts.get(id) ?? 0) + 1
      counts.set(id, next)
      if (next < 2 || warned.has(id)) return false
      warned.add(id)
      return true
    },
    unregister(id: string): void {
      const next = (counts.get(id) ?? 0) - 1
      if (next <= 0) {
        counts.delete(id)
        warned.delete(id)
      } else {
        counts.set(id, next)
      }
    },
  }
}

/** 仮の箱の名札を描くキャンバスと、ワールドでの板の大きさ */
export interface PlaceholderLabelLayout {
  canvasWidth: number
  canvasHeight: number
  /** 板の幅（m） */
  width: number
  /** 板の高さ（m） */
  height: number
}

/** 文字の上下に取る余白（文字の大きさに対する比） */
const LABEL_LINE_HEIGHT = 1.4
/** 文字の左右に取る余白（文字の大きさに対する比） */
const LABEL_PADDING_X = 0.35

/**
 * 名札のキャンバスの大きさと、ワールドでの板の大きさを決める
 *
 * @param textWidthPx キャンバスで測った文字列の幅（px）
 * @param fontPx キャンバスに描く文字の大きさ（px）
 * @param fontSize ワールドでの文字の大きさ（m）
 */
export function placeholderLabelLayout(
  textWidthPx: number,
  fontPx: number,
  fontSize: number,
): PlaceholderLabelLayout {
  const canvasWidth = Math.ceil(textWidthPx + fontPx * LABEL_PADDING_X * 2)
  const canvasHeight = Math.ceil(fontPx * LABEL_LINE_HEIGHT)
  const metersPerPx = fontSize / fontPx
  return {
    canvasWidth,
    canvasHeight,
    width: canvasWidth * metersPerPx,
    height: canvasHeight * metersPerPx,
  }
}
