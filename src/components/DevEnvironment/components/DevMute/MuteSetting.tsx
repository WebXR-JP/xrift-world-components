import { useSyncExternalStore } from 'react'
import {
  toggleButtonStyle,
  toggleDescriptionStyle,
  toggleLabelStyle,
  toggleOptionStyle,
  toggleSliderStyle,
} from '../DevDashboard/styles'
import type { DevMuteStore } from './store'

interface Props {
  store: DevMuteStore
}

/** ダッシュボードの「ミュート」。オンにすると、自分の id が useMutedUserIds() に入る */
export function MuteSetting({ store }: Props) {
  const isMuted = useSyncExternalStore(store.subscribe, store.isMuted, () => false)
  return (
    <div style={toggleOptionStyle}>
      <div style={toggleLabelStyle}>
        <span>ミュート</span>
        <span style={toggleDescriptionStyle}>useMutedUserIds() に自分（localUser.id）を入れる</span>
      </div>
      <button
        type="button"
        style={toggleButtonStyle(isMuted)}
        onClick={store.toggleMuted}
        aria-pressed={isMuted}
        aria-label="ミュート"
      >
        <span style={toggleSliderStyle(isMuted)} />
      </button>
    </div>
  )
}
