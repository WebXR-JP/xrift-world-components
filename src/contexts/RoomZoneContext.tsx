import { createContext, type ReactNode } from 'react'
import type { Position3D } from '../types/movement'

/** 部屋の id と名前 */
export interface RoomZoneInfo {
  /** 部屋の id。英数字と `-` `_` の 32 文字まで */
  id: string
  /** 部屋の名前。チャットの入力欄や参加者一覧に出る */
  name: string
}

/** 部屋の定義（`useRoomZone` に渡すもの） */
export interface RoomZoneDefinition extends RoomZoneInfo {
  /**
   * 足元の位置（ワールド座標）が部屋の中か。
   * 座ると足元は床より少し下がる。高さで絞るときは下に余裕を持たせる（または高さを見ない）
   */
  contains: (position: Position3D) => boolean
}

/**
 * 部屋の登録と、自分がいまいる部屋を扱うためのインターフェース。
 * プラットフォーム側（xrift-frontend）が実装を注入する。出入りの判定は `createRoomZoneTracker()` で作れる。
 *
 * 部屋が変わっても、この値の参照は変わらない（変わったことは subscribe で知らせる）
 */
export interface RoomZoneContextValue {
  /** 部屋を登録する。返り値で登録を外す */
  registerZone: (zone: RoomZoneDefinition) => () => void
  /** 自分がいまいる部屋（ロビーなら null）。中身が変わるまで同じ参照を返す */
  getCurrentZone: () => RoomZoneInfo | null
  /** 変化を購読する（useSyncExternalStore 互換） */
  subscribe: (listener: () => void) => () => void
}

/**
 * プラットフォームが実装を渡さないときの値（部屋なし）。登録しても何も起きず、いまの部屋はいつも null。
 * 部屋に対応していない本体や XRiftProvider の外でも、例外を投げてワールドを落とさないために持つ
 */
export const NO_ROOM_ZONES: RoomZoneContextValue = {
  registerZone: () => () => {},
  getCurrentZone: () => null,
  subscribe: () => () => {},
}

/**
 * 部屋の登録と、自分がいまいる部屋を提供する Context
 * プラットフォーム側（xrift-frontend）が XRiftProvider の roomZoneImplementation で注入する
 */
export const RoomZoneContext = createContext<RoomZoneContextValue>(NO_ROOM_ZONES)

interface Props {
  value: RoomZoneContextValue
  children: ReactNode
}

/** 部屋を提供する ContextProvider。ツリーの一部だけ実装を差し替えたいときにも使う */
export const RoomZoneProvider = ({ value, children }: Props) => {
  return <RoomZoneContext.Provider value={value}>{children}</RoomZoneContext.Provider>
}
