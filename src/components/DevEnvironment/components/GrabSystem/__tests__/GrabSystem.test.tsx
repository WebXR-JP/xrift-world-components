/**
 * @vitest-environment jsdom
 */
import { useThree } from '@react-three/fiber'
import ReactThreeTestRenderer from '@react-three/test-renderer'
import type { WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GrabResultTransform, GrabUseEvent } from '../../../../../contexts/GrabbableContext'
import { GrabSystem } from '..'
import { createDevGrabStore } from '../store'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const { act } = ReactThreeTestRenderer

const CAN_AIM = () => true
const VR_HOLD = {
  offsetPosition: { x: 0, y: 0, z: 0 },
  offsetQuaternion: { x: 0, y: 0, z: 0, w: 1 },
}

const pressG = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', key: 'g' }))
const mouse = (type: 'mousedown' | 'mouseup') => window.dispatchEvent(new MouseEvent(type, { button: 0 }))

describe('GrabSystem の入力', () => {
  let renderer: Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>
  let store: ReturnType<typeof createDevGrabStore>
  let gl: WebGLRenderer
  let onMove: ReturnType<typeof vi.fn<(transform: GrabResultTransform) => void>>
  let onUseStart: ReturnType<typeof vi.fn<(event: GrabUseEvent) => void>>
  let onUseEnd: ReturnType<typeof vi.fn<(event: GrabUseEvent) => void>>

  function CaptureGl() {
    gl = useThree((s) => s.gl)
    return null
  }

  beforeEach(async () => {
    onMove = vi.fn<(transform: GrabResultTransform) => void>()
    onUseStart = vi.fn<(event: GrabUseEvent) => void>()
    onUseEnd = vi.fn<(event: GrabUseEvent) => void>()
    store = createDevGrabStore()
    store.contextValue.registerGrabbable('mic', {
      setHeldPose: () => {},
      onMove,
      onUseStart,
      onUseEnd,
      getTransform: () => ({
        position: { x: 0, y: 1.6, z: -2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: 1,
      }),
    })
    // 掴めるのはポインターロック中だけ。jsdom には無いので、ロックしている状態にする
    Object.defineProperty(document, 'pointerLockElement', {
      value: document.body,
      configurable: true,
    })
    renderer = await ReactThreeTestRenderer.create(
      <>
        <CaptureGl />
        <GrabSystem store={store} canAim={CAN_AIM} />
      </>,
    )
  })

  afterEach(async () => {
    await act(async () => renderer.unmount())
    Reflect.deleteProperty(document, 'pointerLockElement')
  })

  it('G で狙っている物を掴み、もう一度 G で置く', () => {
    store.setHovered('mic')
    pressG()
    expect(store.getState().phase).toBe('holding')

    pressG()
    expect(store.getState().phase).toBe('idle')
    expect(onMove).toHaveBeenCalledTimes(1)
  })

  it('VR 中は G で掴まない', () => {
    gl.xr.isPresenting = true
    store.setHovered('mic')
    pressG()
    expect(store.getState().phase).toBe('idle')
  })

  it('VR のコントローラーで持っている物は、G で離さない', () => {
    gl.xr.isPresenting = true
    store.grabVR('mic', 'right', VR_HOLD)
    pressG()
    expect(store.getState().phase).toBe('holding')
    expect(onMove).not.toHaveBeenCalled()
  })

  it('使っている途中でウィンドウを離れたら、使うのをやめる（持ったまま）', () => {
    store.setHovered('mic')
    pressG()
    mouse('mousedown')
    expect(onUseStart).toHaveBeenCalledTimes(1)

    // 離れている間に離したボタンの mouseup は届かない
    window.dispatchEvent(new Event('blur'))
    expect(onUseEnd).toHaveBeenCalledTimes(1)
    expect(store.getState().phase).toBe('holding')

    // 戻ってからのクリックで、また使える
    mouse('mousedown')
    expect(onUseStart).toHaveBeenCalledTimes(2)
    mouse('mouseup')
    expect(onUseEnd).toHaveBeenCalledTimes(2)
  })

  it('VR のトリガーで使っている物は、ウィンドウを離れてもやめない', () => {
    store.grabVR('mic', 'right', VR_HOLD)
    store.useStart()
    window.dispatchEvent(new Event('blur'))
    expect(onUseEnd).not.toHaveBeenCalled()
  })
})
