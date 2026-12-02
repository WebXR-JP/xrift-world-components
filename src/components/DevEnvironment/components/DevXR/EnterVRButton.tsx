import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import type { XRStore } from '@react-three/xr'
import { canUseDevXREmulator, injectDevXREmulator } from './emulator'

interface Props {
  store: XRStore
}

// 本番（xrift-frontend の ModeSwitcher の VR ボタン。Button variant="portal" ＋ .vrButton）に合わせる。
// 置き場所は右上のボタンの並び（DevEnvironment が ☰ と一緒に並べる）
const buttonStyle: React.CSSProperties = {
  height: 40,
  padding: '0 12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.4) 0%, rgba(192, 132, 252, 0.4) 100%)',
  border: '2px solid rgba(192, 132, 252, 0.5)',
  borderRadius: 12,
  color: '#fff',
  font: '700 0.85rem/1 system-ui, sans-serif',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  userSelect: 'none',
}

/** 本番と同じく、狭い画面では文字を出さず 🥽 だけにする */
const WIDE_SCREEN_QUERY = '(min-width: 768px)'

function subscribeWideScreen(listener: () => void): () => void {
  const query = window.matchMedia(WIDE_SCREEN_QUERY)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

function getWideScreenSnapshot(): boolean {
  return window.matchMedia(WIDE_SCREEN_QUERY).matches
}

/**
 * VR に入る／出るボタン。VR に入れないブラウザでは出さない。
 * localhost では、ヘッドセットが無ければ押したときにエミュレーター（Meta Quest 3 相当）を入れるので、PC でも押せる
 */
export function EnterVRButton({ store }: Props) {
  const [supported, setSupported] = useState(false)
  const isInVR = useSyncExternalStore(
    store.subscribe,
    () => store.getState().session != null,
    () => false,
  )
  const isWideScreen = useSyncExternalStore(subscribeWideScreen, getWideScreenSnapshot, () => true)

  useEffect(() => {
    // ヘッドセットが無くても、エミュレーターを入れられるページ（localhost）なら出す
    if (canUseDevXREmulator()) {
      setSupported(true)
      return
    }
    let cancelled = false
    navigator.xr
      ?.isSessionSupported('immersive-vr')
      .catch(() => false)
      .then((ok) => {
        if (!cancelled) setSupported(ok === true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleClick = useCallback((event: React.MouseEvent) => {
    // 押したクリックが、マウスロックの開始（document の click）に届かないようにする
    event.stopPropagation()
    const session = store.getState().session
    if (session) {
      void session.end()
      return
    }
    // ヘッドセットが無ければ、押したときに初めてエミュレーターを入れる
    injectDevXREmulator()
      .then(() => store.enterVR())
      .catch((error: unknown) => {
        console.error('[DevEnvironment] VR に入れませんでした', error)
      })
  }, [store])

  // 押したクリックが、画面中央のクロスヘアのインタラクト（window の mousedown）にも届かないようにする
  const handleMouseDown = useCallback((event: React.MouseEvent) => {
    event.stopPropagation()
  }, [])

  if (!supported) return null
  return (
    <button
      type="button"
      style={buttonStyle}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      title={isInVR ? 'VR を終了' : 'VR'}
    >
      🥽{isWideScreen && <span>{isInVR ? 'Exit VR' : 'Enter VR'}</span>}
    </button>
  )
}
