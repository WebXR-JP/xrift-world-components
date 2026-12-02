import { Box3, Euler, Matrix4, type Mesh, type Object3D, Quaternion, Vector3 } from 'three'
import { LAYERS } from '../../../../constants/layers'
import { GRABBABLE_USER_DATA_KEY } from '../../../Grabbable/constants'
import { CONTROLLER_POINTING_ANGLE } from './constants'

/**
 * VR で掴んだ物を手のひらへ吸い付かせる計算（DevXRGrab が掴んだ瞬間に1回使う。本番と同じ）
 */

const _localBox = new Box3()
const _childBox = new Box3()
const _inverseRoot = new Matrix4()
const _toRoot = new Matrix4()
const _rootPosition = new Vector3()
const _rootQuaternion = new Quaternion()
const _rootScale = new Vector3()

const isMesh = (object: Object3D): object is Mesh => (object as Mesh).isMesh === true

/**
 * 手のひらに吸い付かせた物の、手から見た向き。
 * 物の前（-Z）を手の指す向き（CONTROLLER_FORWARD）へ向ける（デスクトップの「差し出す向き」と同じ考え方）
 */
export const HAND_SNAP_QUATERNION = new Quaternion().setFromEuler(
  new Euler(CONTROLLER_POINTING_ANGLE, 0, 0),
)

/** grabbable ID を持つ <Grabbable> の本体（userData に ID を持つ group）を探す。無ければ null */
export function findGrabbableRoot(root: Object3D, id: string): Object3D | null {
  if ((root.userData as Record<string, unknown>)[GRABBABLE_USER_DATA_KEY] === id) return root
  for (const child of root.children) {
    const found = findGrabbableRoot(child, id)
    if (found) return found
  }
  return null
}

/**
 * 物の原点から外形（箱）の中心へのずれを、物の向きで見た値で返す（長さはワールドの m）。
 * 箱は物の向きで取る（置かれた向きで中心が変わらないように）。掴める面（GRABBABLE レイヤー）の
 * メッシュだけを数える（触れて掴む判定と同じ）。外形が無ければ 0（原点を手に合わせる）
 */
export function getBoundsCenterOffset(object: Object3D, out: Vector3): Vector3 {
  object.updateWorldMatrix(true, true)
  _inverseRoot.copy(object.matrixWorld).invert()
  _localBox.makeEmpty()
  object.traverse((child) => {
    if (!isMesh(child) || !child.layers.isEnabled(LAYERS.GRABBABLE)) return
    const geometry = child.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    if (!geometry.boundingBox) return
    _toRoot.multiplyMatrices(_inverseRoot, child.matrixWorld)
    _localBox.union(_childBox.copy(geometry.boundingBox).applyMatrix4(_toRoot))
  })
  if (_localBox.isEmpty()) return out.set(0, 0, 0)
  object.matrixWorld.decompose(_rootPosition, _rootQuaternion, _rootScale)
  return _localBox.getCenter(out).multiply(_rootScale)
}

/**
 * 手のひらへ吸い付かせた物の姿勢（ワールド）。外形の中心を手に合わせ、物の前を手の指す向きへ向ける
 * @param centerOffset getBoundsCenterOffset の値
 */
export function computeHandSnapPose(
  handPosition: Vector3,
  handQuaternion: Quaternion,
  centerOffset: Vector3,
  outPosition: Vector3,
  outQuaternion: Quaternion,
): void {
  outQuaternion.copy(handQuaternion).multiply(HAND_SNAP_QUATERNION)
  outPosition.copy(centerOffset).applyQuaternion(outQuaternion).negate().add(handPosition)
}
