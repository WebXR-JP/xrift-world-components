import type { CSSProperties } from 'react'
import { toggleOptionStyle } from '../DevDashboard/styles'

/** スマホの幅では、ボタンを説明の下に折り返す */
export const languageOptionStyle: CSSProperties = {
  ...toggleOptionStyle,
  flexWrap: 'wrap',
  gap: 12,
}

export const languageButtonsStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
}

/** 選んでいるものは、ダッシュボードの左のタブ（activeNavItemStyle）と同じ色にする */
export function languageButtonStyle(active: boolean): CSSProperties {
  return {
    padding: '8px 16px',
    background: active ? 'rgba(74, 158, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
    border: `2px solid ${active ? 'rgba(74, 158, 255, 0.5)' : 'rgba(255, 255, 255, 0.2)'}`,
    borderRadius: 8,
    color: 'white',
    fontSize: '0.875rem',
    fontWeight: 500,
    cursor: 'pointer',
  }
}
