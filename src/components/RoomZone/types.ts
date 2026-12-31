export interface Props {
  /** 部屋の id。英数字と `-` `_` の 32 文字まで */
  id: string
  /** 部屋の名前。チャットの入力欄や参加者一覧に出る */
  name: string
  /** 箱の中心の位置 */
  position?: [number, number, number]
  /** 箱の回転（オイラー角・ラジアン） */
  rotation?: [number, number, number]
  /** 箱の大きさ [幅, 高さ, 奥行き] */
  size: [number, number, number]
}
