import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { DEV_OVERLAY_ATTRIBUTE } from '../../utils'
import { closeButtonStyle, overlayStyle, titleStyle } from '../DevDialogs/styles'
import type { DevDebugStore } from '../DevDebug/store'
import { LanguageSetting } from '../DevLanguage/LanguageSetting'
import type { DevLanguageStore } from '../DevLanguage/store'
import { MuteSetting } from '../DevMute/MuteSetting'
import type { DevMuteStore } from '../DevMute/store'
import {
  activeNavItemStyle,
  contentAreaStyle,
  dashboardContainerStyle,
  dashboardHeaderStyle,
  dashboardModalStyle,
  escKeyHintStyle,
  menuContainerStyle,
  menuButtonStyle,
  navIconStyle,
  sectionTitleStyle,
  sidebarStyle,
  toggleButtonStyle,
  toggleDescriptionStyle,
  toggleLabelStyle,
  toggleOptionStyle,
  toggleSliderStyle,
} from './styles'

/** クリックがクロスヘアのインタラクト・ポインターロックの取り直し（window / document）に届かないようにする */
const stopPropagation = (event: MouseEvent) => event.stopPropagation()
const overlayAttributes = { [DEV_OVERLAY_ATTRIBUTE]: '' }

interface MenuButtonProps {
  onOpen: () => void
  /** キーボードがある端末だけ、右下に「Esc」を小さく出す（本番と同じ） */
  showKeyHint: boolean
}

/** ☰ ボタン（本番の ModeSwitcher のダッシュボードのボタン）。並べる場所は TopRightButtons */
export function DashboardMenuButton({ onOpen, showKeyHint }: MenuButtonProps) {
  const handleClick = useCallback(
    (event: MouseEvent) => {
      event.stopPropagation()
      onOpen()
    },
    [onOpen],
  )
  return (
    <button
        type="button"
        style={menuButtonStyle}
        onMouseDown={stopPropagation}
        onClick={handleClick}
        title="ダッシュボード (Esc)"
      >
        ☰{showKeyHint && <span style={escKeyHintStyle}>Esc</span>}
    </button>
  )
}

interface EscapeProps {
  isOpen: boolean
  /** 確認・文字入力の画面が出ている・VR 中など、Esc で開いてはいけないとき false */
  canOpen: () => boolean
  onOpen: () => void
}

/**
 * Esc でダッシュボードを開く（本番の ModeSwitcher と同じ）。
 * ほかの画面が先に処理した Esc（defaultPrevented）と、入力欄の中の Esc では開かない。
 * マウスロック中の 1 回目の Esc はブラウザがロックの解除に使うので、歩いている最中は 2 回目で開く
 */
/** 右上のボタンの並び（本番の ModeSwitcher と同じく、左から VR・☰） */
export function TopRightButtons({ children }: { children: ReactNode }) {
  return <div style={menuContainerStyle}>{children}</div>
}

export function useOpenDashboardByEscape({ isOpen, canOpen, onOpen }: EscapeProps) {
  useEffect(() => {
    if (isOpen) return
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      )
        return
      if (!canOpen()) return
      event.preventDefault()
      onOpen()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, canOpen, onOpen])
}

interface DashboardProps {
  isOpen: boolean
  onClose: () => void
  debugStore: DevDebugStore
  languageStore: DevLanguageStore
  muteStore: DevMuteStore
}

/**
 * ダッシュボード（本番の InstanceDashboard の見た目）。DevEnvironment にある設定は言語・ミュート・開発向けだけなので、
 * タブは「設定」の 1 つだけ出す。Esc・× ・外側のクリックで閉じる
 */
export function DevDashboard({
  isOpen,
  onClose,
  debugStore,
  languageStore,
  muteStore,
}: DashboardProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  const isDebugVisible = useSyncExternalStore(
    debugStore.subscribe,
    debugStore.isVisible,
    () => false,
  )

  // 開いたらモーダルにフォーカスを移す。後ろの WASD などで歩かないように（DEV_OVERLAY_ATTRIBUTE の中のキーは歩く操作に使わない）
  useEffect(() => {
    if (!isOpen) return
    document.exitPointerLock?.()
    modalRef.current?.focus()
  }, [isOpen])

  const handleOverlayClick = useCallback(
    (event: MouseEvent) => {
      event.stopPropagation()
      if (event.target === event.currentTarget) onClose()
    },
    [onClose],
  )
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onClose()
    },
    [onClose],
  )
  const handleToggleDebug = useCallback(() => debugStore.toggleVisible(), [debugStore])

  if (!isOpen) return null
  return (
    <div
      {...overlayAttributes}
      style={overlayStyle}
      onMouseDown={stopPropagation}
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        style={dashboardModalStyle}
        role="dialog"
        aria-modal="true"
        aria-label="ダッシュボード"
      >
        <div style={dashboardHeaderStyle}>
          <h2 style={titleStyle}>ダッシュボード</h2>
          <button type="button" style={closeButtonStyle} onClick={onClose} aria-label="閉じる">
            ×
          </button>
        </div>
        <div style={dashboardContainerStyle}>
          <nav style={sidebarStyle}>
            <div style={activeNavItemStyle}>
              <span style={navIconStyle}>⚙️</span>
              <span>設定</span>
            </div>
          </nav>
          <div style={contentAreaStyle}>
            <section>
              <h3 style={sectionTitleStyle}>表示</h3>
              <LanguageSetting store={languageStore} />
            </section>
            <section>
              <h3 style={sectionTitleStyle}>マイク</h3>
              <MuteSetting store={muteStore} />
            </section>
            <section>
              <h3 style={sectionTitleStyle}>開発向け設定</h3>
              <div style={toggleOptionStyle}>
                <div style={toggleLabelStyle}>
                  <span>デバッグウィンドウ</span>
                  <span style={toggleDescriptionStyle}>FPSやプレイヤー位置などの情報を表示</span>
                </div>
                <button
                  type="button"
                  style={toggleButtonStyle(isDebugVisible)}
                  onClick={handleToggleDebug}
                  aria-pressed={isDebugVisible}
                  aria-label="デバッグウィンドウ"
                >
                  <span style={toggleSliderStyle(isDebugVisible)} />
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
