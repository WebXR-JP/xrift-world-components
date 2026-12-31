import { type FC, useCallback, useRef } from 'react'
import type { Group } from 'three'
import { useRoomZone } from '../../hooks/useRoomZone'
import type { Props } from './types'
import { isInsideBox } from './utils'

export type { Props as RoomZoneProps } from './types'

/**
 * インスタンスの中に、箱の形の部屋を作る。見た目は何も出さない。
 *
 * 部屋に入ると、声・チャット・画面共有が、同じ部屋にいる人だけのものになる。
 * アバター・位置・置いた物・ワールドの状態（`useInstanceState` など）は、今までどおり全員に見える。
 *
 * - `position` は箱の中心、`size` は [幅, 高さ, 奥行き]（`<mesh>` に `boxGeometry` を入れるのと同じ考え方）。
 *   親の移動・回転・拡大も効く
 * - 足元の位置が箱の中なら、部屋の中とみなす。座ると足元は床より少し下がるので、箱の下に 1m の余裕がある
 * - 部屋は重ねない。重なったところは、先に登録したほうの部屋になる
 * - 同じ `id` を複数置くと、合わせて 1 つの部屋になる（L 字の部屋など）
 * - 部屋を決められるのはワールドだけ。インスタンスで人が置いたアイテムの中では効かない
 *   （ワールドが `<Item>` で最初から置いたものは、ワールドの一部なので効く）
 *
 * 箱で表せない形の部屋は `useRoomZone` で作る
 *
 * @example
 * // 床（y = 0）から高さ 3m の会議室
 * <RoomZone id="meeting-01" name="01 Meeting" position={[10, 1.5, 5]} size={[8, 3, 8]} />
 */
export const RoomZone: FC<Props> = ({
  id,
  name,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  size,
}) => {
  const groupRef = useRef<Group | null>(null)
  // ワールドの更新などで何かを読み込んでいる間、React は Suspense に隠した部品の ref を外す（null を渡す）。
  // 登録は残っているので、外されたときに「部屋の外」とみなすと、会議中の全員がロビーに出てしまう。
  // 最後に受け取った group を持ち続けて、隠れている間も同じ場所で判定する
  const keepGroup = useCallback((group: Group | null) => {
    if (group) groupRef.current = group
  }, [])

  useRoomZone({
    id,
    name,
    contains: (feet) => {
      const group = groupRef.current
      if (!group) return false
      group.updateWorldMatrix(true, false)
      return isInsideBox(group.matrixWorld, size, feet)
    },
  })

  return <group ref={keepGroup} position={position} rotation={rotation} />
}
