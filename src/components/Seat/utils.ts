import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Position3D } from '../../types/movement'
import type { SeatSurface } from '../../contexts/SeatContext'
import type {
  SeatControlButtons,
  SeatControlInput,
  SeatOccupant,
} from '../../contexts/SeatContext'
import type { SeatExitOffset } from './types'
import { DEFAULT_EXIT_OFFSET } from './constants'

const _position = new Vector3()
const _quaternion = new Quaternion()
const _scale = new Vector3()
const _forward = new Vector3()

/**
 * <Seat> の group のワールド行列から座面の姿勢を取り出す。
 * 親の group・乗り物・回転台の変換がそのまま伝わるので、作者は「置くだけ」でよい。
 *
 * **スケールは捨てる**（座面は点と向きだけで決まる）。親を拡大している場合も、
 * 座面の位置と向きは正しく求まり、降車位置だけがワールドのメートルのまま残る
 */
export function decomposeSeatSurface(matrixWorld: Matrix4): SeatSurface {
  matrixWorld.decompose(_position, _quaternion, _scale)
  return {
    position: { x: _position.x, y: _position.y, z: _position.z },
    quaternion: { x: _quaternion.x, y: _quaternion.y, z: _quaternion.z, w: _quaternion.w },
  }
}

/**
 * 座席の yaw（Y 軸まわりの向き）。yaw=0 で前方が -Z、正で左回り。
 * 前方ベクトルを XZ 平面に落として求めるので、傾いた座席でも「だいたい向いている方向」が出る。
 * 真上・真下を向いていて水平成分が無いときは 0 を返す（降車位置の向きにしか使わないので十分）
 */
export function seatYaw(surface: SeatSurface): number {
  const { x, y, z, w } = surface.quaternion
  _forward.set(0, 0, -1).applyQuaternion(_quaternion.set(x, y, z, w))
  if (_forward.x * _forward.x + _forward.z * _forward.z < 1e-6) return 0
  return Math.atan2(-_forward.x, -_forward.z)
}

/**
 * 降車位置。forward/right は yaw だけで回し、up はワールド上方向に足す。
 * yaw=0 のとき forward は -Z、right は +X
 */
export function computeExitPosition(surface: SeatSurface, exitOffset?: SeatExitOffset): Position3D {
  const forward = exitOffset?.forward ?? DEFAULT_EXIT_OFFSET.forward
  const right = exitOffset?.right ?? DEFAULT_EXIT_OFFSET.right
  const up = exitOffset?.up ?? DEFAULT_EXIT_OFFSET.up
  const yaw = seatYaw(surface)
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  return {
    x: surface.position.x - sin * forward + cos * right,
    y: surface.position.y + up,
    z: surface.position.z - cos * forward - sin * right,
  }
}

/**
 * 占有者の変化から、呼ぶべき出入りの通知を求める。
 *
 * 席を譲ったとき（A が降りて B が座る）に **leave が先・enter が後**になるよう順序を固定する。
 * 逆になると「降りた後始末」が「座った初期化」を上書きしてしまう。
 *
 * 変化がなければ両方 undefined（通知しない）
 */
export function diffSeatOccupancy(
  previous: string | null,
  next: string | null,
  localUserId: string | null,
): { leave?: SeatOccupant; enter?: SeatOccupant } {
  if (previous === next) return {}
  const toOccupant = (id: string): SeatOccupant => ({ id, isLocalUser: id === localUserId })
  return {
    ...(previous !== null ? { leave: toOccupant(previous) } : {}),
    ...(next !== null ? { enter: toOccupant(next) } : {}),
  }
}

const NO_BUTTONS: SeatControlButtons = { primary: false, secondary: false }

/**
 * プラットフォームから来た操縦入力を整える。
 * buttonInput でない座席ではボタンを渡さない（primary はジャンプと同じボタンで、
 * 普通の椅子では降りる操作に使われるため）。buttons を送らない古いプラットフォームでも
 * 作者が `input.buttons.primary` を読めるよう false で埋める
 */
export function normalizeControlInput(
  input: SeatControlInput,
  buttonInput: boolean,
): SeatControlInput {
  const buttons = buttonInput && input.buttons ? input.buttons : NO_BUTTONS
  return { forward: input.forward, right: input.right, buttons }
}
