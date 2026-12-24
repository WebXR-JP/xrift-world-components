import type { Language } from '../../contexts/LanguageContext'
import { type Colors, type Labels, type LogEntry } from './types'

export const DEFAULT_STATE_NAMESPACE = 'entry-log'

export const DEFAULT_MAX_ENTRIES = 10

export const DEFAULT_DISPLAY_NAME_FALLBACK = 'Unknown'

export const TITLE: Record<Language, string> = {
  ja: '入退室ログ',
  en: 'Join and leave log',
  ko: '입장·퇴장 기록',
}

export const DEFAULT_LABELS: Record<Language, Labels> = {
  ja: { join: '入室', leave: '退室' },
  en: { join: 'Joined', leave: 'Left' },
  ko: { join: '입장', leave: '퇴장' },
}

export const DEFAULT_COLORS: Colors = {
  join: '#4CAF50',
  leave: '#F44336',
  background: '#1a1a2e',
  text: '#ffffff',
}

/** useInstanceState / useState の初期値（参照同一性を保証） */
export const DEFAULT_LOGS: LogEntry[] = []
