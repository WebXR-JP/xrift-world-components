import { useEffect, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, RefObject } from 'react'
import type { RoomZoneContextValue } from '../../../../contexts/RoomZoneContext'
import type { PlayerMovement } from '../../../../types/movement'
import type { DevDebugStore } from './store'

interface Props {
  store: DevDebugStore
  movementRef: RefObject<PlayerMovement>
  avatarHeight: number
  roomZones: RoomZoneContextValue
}

// 本番のデバッグウィンドウと同じく、画面の左に上下の真ん中で出す
const panelStyle: CSSProperties = {
  position: 'absolute',
  top: '50%',
  left: 20,
  transform: 'translateY(-50%)',
  maxWidth: 400,
  padding: 10,
  background: 'rgba(0, 0, 0, 0.7)',
  color: '#fff',
  borderRadius: 4,
  font: '12px/1.6 monospace',
  pointerEvents: 'none',
  userSelect: 'none',
  zIndex: 1000,
}

const titleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: 14,
}

const sectionStyle: CSSProperties = {
  paddingBottom: 8,
  marginBottom: 8,
  borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
}

const sectionTitleStyle: CSSProperties = {
  fontWeight: 'bold',
  color: '#00ff00',
  fontSize: 13,
}

/** 本番のデバッグウィンドウと同じく、移動の状態は約 60fps で読み直す */
const MOVEMENT_POLL_MS = 16

/** 本番のデバッグウィンドウと同じ中身（共有時計はサーバーが無いので出さない）＋ワールドを作るときに使う位置と部屋 */
function DebugPanel({ store, movementRef, avatarHeight, roomZones }: Props) {
  const stats = useSyncExternalStore(store.subscribe, store.getStats, store.getStats)
  const zone = useSyncExternalStore(
    roomZones.subscribe,
    roomZones.getCurrentZone,
    roomZones.getCurrentZone,
  )
  const [movement, setMovement] = useState<PlayerMovement>(() => ({ ...movementRef.current }))
  const [fps, setFps] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setMovement({ ...movementRef.current })
    }, MOVEMENT_POLL_MS)
    return () => clearInterval(interval)
  }, [movementRef])

  useEffect(() => {
    let frames = 0
    let last = performance.now()
    let id = 0
    const tick = () => {
      frames++
      const now = performance.now()
      if (now - last >= 1000) {
        setFps(Math.round((frames * 1000) / (now - last)))
        frames = 0
        last = now
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [])

  const { position, direction, rotation } = movement
  const isMoving = direction.x !== 0 || direction.z !== 0

  return (
    <div style={panelStyle}>
      <h3 style={titleStyle}>Debug Info</h3>
      <div style={sectionStyle}>
        <div style={sectionTitleStyle}>Performance</div>
        <div>FPS: {fps}</div>
        <div>Geometries: {stats.geometries}</div>
        <div>Textures: {stats.textures}</div>
        <div>Texture VRAM: {stats.textureMemoryMB.toFixed(1)} MB</div>
        <div>Geometry VRAM: {stats.geometryMemoryMB.toFixed(1)} MB</div>
        <div>Total VRAM: {(stats.textureMemoryMB + stats.geometryMemoryMB).toFixed(1)} MB</div>
      </div>
      <div style={sectionStyle}>
        <div style={sectionTitleStyle}>Avatar</div>
        <div>Height: {avatarHeight.toFixed(3)} m</div>
      </div>
      <div>
        <div style={sectionTitleStyle}>Local Movement</div>
        <div>
          Position: x={position.x.toFixed(2)}, y={position.y.toFixed(2)}, z={position.z.toFixed(2)}
        </div>
        <div>Room: {zone ? `${zone.name} (${zone.id})` : '-'}</div>
        <div>
          Direction: x={direction.x.toFixed(2)}, z={direction.z.toFixed(2)}
        </div>
        <div>
          Speed: h={movement.horizontalSpeed.toFixed(2)}, v={movement.verticalSpeed.toFixed(2)}
        </div>
        <div>Moving: {isMoving ? 'Yes' : 'No'}</div>
        <div>Jumping: {movement.isJumping ? 'Yes' : 'No'}</div>
        <div>Grounded: {movement.isGrounded ? 'Yes' : 'No'}</div>
        <div>
          Rotation: yaw={rotation.yaw.toFixed(3)}, pitch={rotation.pitch.toFixed(3)}
        </div>
      </div>
    </div>
  )
}

/**
 * デバッグウィンドウ。表示はダッシュボードの「設定 → 開発向け設定」で切り替える（本番と同じ）。
 * VR 中は画面の DOM が見えないので、呼び出し側で出さない
 */
export function DebugWindow({ store, movementRef, avatarHeight, roomZones }: Props) {
  const visible = useSyncExternalStore(store.subscribe, store.isVisible, () => false)
  if (!visible) return null
  return (
    <DebugPanel
      store={store}
      movementRef={movementRef}
      avatarHeight={avatarHeight}
      roomZones={roomZones}
    />
  )
}
