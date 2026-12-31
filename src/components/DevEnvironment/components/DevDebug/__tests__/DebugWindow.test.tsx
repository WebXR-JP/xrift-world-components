/**
 * @vitest-environment jsdom
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRoomZoneTracker } from '../../../../../contexts/roomZoneTracker'
import type { PlayerMovement } from '../../../../../types/movement'
import { DebugWindow } from '../DebugWindow'
import { createDevDebugStore } from '../store'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const MOVEMENT: PlayerMovement = {
  position: { x: 0, y: 0, z: 0 },
  direction: { x: 0, z: 0 },
  horizontalSpeed: 0,
  verticalSpeed: 0,
  rotation: { yaw: 0, pitch: 0 },
  isGrounded: true,
  isJumping: false,
}

describe('DebugWindow', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    window.localStorage.clear()
    container = document.createElement('div')
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
  })

  it('いまいる部屋を「名前 (id)」で出し、ロビーなら「-」にする', () => {
    const store = createDevDebugStore()
    store.toggleVisible()
    const tracker = createRoomZoneTracker()
    tracker.registerZone({ id: 'meeting-01', name: '01 Meeting', contains: () => true })
    act(() =>
      root.render(
        <DebugWindow
          store={store}
          movementRef={{ current: MOVEMENT }}
          avatarHeight={1.6}
          roomZones={tracker}
        />,
      ),
    )
    const rows = () => [...container.querySelectorAll('div')].map((row) => row.textContent)
    expect(rows()).toContain('Room: -')

    act(() => {
      tracker.update(MOVEMENT.position, 0)
      tracker.update(MOVEMENT.position, 300)
    })
    expect(rows()).toContain('Room: 01 Meeting (meeting-01)')
  })
})
