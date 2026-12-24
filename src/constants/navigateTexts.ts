import type { Language } from '../contexts/LanguageContext'

interface Texts {
  /** 部屋（インスタンス）に移動するときの確認 */
  toInstance: (instanceName: string) => string
  /** ワールドに移動するときの確認 */
  toWorld: string
  confirm: string
  cancel: string
}

/** 別の部屋・ワールドへ移動する前の確認モーダルの文（Portal と useInstance で使う） */
export const NAVIGATE_TEXTS: Record<Language, Texts> = {
  ja: {
    toInstance: (instanceName) => `「${instanceName}」に移動しますか？`,
    toWorld: 'このワールドに移動しますか？',
    confirm: '移動する',
    cancel: 'キャンセル',
  },
  en: {
    toInstance: (instanceName) => `Go to "${instanceName}"?`,
    toWorld: 'Go to this world?',
    confirm: 'Go',
    cancel: 'Cancel',
  },
  ko: {
    toInstance: (instanceName) => `"${instanceName}"(으)로 이동하시겠습니까?`,
    toWorld: '이 월드로 이동하시겠습니까?',
    confirm: '이동',
    cancel: '취소',
  },
}
