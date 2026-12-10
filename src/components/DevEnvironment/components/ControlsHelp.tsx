import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

/**
 * 操作方法の案内。本番（xrift-frontend の ControlsHint）と同じ見た目・位置・出し方にする。
 * 入ってから 5 秒出して、1 秒で消える。中身は本番の行のうち、DevEnvironment で使えるものだけ
 * （しゃがみ C と UI 非表示 H は DevEnvironment に無いので出さない）
 */
const DISPLAY_DURATION = 5000
const FADE_DURATION = 1000

// 左下はチャットの表示と重なるので右下に出す（本番と同じ）
const containerStyle: CSSProperties = {
  position: 'absolute',
  bottom: 24,
  right: 24,
  zIndex: 1001,
  transition: `opacity ${FADE_DURATION}ms ease`,
  pointerEvents: 'none',
  userSelect: 'none',
}

const panelStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  padding: '10px 14px',
  borderRadius: 6,
  background: 'rgba(255, 255, 255, 0.15)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  fontSize: 12,
  fontFamily: 'system-ui, sans-serif',
  color: 'rgba(255, 255, 255, 0.85)',
}

const titleStyle: CSSProperties = {
  fontWeight: 600,
  marginBottom: 2,
}

const rowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
}

const keyStyle: CSSProperties = {
  display: 'inline-block',
  minWidth: 40,
  padding: '2px 6px',
  background: 'rgba(255, 255, 255, 0.1)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  borderRadius: 3,
  fontFamily: 'monospace',
  fontSize: 11,
  fontWeight: 'bold',
  textAlign: 'center',
}

const labelStyle: CSSProperties = {
  fontSize: 11,
  color: 'rgba(255, 255, 255, 0.7)',
}

function Row({ keyName, children }: { keyName: string; children: ReactNode }) {
  return (
    <div style={rowStyle}>
      <kbd style={keyStyle}>{keyName}</kbd>
      <span style={labelStyle}>{children}</span>
    </div>
  )
}

export function ControlsHelp() {
  const [fading, setFading] = useState(false)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setFading(true), DISPLAY_DURATION)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!fading) return
    const timer = setTimeout(() => setVisible(false), FADE_DURATION)
    return () => clearTimeout(timer)
  }, [fading])

  if (!visible) return null

  return (
    <div style={{ ...containerStyle, opacity: fading ? 0 : 1 }}>
      <div style={panelStyle}>
        <div style={titleStyle}>操作方法</div>
        <Row keyName="WASD">移動</Row>
        <Row keyName="Space">ジャンプ</Row>
        <Row keyName="Click">インタラクト</Row>
      </div>
    </div>
  )
}
