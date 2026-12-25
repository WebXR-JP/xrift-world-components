import { DEV_MUTED_KEY } from './constants'

/**
 * DevEnvironment 用の自分のミュートのストア（React 非依存）。
 * 本番ではマイクのオン・オフが渡る。開発中はマイクを使わないので、ダッシュボードで切り替えて見た目を確かめる。
 * ワールドを直してリロードするたびに選び直さなくてよいよう、localStorage に残す
 */
export interface DevMuteStore {
  subscribe: (listener: () => void) => () => void
  isMuted: () => boolean
  toggleMuted: () => void
}

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(DEV_MUTED_KEY) === 'true'
  } catch {
    return false
  }
}

function writeMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(DEV_MUTED_KEY, String(muted))
  } catch {
    // 保存できなくても、開いている間は切り替えられればよい
  }
}

export function createDevMuteStore(): DevMuteStore {
  let muted = readMuted()
  const listeners = new Set<() => void>()

  return {
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    isMuted: () => muted,
    toggleMuted: () => {
      muted = !muted
      writeMuted(muted)
      for (const listener of listeners) listener()
    },
  }
}
