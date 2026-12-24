import type { Language } from '../../contexts/LanguageContext'

interface Texts {
  start: string
  stop: string
  /** 共有していないときに、スクリーンの真ん中に出す案内 */
  guide: string
  /** ボイスチャットにつながっていないときの案内 */
  disconnected: string
}

export const TEXTS: Record<Language, Texts> = {
  ja: {
    start: '画面共有を開始',
    stop: '画面共有を停止',
    guide: 'クリックして画面共有',
    disconnected: '音声通話に接続できていません',
  },
  en: {
    start: 'Start sharing',
    stop: 'Stop sharing',
    guide: 'Click to share your screen',
    disconnected: 'Not connected to voice chat',
  },
  ko: {
    start: '화면 공유 시작',
    stop: '화면 공유 중지',
    guide: '클릭하여 화면 공유',
    disconnected: '음성 채팅에 연결되지 않았습니다',
  },
}
