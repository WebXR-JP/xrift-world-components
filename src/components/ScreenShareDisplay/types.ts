export interface Props {
  /** スクリーンの一意なID */
  id: string
  /** スクリーンの位置 */
  position?: [number, number, number]
  /** スクリーンの回転 */
  rotation?: [number, number, number]
  /** スクリーンの幅（高さは16:9で自動計算） */
  width?: number
  /** テクスチャ更新のフレームレート上限（低スペック端末向け。省略時は制限なし） */
  targetFps?: number
  /** 未共有時に表示するプレースホルダー画像のURL（省略時は背景色とガイドテキストを表示） */
  placeholderImageUrl?: string
  /**
   * スクリーンを置いた部屋（`<RoomZone>` / `useRoomZone`）の id。
   * 付けると、その部屋にいるときだけ映像が映り、操作できる。外にいる間は、背景とプレースホルダー画像だけを出す。
   * 付けないスクリーンには、自分がいまいる部屋の共有が映る
   */
  roomZoneId?: string
}
