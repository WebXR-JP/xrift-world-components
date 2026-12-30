/**
 * @vitest-environment jsdom
 */
import { createRef } from 'react'
import { Physics } from '@react-three/rapier'
import ReactThreeTestRenderer from '@react-three/test-renderer'
import { XR, createXRStore } from '@react-three/xr'
import { Quaternion } from 'three'
import type { Group } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Grabbable } from '../../../Grabbable'
import {
  GrabbableProvider,
  type GrabResultTransform,
} from '../../../../contexts/GrabbableContext'
import type { SeatControlInput } from '../../../../contexts/SeatContext'
import type { PlayerMovement } from '../../../../types/movement'
import { JUMP_VELOCITY } from '../../constants'
import { useOpenDashboardByEscape } from '../DevDashboard'
import { createDevSeatStore } from '../DevSeat/store'
import { createDevTeleportStore } from '../DevTeleport/store'
import { GrabSystem } from '../GrabSystem'
import { createDevGrabStore } from '../GrabSystem/store'
import { PhysicsPlayer } from '../PhysicsPlayer'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const { act } = ReactThreeTestRenderer

const SPAWN_POSITION: [number, number, number] = [0, 1.6, 0]
/** 掴める物の置き場所（プレイヤーの正面） */
const MIC_TRANSFORM = {
  position: { x: 0, y: 1.6, z: -2 },
  rotation: { x: 0, y: 0, z: 0 },
}
const NO_INPUT = { moveX: 0, moveY: 0, jump: false }
const CAN_AIM = () => true
const CAN_OPEN = () => true

/** PC で押したキーと同じく、フォーカスのある要素（何も選んでいなければ body）へ送る */
function press(type: 'keydown' | 'keyup', code: string, key: string): KeyboardEvent {
  const event = new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true })
  // window に直接送ると、同じ要素に登録した順で届くだけになり、横取りの不具合が再現しない
  document.body.dispatchEvent(event)
  return event
}

function DashboardShortcut({ onOpen }: { onOpen: () => void }) {
  useOpenDashboardByEscape({ isOpen: false, canOpen: CAN_OPEN, onOpen })
  return null
}

type Renderer = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>

describe('PhysicsPlayer のキー操作', () => {
  let renderer: Renderer
  let grabStore: ReturnType<typeof createDevGrabStore>
  let seatStore: ReturnType<typeof createDevSeatStore>
  let movementRef: { current: PlayerMovement }
  let onMove: ReturnType<typeof vi.fn<(transform: GrabResultTransform) => void>>
  let onOpenDashboard: ReturnType<typeof vi.fn<() => void>>
  /** ワールド作者が window に足したキー操作 */
  let worldListener: ReturnType<typeof vi.fn<(event: KeyboardEvent) => void>>

  // advanceFrames(n) は useFrame ごとに n 回ずつ続けて呼ぶ（物理だけ先に n 回進む）ので、1 フレームずつ進める
  const advance = (frames: number) =>
    act(async () => {
      for (let i = 0; i < frames; i++) await renderer.advanceFrames(1, 1 / 60)
    })

  beforeEach(async () => {
    grabStore = createDevGrabStore()
    seatStore = createDevSeatStore()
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
    onMove = vi.fn<(transform: GrabResultTransform) => void>()
    onOpenDashboard = vi.fn<() => void>()
    worldListener = vi.fn<(event: KeyboardEvent) => void>()

    // 掴めるのはポインターロック中だけ。jsdom には無いので、ロックしている状態にする
    Object.defineProperty(document, 'pointerLockElement', {
      value: document.body,
      configurable: true,
    })

    renderer = await ReactThreeTestRenderer.create(
      <XR store={createXRStore({ emulate: false, offerSession: false })}>
        <Physics gravity={[0, 0, 0]} timeStep={1 / 60}>
          <GrabbableProvider implementation={grabStore.contextValue}>
            <PhysicsPlayer
              moveSpeed={5}
              spawnPosition={SPAWN_POSITION}
              respawnThreshold={-10}
              allowInfiniteJump
              movementRef={movementRef}
              seatStore={seatStore}
              teleportStore={createDevTeleportStore()}
              vrInputRef={{ current: { ...NO_INPUT } }}
              touchInputRef={{ current: { ...NO_INPUT } }}
              xrOriginRef={createRef<Group>()}
            />
            <GrabSystem store={grabStore} canAim={CAN_AIM} />
            <DashboardShortcut onOpen={onOpenDashboard} />
            <Grabbable id="mic" transform={MIC_TRANSFORM} onMove={onMove}>
              <mesh>
                <boxGeometry args={[0.5, 0.5, 0.5]} />
              </mesh>
            </Grabbable>
          </GrabbableProvider>
        </Physics>
      </XR>,
    )
    window.addEventListener('keydown', worldListener)
    window.addEventListener('keyup', worldListener)
    // Rapier の読み込みを待ってから始める
    await vi.waitFor(
      async () => {
        await advance(1)
        expect(movementRef.current.position.y).not.toBe(0)
      },
      { timeout: 5000 },
    )
  })

  afterEach(async () => {
    window.removeEventListener('keydown', worldListener)
    window.removeEventListener('keyup', worldListener)
    await act(async () => renderer.unmount())
    Reflect.deleteProperty(document, 'pointerLockElement')
  })

  it('G で狙っている物を掴み、もう一度 G で置く', async () => {
    grabStore.setHovered('mic')

    await act(async () => press('keydown', 'KeyG', 'g'))
    expect(grabStore.getState().grabbedId).toBe('mic')
    await act(async () => press('keyup', 'KeyG', 'g'))
    await advance(1)
    expect(onMove).not.toHaveBeenCalled()

    await act(async () => press('keydown', 'KeyG', 'g'))
    expect(grabStore.getState().phase).toBe('idle')
    expect(onMove).toHaveBeenCalledTimes(1)
  })

  it('歩く操作に使わないキーは、ワールドが足したキー操作に届く', () => {
    const down = press('keydown', 'KeyR', 'r')
    const up = press('keyup', 'KeyR', 'r')

    expect(worldListener.mock.calls).toEqual([[down], [up]])
    expect(down.defaultPrevented).toBe(false)
    expect(up.defaultPrevented).toBe(false)
  })

  it('W を押している間だけ前へ歩く', async () => {
    press('keydown', 'KeyW', 'w')
    await advance(10)
    expect(movementRef.current.horizontalSpeed).toBeCloseTo(5)
    expect(movementRef.current.position.z).toBeLessThan(-0.5)

    press('keyup', 'KeyW', 'w')
    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBe(0)
  })

  it('W を押したまま Shift を押し、W を先に離しても止まる', async () => {
    press('keydown', 'KeyW', 'w')
    press('keydown', 'ShiftLeft', 'Shift')
    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBeCloseTo(5)

    // Shift を押している間は、離したときの key が大文字になる
    press('keyup', 'KeyW', 'W')
    press('keyup', 'ShiftLeft', 'Shift')
    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBe(0)
  })

  it('W を押したまま入力欄へ移り、そこで離しても止まる', async () => {
    const input = document.body.appendChild(document.createElement('input'))
    press('keydown', 'KeyW', 'w')
    input.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true }))
    input.remove()

    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBe(0)
  })

  it.each([
    ['別のウィンドウへ切り替えた', () => window.dispatchEvent(new Event('blur'))],
    ['タブを切り替えた', () => document.dispatchEvent(new Event('visibilitychange'))],
  ])('W を押したまま%sら止まり、戻って押し直せばまた歩く', async (_, leave) => {
    press('keydown', 'KeyW', 'w')
    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBeCloseTo(5)

    // 離れている間に離した W の keyup は届かない
    leave()
    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBe(0)

    press('keydown', 'KeyW', 'w')
    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBeCloseTo(5)
  })

  it('W を押したまま Cmd を押し、Cmd を離したら止まる（Mac は Cmd の間に離した W の keyup が届かない）', async () => {
    press('keydown', 'KeyW', 'w')
    press('keydown', 'MetaLeft', 'Meta')
    press('keyup', 'MetaLeft', 'Meta')

    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBe(0)
  })

  it('Cmd を離しても、押したままの Shift は離した扱いにしない（Shift は Cmd の間も keyup が届く）', async () => {
    const onControlInput = vi.fn<(input: SeatControlInput) => void>()
    seatStore.contextValue.registerSeat('driver', {
      getSeatSurface: () => ({ position: { x: 3, y: 0.5, z: 0 }, quaternion: new Quaternion() }),
      getExitPosition: () => ({ x: 4, y: 0, z: 0 }),
      onControlInput,
    })
    seatStore.sit('driver')
    press('keydown', 'KeyW', 'w')
    press('keydown', 'ShiftLeft', 'Shift')
    await advance(1)
    expect(onControlInput.mock.lastCall?.[0]).toMatchObject({ forward: 1, buttons: { secondary: true } })

    press('keydown', 'MetaLeft', 'Meta')
    press('keyup', 'MetaLeft', 'Meta')
    await advance(1)
    expect(onControlInput.mock.lastCall?.[0].forward).toBeCloseTo(0)
    expect(onControlInput.mock.lastCall?.[0].buttons.secondary).toBe(true)
  })

  it('code が届かないキーボードでも、押している間だけ歩く', async () => {
    press('keydown', '', 'w')
    press('keydown', '', 'd')
    press('keyup', '', 'w')
    await advance(1)
    expect(movementRef.current.direction.x).toBeCloseTo(1)
    expect(movementRef.current.direction.z).toBeCloseTo(0)

    press('keyup', '', 'd')
    await advance(1)
    expect(movementRef.current.horizontalSpeed).toBe(0)
  })

  it('Space で跳ぶ', async () => {
    press('keydown', 'Space', ' ')
    await advance(1)
    expect(movementRef.current.verticalSpeed).toBe(JUMP_VELOCITY)
  })

  it('座っているときは Space で座席から降りる', async () => {
    seatStore.contextValue.registerSeat('chair', {
      getSeatSurface: () => ({ position: { x: 3, y: 0.5, z: 0 }, quaternion: new Quaternion() }),
      getExitPosition: () => ({ x: 4, y: 0, z: 0 }),
    })
    seatStore.sit('chair')
    await advance(2)
    expect(seatStore.getSeatId()).toBe('chair')
    expect(movementRef.current.position.x).toBeCloseTo(3)

    press('keydown', 'Space', ' ')
    await advance(1)
    expect(seatStore.getSeatId()).toBeNull()
    press('keyup', 'Space', ' ')
    await advance(1)
    expect(movementRef.current.position.x).toBeCloseTo(4)
  })

  it.each([
    ['Space', ' '],
    ['ArrowDown', 'ArrowDown'],
    ['KeyW', 'w'],
  ])('歩く操作に使う %s は、画面のスクロールを止めてほかへ流さない', (code, key) => {
    expect(press('keydown', code, key).defaultPrevented).toBe(true)
    expect(press('keyup', code, key).defaultPrevented).toBe(true)
    expect(worldListener).not.toHaveBeenCalled()
  })

  it('Esc でダッシュボードを開く', () => {
    press('keydown', 'Escape', 'Escape')
    expect(onOpenDashboard).toHaveBeenCalledTimes(1)
  })
})
