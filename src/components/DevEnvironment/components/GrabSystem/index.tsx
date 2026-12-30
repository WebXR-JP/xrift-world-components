import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Euler, Quaternion, Raycaster, Vector2 } from 'three'
import { LAYERS } from '../../../../constants/layers'
import {
  GRAB_KEY,
  MAX_HOLD_DISTANCE,
  RAYCAST_FRAME_INTERVAL,
} from './constants'
import { isGameKeyEvent } from '../../utils'
import type { DevGrabStore } from './store'
import { computeHeldPosition, findFirstGrabbableId } from './utils'

interface Props {
  store: DevGrabStore
}

interface SystemProps {
  store: DevGrabStore
  /** 狙ってよいか（PC はポインターロック中、スマホは常に。本番と同じく画面中央のクロスヘアで狙う） */
  canAim: () => boolean
}

const NDC_CENTER = new Vector2(0, 0)

/**
 * 中央クロスヘアから掴める対象（GRABBABLE レイヤー）を狙うレイキャスター
 */
function GrabRaycaster({ store, canAim }: SystemProps) {
  const camera = useThree((s) => s.camera)
  const scene = useThree((s) => s.scene)
  const raycasterRef = useRef(new Raycaster())
  const frameCountRef = useRef(0)

  useFrame(() => {
    // 掴み中・ポインターロックなし → ホバーなし
    if (store.getState().phase !== 'idle' || !canAim()) {
      store.setHovered(null)
      return
    }

    // パフォーマンス: 一定フレームに1回だけレイキャスト
    frameCountRef.current++
    if (frameCountRef.current % RAYCAST_FRAME_INTERVAL !== 0) return

    const raycaster = raycasterRef.current
    raycaster.layers.set(LAYERS.GRABBABLE)
    raycaster.far = MAX_HOLD_DISTANCE
    raycaster.setFromCamera(NDC_CENTER, camera)

    const intersects = raycaster.intersectObjects(scene.children, true)
    store.setHovered(findFirstGrabbableId(intersects))
  })

  return null
}

/**
 * 掴む/置く/使うの入力を処理する（本番プラットフォームと同じ操作）
 * - G: 狙っている対象を掴む / 掴み中ならいまの位置に置く（VR 中は使わない。VR はグリップで掴む・離す）
 * - ホイール: 使わない（本番では持っている間も視点の切り替えに使う。距離は掴んだときのまま）
 * - Esc・タブの切り替え（ポインターロック解除）: 持ったまま（元の位置へは戻さない）
 * - クリック（掴み中・ロック中）: 押すと onUseStart、離すと onUseEnd（掴み中はインタラクトしない）。
 *   押したままウィンドウを離れたときも onUseEnd
 */
function GrabInputHandler({ store }: Props) {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    const grabOrRelease = () => {
      const state = store.getState()
      if (state.phase === 'holding') {
        // VR のコントローラーで持っている物は、グリップを離したときに DevXRGrab が離す
        if (state.vrHold) return
        store.release()
        return
      }
      if (gl.xr.isPresenting) return
      if (!document.pointerLockElement) return
      if (!state.hoveredId) return
      store.grab(state.hoveredId, camera.position)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key !== GRAB_KEY && e.key !== GRAB_KEY.toUpperCase()) return
      // 入力欄で g を打っている間は掴まない・置かない
      if (!isGameKeyEvent(e)) return
      e.preventDefault()
      grabOrRelease()
    }

    // 掴み中のクリックは「使う」。ロックを取り直すためのクリック（ロックしていない間）は使わない
    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return
      if (store.getState().phase !== 'holding') return
      if (!document.pointerLockElement) return
      store.useStart()
    }
    const handleMouseUp = (e: MouseEvent) => {
      if (e.button !== 0) return
      store.useEnd()
    }
    // 押したままウィンドウを離れると mouseup が届かないので、そこでやめる（VR のトリガーで使っている物は別）
    const handleBlur = () => {
      if (store.getState().vrHold) return
      store.useEnd()
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mouseup', handleMouseUp)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mouseup', handleMouseUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [store, camera, gl])

  return null
}

const _heldEuler = new Euler()
const _heldQuaternion = new Quaternion()

/**
 * 掴んでいる対象の本体を視点前方へ動かす（コピーは描かない）
 * 掴んだ時点の回転・スケールを維持し、位置だけ毎フレーム更新する
 * 位置は確定用に heldPosition としてストアへ書き込む
 */
function HeldObjectDriver({ store }: Props) {
  const camera = useThree((s) => s.camera)

  useFrame(() => {
    const { phase, grabbedId, holdDistance, heldRotation, heldScale, vrHold } = store.getState()
    // VR のコントローラーで持っている物は DevXRGrab が手元へ動かす
    if (phase !== 'holding' || !grabbedId || vrHold) return
    const entry = store.getEntry(grabbedId)
    if (!entry) return

    const position = computeHeldPosition(camera.position, camera.quaternion, holdDistance)
    _heldQuaternion.setFromEuler(_heldEuler.set(heldRotation.x, heldRotation.y, heldRotation.z))
    entry.setHeldPose(position, _heldQuaternion, heldScale)
    store.updateHeldPosition(position)
  })

  return null
}

/**
 * DevEnvironment 用のローカル掴みシステム
 * <Grabbable> で囲まれた対象を中央クロスヘアで狙って掴み、視点前方に浮かせて運ぶ
 * （本番プラットフォームの GrabSystem と同じ操作感を開発プレビューで再現する）
 */
export function GrabSystem({ store, canAim }: SystemProps) {
  return (
    <>
      <GrabRaycaster store={store} canAim={canAim} />
      <HeldObjectDriver store={store} />
      <GrabInputHandler store={store} />
    </>
  )
}
