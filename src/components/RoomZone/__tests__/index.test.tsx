import ReactThreeTestRenderer from '@react-three/test-renderer'
import { createRef, type ReactNode, Suspense, use } from 'react'
import type { Group } from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RoomZoneProvider } from '../../../contexts/RoomZoneContext'
import { createRoomZoneTracker, type RoomZoneTracker } from '../../../contexts/roomZoneTracker'
import { RoomZone } from '..'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const { act } = ReactThreeTestRenderer

describe('RoomZone', () => {
  let tracker: RoomZoneTracker
  let now: number

  const create = (children: ReactNode) =>
    ReactThreeTestRenderer.create(
      <RoomZoneProvider value={tracker}>{children}</RoomZoneProvider>,
    )

  /** そこに 0.3 秒居たあとの、いまの部屋の id */
  const zoneIdAt = async (x: number, y: number, z: number) => {
    await act(async () => {
      tracker.update({ x, y, z }, now)
      tracker.update({ x, y, z }, now + 300)
    })
    now += 1000
    return tracker.getCurrentZone()?.id ?? null
  }

  beforeEach(() => {
    tracker = createRoomZoneTracker()
    now = 0
  })

  it('position を中心にした箱の中にいると、その部屋になる', async () => {
    await create(
      <RoomZone id="meeting-01" name="01 Meeting" position={[10, 1.5, 5]} size={[8, 3, 8]} />,
    )
    expect(tracker.getZones()).toEqual([{ id: 'meeting-01', name: '01 Meeting' }])
    expect(await zoneIdAt(10, 0, 5)).toBe('meeting-01')
    expect(await zoneIdAt(13.9, 0, 5)).toBe('meeting-01')
    expect(await zoneIdAt(14.1, 0, 5)).toBeNull()
  })

  it('親と自分の移動・回転・拡大が効く', async () => {
    // 親で x+100・2 倍、自分で 90° 回す。幅 2・奥行き 6 → x 方向に 12m・z 方向に 4m
    await create(
      <group position={[100, 0, 0]} scale={2}>
        <RoomZone id="room" name="Room" rotation={[0, Math.PI / 2, 0]} size={[2, 3, 6]} />
      </group>,
    )
    expect(await zoneIdAt(105.9, 0, 0)).toBe('room')
    expect(await zoneIdAt(106.1, 0, 0)).toBeNull()
    expect(await zoneIdAt(100, 0, 1.9)).toBe('room')
    expect(await zoneIdAt(100, 0, 2.1)).toBeNull()
  })

  it('親を直接動かしても（useFrame など）、動いた先で判定する', async () => {
    const parentRef = createRef<Group>()
    await create(
      <group ref={parentRef}>
        <RoomZone id="elevator" name="Elevator" size={[2, 3, 2]} />
      </group>,
    )
    expect(await zoneIdAt(0, 0, 0)).toBe('elevator')

    parentRef.current?.position.set(0, 20, 0)
    expect(await zoneIdAt(0, 0, 0)).toBeNull()
    expect(await zoneIdAt(0, 20, 0)).toBe('elevator')
  })

  it('位置や大きさを変えても登録し直さず、新しい箱で判定する', async () => {
    const registerZone = vi.spyOn(tracker, 'registerZone')
    const show = (x: number, width: number) => (
      <RoomZoneProvider value={tracker}>
        <RoomZone id="room" name="Room" position={[x, 0, 0]} size={[width, 3, 2]} />
      </RoomZoneProvider>
    )
    const renderer = await ReactThreeTestRenderer.create(show(0, 2))
    expect(await zoneIdAt(12, 0, 0)).toBeNull()

    await renderer.update(show(10, 6))
    expect(await zoneIdAt(12, 0, 0)).toBe('room')
    expect(registerZone).toHaveBeenCalledTimes(1)
  })

  it('ほかの部品の読み込みで Suspense に隠れている間も、部屋から出ない', async () => {
    let finish = () => {}
    const loading = new Promise<void>((resolve) => {
      finish = resolve
    })
    function Model() {
      use(loading)
      return null
    }
    const show = (isLoading: boolean) => (
      <RoomZoneProvider value={tracker}>
        <Suspense fallback={null}>
          <RoomZone id="meeting-01" name="01 Meeting" size={[8, 3, 8]} />
          {isLoading && <Model />}
        </Suspense>
      </RoomZoneProvider>
    )
    const renderer = await ReactThreeTestRenderer.create(show(false))
    expect(await zoneIdAt(0, 0, 0)).toBe('meeting-01')

    await renderer.update(show(true))
    expect(renderer.scene.instance.children[0].visible).toBe(false)
    expect(await zoneIdAt(0, 0, 0)).toBe('meeting-01')
    // 隠れている間も、歩いて出れば外になる
    expect(await zoneIdAt(100, 0, 0)).toBeNull()

    await act(async () => finish())
    expect(await zoneIdAt(0, 0, 0)).toBe('meeting-01')
  })
})
