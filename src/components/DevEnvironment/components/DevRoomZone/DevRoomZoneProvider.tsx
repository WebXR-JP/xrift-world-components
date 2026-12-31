import { type ReactNode, type RefObject, useEffect } from 'react'
import { RoomZoneProvider } from '../../../../contexts/RoomZoneContext'
import type { RoomZoneTracker } from '../../../../contexts/roomZoneTracker'
import type { PlayerMovement } from '../../../../types/movement'

/** 部屋の出入りを見る間隔（本番と同じ） */
const UPDATE_INTERVAL_MS = 100

interface Props {
  tracker: RoomZoneTracker
  movementRef: RefObject<PlayerMovement>
  children: ReactNode
}

/**
 * ワールドの <RoomZone> / useRoomZone の登録先。自分の足元の位置から、いまいる部屋を決める。
 * 本番と同じ判定をタイマーで動かす（useFrame は別のタブを見ている間止まる）
 */
export function DevRoomZoneProvider({ tracker, movementRef, children }: Props) {
  useEffect(() => {
    const interval = setInterval(() => {
      tracker.update(movementRef.current.position, performance.now())
    }, UPDATE_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [tracker, movementRef])

  return <RoomZoneProvider value={tracker}>{children}</RoomZoneProvider>
}
