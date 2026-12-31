import { Matrix4, Vector3 } from 'three'
import type { Position3D } from '../../types/movement'

/**
 * 箱の下に持たせる余裕[m]。
 * 座ると足元の位置が床より下がる。余裕が無いと、座ったとたんに部屋から外れて、声が外に漏れる。
 * 下がる量は背の高さで変わり（およそ「身長の 1/4 − 座面の高さ」）、床に座る席でも身長 4m まで外れない長さにする
 */
const BOTTOM_MARGIN = 1

const _worldToBox = new Matrix4()
const _point = new Vector3()
const _scale = new Vector3()

/**
 * 足元の位置（ワールド座標）が箱の中か。下だけは余裕の分まで中とみなす
 * @param matrixWorld 箱の中心のワールド行列（親の移動・回転・拡大を含む）
 * @param size 箱の大きさ [幅, 高さ, 奥行き]
 */
export function isInsideBox(
  matrixWorld: Matrix4,
  [width, height, depth]: [number, number, number],
  position: Position3D,
): boolean {
  _point.set(position.x, position.y, position.z)
  _point.applyMatrix4(_worldToBox.copy(matrixWorld).invert())
  // 親が拡大されていても、余裕はワールドの長さで 1m にする
  const bottomMargin = BOTTOM_MARGIN / _scale.setFromMatrixScale(matrixWorld).y
  return (
    Math.abs(_point.x) <= width / 2 &&
    Math.abs(_point.z) <= depth / 2 &&
    _point.y <= height / 2 &&
    _point.y >= -height / 2 - bottomMargin
  )
}
