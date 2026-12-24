import type { CSSProperties } from 'react'
import { headerStyle, modalStyle } from '../DevDialogs/styles'

/**
 * 本番（xrift-frontend の ModeSwitcher・InstanceDashboard・SideNavigation・DebugSettings）の見た目に合わせたスタイル。
 * world-components は CSS を配らないのでインラインで持つ
 */

/** 右上のボタンの並び（本番の ModeSwitcher） */
export const menuContainerStyle: CSSProperties = {
  position: 'absolute',
  top: 20,
  right: 20,
  zIndex: 999,
  display: 'flex',
  gap: 8,
  alignItems: 'center',
}

/** ☰ ボタン（本番の Button variant="portal" ＋ ModeSwitcher の .button） */
export const menuButtonStyle: CSSProperties = {
  position: 'relative',
  width: 48,
  height: 40,
  padding: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.4) 0%, rgba(192, 132, 252, 0.4) 100%)',
  border: '2px solid rgba(192, 132, 252, 0.5)',
  borderRadius: 12,
  color: 'white',
  fontSize: '1.2rem',
  fontWeight: 700,
  cursor: 'pointer',
  userSelect: 'none',
}

/** ボタンの右下の「Esc」（本番の KeyHint ＋ .escKeyHint） */
export const escKeyHintStyle: CSSProperties = {
  position: 'absolute',
  right: 2,
  bottom: 1,
  fontSize: '0.5rem',
  fontWeight: 700,
  lineHeight: 1,
  color: 'rgba(255, 255, 255, 0.7)',
  pointerEvents: 'none',
}

/** ダッシュボードのモーダル（本番の Modal size="large" fullScreen。画面いっぱいに広げ、余白は中で取る） */
export const dashboardModalStyle: CSSProperties = {
  ...modalStyle,
  width: 'calc(100% - 16px)',
  height: 'calc(100% - 16px)',
  maxWidth: 1200,
  overflow: 'hidden',
  padding: 0,
  gap: 0,
  outline: 'none',
}

/** fullScreen のときのヘッダー（本番の .modalFullScreen .header） */
export const dashboardHeaderStyle: CSSProperties = {
  ...headerStyle,
  margin: 0,
  padding: '16px 32px',
}

/** 横に並ばない幅（スマホ）では、中身をタブの下に折り返す */
export const dashboardContainerStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignContent: 'flex-start',
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  paddingLeft: 32,
}

export const sidebarStyle: CSSProperties = {
  width: 200,
  flexShrink: 0,
  alignSelf: 'flex-start',
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  // 本番は sticky の top: 1.5rem で上を空けている
  paddingTop: 24,
}

export const activeNavItemStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '12px 16px',
  background: 'rgba(74, 158, 255, 0.2)',
  border: '2px solid rgba(74, 158, 255, 0.5)',
  borderRadius: 12,
  color: 'white',
  fontSize: '1rem',
  fontWeight: 500,
  boxSizing: 'border-box',
}

export const navIconStyle: CSSProperties = {
  fontSize: '1.25rem',
}

export const contentAreaStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
  flex: '1 1 320px',
  minWidth: 0,
  padding: '24px 32px',
}

/** 本番の DebugSettings */
export const sectionTitleStyle: CSSProperties = {
  fontSize: '1.125rem',
  fontWeight: 600,
  margin: '0 0 12px',
  color: 'white',
}

export const toggleOptionStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: 16,
  background: 'rgba(255, 255, 255, 0.05)',
  borderRadius: 8,
}

export const toggleLabelStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  color: 'white',
}

export const toggleDescriptionStyle: CSSProperties = {
  fontSize: '0.875rem',
  color: 'rgba(255, 255, 255, 0.6)',
}

export function toggleButtonStyle(active: boolean): CSSProperties {
  return {
    position: 'relative',
    width: 48,
    height: 24,
    padding: 0,
    background: active ? '#4a9eff' : 'rgba(255, 255, 255, 0.2)',
    border: 'none',
    borderRadius: 12,
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    flexShrink: 0,
  }
}

export function toggleSliderStyle(active: boolean): CSSProperties {
  return {
    position: 'absolute',
    top: 2,
    left: 2,
    width: 20,
    height: 20,
    background: 'white',
    borderRadius: '50%',
    transition: 'transform 0.2s',
    transform: active ? 'translateX(24px)' : 'none',
  }
}
