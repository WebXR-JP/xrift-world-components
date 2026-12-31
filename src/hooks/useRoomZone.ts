import { useContext, useEffect, useRef } from 'react'
import { RoomZoneContext, type RoomZoneDefinition } from '../contexts/RoomZoneContext'

/**
 * インスタンスの中に部屋を作る hook。部屋の形は `contains` で自由に決める（箱の形なら `<RoomZone>` が簡単）。
 *
 * 部屋に入ると、声・チャット・画面共有が、同じ部屋にいる人だけのものになる。
 * アバター・位置・置いた物・ワールドの状態（`useInstanceState` など）は、今までどおり全員に見える。
 *
 * - `contains` は足元の位置（ワールド座標）を受け取る。座ると足元は床より少し下がるので、
 *   高さで絞るときは下に 1m ほど余裕を持たせる（または高さを見ない）。
 *   余裕が無いと、座ったとたんに部屋から外れて、声が外に聞こえる
 * - 部屋は重ねない。重なったところは、先に登録したほうの部屋になる
 * - 同じ `id` を複数置くと、合わせて 1 つの部屋になる（L 字の部屋など）
 * - 部屋を決められるのはワールドだけ。インスタンスで人が置いたアイテムの中では効かない
 *   （ワールドが `<Item>` で最初から置いたものは、ワールドの一部なので効く）
 *
 * `DevEnvironment` では、デバッグウィンドウの `Room` に、いまいる部屋が出る
 *
 * @example
 * 半径 5m の丸いステージ
 * ```tsx
 * const isInStage = ({ x, z }: Position3D) => Math.hypot(x, z) < 5
 *
 * const Stage = () => {
 *   useRoomZone({ id: 'stage', name: '03 Stage', contains: isInStage })
 *   return <StageModel />
 * }
 * ```
 */
export const useRoomZone = ({ id, name, contains }: RoomZoneDefinition): void => {
  const { registerZone } = useContext(RoomZoneContext)

  // 毎レンダー新しい関数を渡されても登録し直さないよう、最新の contains は ref 経由で呼ぶ
  const containsRef = useRef(contains)
  containsRef.current = contains

  useEffect(
    () => registerZone({ id, name, contains: (position) => containsRef.current(position) }),
    [id, name, registerZone],
  )
}
