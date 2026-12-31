/**
 * @vitest-environment jsdom
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RoomZoneInfo } from '../../../../../contexts/RoomZoneContext'
import { createRoomZoneTracker } from '../../../../../contexts/roomZoneTracker'
import { useCurrentRoomZone } from '../../../../../hooks/useCurrentRoomZone'
import { useRoomZone } from '../../../../../hooks/useRoomZone'
import type { PlayerMovement } from '../../../../../types/movement'
import { DevRoomZoneProvider } from '../DevRoomZoneProvider'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe('DevRoomZoneProvider', () => {
  let root: Root
  let movementRef: { current: PlayerMovement }
  let latest: RoomZoneInfo | null

  function World() {
    useRoomZone({ id: 'meeting-01', name: '01 Meeting', contains: ({ x }) => x > 10 })
    latest = useCurrentRoomZone()
    return null
  }

  beforeEach(() => {
    vi.useFakeTimers()
    latest = null
    movementRef = {
      current: {
        position: { x: 0, y: 0, z: 0 },
        direction: { x: 0, z: 0 },
        horizontalSpeed: 0,
        verticalSpeed: 0,
        rotation: { yaw: 0, pitch: 0 },
        isGrounded: true,
        isJumping: false,
      },
    }
    root = createRoot(document.createElement('div'))
    act(() =>
      root.render(
        <DevRoomZoneProvider tracker={createRoomZoneTracker()} movementRef={movementRef}>
          <World />
        </DevRoomZoneProvider>,
      ),
    )
  })

  afterEach(() => {
    act(() => root.unmount())
    vi.useRealTimers()
  })

  it('いまの位置から、フレームが進まなくても部屋の出入りを決める', () => {
    act(() => vi.advanceTimersByTime(1000))
    expect(latest).toBeNull()

    // PhysicsPlayer と同じく、同じ ref を書き換える
    movementRef.current.position.x = 20
    act(() => vi.advanceTimersByTime(300))
    expect(latest).toBeNull()
    act(() => vi.advanceTimersByTime(100))
    expect(latest).toEqual({ id: 'meeting-01', name: '01 Meeting' })

    movementRef.current.position.x = 0
    act(() => vi.advanceTimersByTime(400))
    expect(latest).toBeNull()
  })

  it('アンマウントするとタイマーを止める', () => {
    expect(vi.getTimerCount()).toBe(1)
    act(() => root.render(null))
    expect(vi.getTimerCount()).toBe(0)
  })
})
