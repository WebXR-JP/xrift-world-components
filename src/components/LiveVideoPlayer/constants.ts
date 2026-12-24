import type { Language } from '../../contexts/LanguageContext'

interface Texts {
  /** URL が無いときに画面に出す案内 */
  enterUrl: string
  /** URL の入力欄に出す案内 */
  urlPlaceholder: string
  retrying: string
}

export const TEXTS: Record<Language, Texts> = {
  ja: {
    enterUrl: 'ライブ配信のURLを入力',
    urlPlaceholder: 'ライブストリームのURLを入力',
    retrying: '再接続中...',
  },
  en: {
    enterUrl: 'Enter a live stream URL',
    urlPlaceholder: 'Enter a live stream URL',
    retrying: 'Reconnecting...',
  },
  ko: {
    enterUrl: '라이브 방송 URL 입력',
    urlPlaceholder: '라이브 방송 URL 입력',
    retrying: '다시 연결하는 중...',
  },
}
