import { useCallback } from 'react'
import { useSeatContext } from '../contexts/SeatContext'

/**
 * ローカルプレイヤーを座席から降ろす関数を返す hook。
 * ゲームオーバーで席を立たせるなど、ゲームの都合で降ろしたいときに使う。
 * 座っていなければ何もしない。降車位置はメニューのボタンの長押しで降りたときと同じ
 *
 * @example
 * const { leaveSeat } = useLeaveSeat()
 *
 * const handleGameOver = useCallback(() => {
 *   leaveSeat()
 * }, [leaveSeat])
 */
export const useLeaveSeat = (): { leaveSeat: () => void } => {
  const context = useSeatContext()

  const leaveSeat = useCallback(() => {
    // leaveSeat を持たない古いプラットフォームでも落ちないようにする
    context.leaveSeat?.()
  }, [context])

  return { leaveSeat }
}
