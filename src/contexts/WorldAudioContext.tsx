import { createContext, type ReactNode, useContext } from 'react'

/**
 * ワールド・アイテムの音の出口
 *
 * ワールドの音は、ここで渡される AudioContext で鳴らし、`getDestination()` へつなぐ。
 * `context.destination` へ直接つながないこと（プラットフォームの「ワールドの音量」が効かなくなる）。
 *
 * **AudioContext を自分で作らない理由:** AudioContext は1つごとに OS の出力を1本使い、
 * ユーザー操作の中でしか動かせないブラウザもある。音源ごとに作ると、数が多いときに
 * 端末によって一部の音が鳴らなくなる。
 */
export interface WorldAudioContextValue {
  /**
   * ワールドの音に使う AudioContext（プラットフォームと共有する1つ）
   *
   * 共有なので `close()` / `suspend()` はしない。後片付けはノードの `disconnect()` だけにする
   */
  getContext: () => AudioContext
  /**
   * 音をつなぐ先。`context.destination` の代わりに使う
   *
   * プラットフォーム側で利用者の「ワールドの音量」が掛かる
   */
  getDestination: () => AudioNode
}

interface DefaultOutput {
  context: AudioContext
  gain: GainNode
}

// 開発環境（プラットフォームが実装を注入しないとき）の出口。Provider がいくつあっても1つを使い回す
let defaultOutput: DefaultOutput | null = null

const getDefaultOutput = (): DefaultOutput => {
  if (defaultOutput) return defaultOutput

  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const context = new AudioContextClass()
  const gain = context.createGain()
  gain.connect(context.destination)

  defaultOutput = { context, gain }
  return defaultOutput
}

/**
 * 開発環境用のデフォルト実装
 *
 * プラットフォーム側が実装を注入しない場合に使用される。
 * AudioContext は最初に求められたときに1つだけ作り、音量は変えずにスピーカーへ出す
 */
export const createDefaultWorldAudioImplementation = (): WorldAudioContextValue => ({
  getContext: () => getDefaultOutput().context,
  getDestination: () => getDefaultOutput().gain,
})

const defaultImplementation = createDefaultWorldAudioImplementation()

/**
 * ワールドの音の出口を提供する Context
 * xrift-frontend 側で実装を注入し、ワールド側で利用できる
 */
export const WorldAudioContext = createContext<WorldAudioContextValue | null>(null)

interface Props {
  value: WorldAudioContextValue
  children: ReactNode
}

/**
 * ワールドの音の出口を提供する ContextProvider
 */
export const WorldAudioProvider = ({ value, children }: Props) => {
  return <WorldAudioContext.Provider value={value}>{children}</WorldAudioContext.Provider>
}

/**
 * ワールドの音の出口の Context を取得する hook
 *
 * Provider の外ではデフォルト実装を返す（動画の部品は XRiftProvider の外でも音が出ていたので、例外にしない）
 */
export const useWorldAudioContext = (): WorldAudioContextValue => {
  return useContext(WorldAudioContext) ?? defaultImplementation
}
