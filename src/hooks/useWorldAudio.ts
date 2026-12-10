import { type WorldAudioContextValue, useWorldAudioContext } from '../contexts/WorldAudioContext'

/**
 * ワールドの音の出口（AudioContext とつなぎ先）を取得する hook
 *
 * Web Audio で音を鳴らすときは、`new AudioContext()` と `context.destination` の代わりにこれを使う。
 * プラットフォームの「ワールドの音量」が効き、AudioContext も増えない
 *
 * @example
 * const { getContext, getDestination } = useWorldAudio()
 *
 * const playBeep = () => {
 *   const context = getContext()
 *   const oscillator = context.createOscillator()
 *   oscillator.connect(getDestination())
 *   oscillator.start()
 *   oscillator.stop(context.currentTime + 0.2)
 * }
 */
export const useWorldAudio = (): WorldAudioContextValue => {
  return useWorldAudioContext()
}
