import { useEffect, useRef } from 'react'
import { useWorldAudio } from './useWorldAudio'

interface AudioConnection {
  gainNode: GainNode
  source: MediaElementAudioSourceNode
}

// 各 MediaElement の接続を覚えておく。
// createMediaElementSource に渡せるのは1要素につき1回だけなので、要素が生きている間は消さない
// （付け外しのたびに作り直すと2回目が例外になり、音が出なくなる）
const audioConnections = new WeakMap<HTMLMediaElement, AudioConnection>()

/**
 * Web Audio API を使用して HTMLMediaElement（video/audio）の音量を制御するフック
 * iOSでは HTMLMediaElement.volume が読み取り専用のため、GainNode を使用して音量を制御する
 *
 * 音はワールドの音の出口（useWorldAudio）へつなぐ。AudioContext は要素ごとに作らず、共有の1つを使う
 *
 * @param mediaElement - 音量を制御する HTMLVideoElement または HTMLAudioElement
 * @param volume - 音量（0〜1）
 */
export const useWebAudioVolume = (
  mediaElement: HTMLVideoElement | HTMLAudioElement | null,
  volume: number
) => {
  const worldAudio = useWorldAudio()
  const gainNodeRef = useRef<GainNode | null>(null)

  // 接続のセットアップ
  useEffect(() => {
    if (!mediaElement) {
      gainNodeRef.current = null
      return
    }

    let audioContext: AudioContext
    let connection: AudioConnection
    try {
      audioContext = worldAudio.getContext()

      const existingConnection = audioConnections.get(mediaElement)
      if (existingConnection) {
        connection = existingConnection
      } else {
        // 接続: source -> gain（-> 出口は下でつなぐ）
        const source = audioContext.createMediaElementSource(mediaElement)
        const gainNode = audioContext.createGain()
        source.connect(gainNode)
        connection = { gainNode, source }
        audioConnections.set(mediaElement, connection)
      }

      connection.gainNode.gain.value = Math.max(0, Math.min(1, volume))
      connection.gainNode.connect(worldAudio.getDestination())
      gainNodeRef.current = connection.gainNode
    } catch (error) {
      console.error('Failed to setup Web Audio API:', error)
      return
    }

    // AudioContext が suspended の場合は resume（ユーザーインタラクション後でないと動かないことがある）
    const resumeIfSuspended = () => {
      if (audioContext.state !== 'suspended') return
      audioContext.resume().catch(() => {
        // resume 失敗は無視
      })
    }

    resumeIfSuspended()

    // インタラクションイベントでの再試行
    document.addEventListener('click', resumeIfSuspended)
    document.addEventListener('touchstart', resumeIfSuspended)

    return () => {
      document.removeEventListener('click', resumeIfSuspended)
      document.removeEventListener('touchstart', resumeIfSuspended)

      // 出口から外すだけ。AudioContext は共有なので close しない。
      // source -> gain の接続は残し、同じ要素でもう一度使えるようにする
      try {
        connection.gainNode.disconnect()
      } catch {
        // disconnect エラーは無視
      }
      gainNodeRef.current = null
    }
    // volume は下の effect で反映する（ここに入れると、音量を変えるたびにつなぎ直してしまう）
  }, [mediaElement, worldAudio])

  // 音量変更時の処理
  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = Math.max(0, Math.min(1, volume))
    }
  }, [volume])
}
