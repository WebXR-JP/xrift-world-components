import { Euler, Quaternion, type Vector3 } from 'three'
import { CONTROLLER_POINTING_ANGLE } from './constants'

/**
 * VR で掴んだ物を手のひらへ吸い付かせる計算（DevXRGrab が掴んだ瞬間に1回使う。本番と同じ）
 */

/**
 * 手のひらに吸い付かせた物の、手から見た向き。
 * 物の前（-Z）を手の指す向き（CONTROLLER_FORWARD）へ向ける（デスクトップの「差し出す向き」と同じ考え方）
 */
export const HAND_SNAP_QUATERNION = new Quaternion().setFromEuler(
  new Euler(CONTROLLER_POINTING_ANGLE, 0, 0),
)

/**
 * 手のひらへ吸い付かせた物の姿勢（ワールド）。物の原点を手に合わせ、物の前を手の指す向きへ向ける。
 * 外形の中心ではなく原点を持つのは、デスクトップ・スマホ（持つ位置に原点を置く）とそろえるため（本番と同じ）
 */
export function computeHandSnapPose(
  handPosition: Vector3,
  handQuaternion: Quaternion,
  outPosition: Vector3,
  outQuaternion: Quaternion,
): void {
  outQuaternion.copy(handQuaternion).multiply(HAND_SNAP_QUATERNION)
  outPosition.copy(handPosition)
}
