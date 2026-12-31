import { useContext, useSyncExternalStore } from 'react'
import { RoomZoneContext, type RoomZoneInfo } from '../contexts/RoomZoneContext'

/**
 * 自分がいまいる部屋（`<RoomZone>` / `useRoomZone` で作ったもの）を返す hook。
 * どの部屋にも入っていなければ（ロビーなら）null。
 * 部屋が変わると、この hook を使っている部品だけが再レンダーされる
 *
 * @example
 * ステージの中にいる人にだけ案内を出す。Text は初めて出すときにフォントを読み込むので、
 * あとから足すと、その間ワールドが消える。足し外しではなく visible で切り替える
 * ```tsx
 * const StageGuide = () => {
 *   const zone = useCurrentRoomZone()
 *   return <Text visible={zone?.id === 'stage'}>ここでの会話は、ステージの中だけに聞こえます</Text>
 * }
 * ```
 */
export const useCurrentRoomZone = (): RoomZoneInfo | null => {
  const { subscribe, getCurrentZone } = useContext(RoomZoneContext)
  return useSyncExternalStore(subscribe, getCurrentZone, getCurrentZone)
}
