import { useCallback, useEffect, useRef, useState } from 'react'
import { useInstanceStateStore } from '../contexts/InstanceStateContext'

/**
 * インスタンス全体で同期される状態を管理するhook
 *
 * React の useState と同じAPIを提供します。
 * Context未設定時はローカルstateとして動作し、
 * プラットフォーム側が実装を注入することでWebSocket同期などが可能になります。
 *
 * 再レンダーされるのは、渡した stateId の値が変わったときだけです（ほかの状態の変化では再レンダーされません）。
 *
 * @param stateId 状態の一意識別子（インスタンス内で一意である必要があります）
 * @param initialState 初期状態
 * @returns [現在の状態, 状態更新関数]
 *
 * @example
 * // ボタンの有効/無効状態を管理
 * const [buttonState, setButtonState] = useInstanceState('button-1', { enabled: false })
 *
 * // 直接値を設定
 * setButtonState({ enabled: true })
 *
 * // 関数型アップデート
 * setButtonState(prev => ({ enabled: !prev.enabled }))
 *
 * @example
 * // より複雑な状態の管理
 * interface DoorState {
 *   isOpen: boolean
 *   openedBy: string | null
 * }
 *
 * const [doorState, setDoorState] = useInstanceState<DoorState>('main-door', {
 *   isOpen: false,
 *   openedBy: null
 * })
 *
 * // ドアを開く
 * setDoorState({ isOpen: true, openedBy: 'player-123' })
 */
export function useInstanceState<T>(
  stateId: string,
  initialState: T
): [T, (state: T | ((prevState: T) => T)) => void] {
  const store = useInstanceStateStore()

  // ローカル状態を保持して即座に更新を反映
  const [localState, setLocalState] = useState<T>(() => {
    return (store.getStates().get(stateId) as T | undefined) ?? initialState
  })

  // 描画を待たずに「いまの値」を読むためのもの（続けて更新したときの prevState）
  const latestStateRef = useRef(localState)

  // グローバル状態が変更されたらローカル状態を更新
  useEffect(() => {
    const applyGlobalState = () => {
      const globalState = store.getStates().get(stateId) as T | undefined
      if (globalState === undefined) return
      latestStateRef.current = globalState
      // 値が同じなら React が再レンダーを省く
      setLocalState(globalState)
    }
    // マウントから購読までの間に届いた分を当てる
    applyGlobalState()
    return store.subscribe(applyGlobalState)
  }, [store, stateId])

  // 関数型setStateをサポート（React の useState と同じAPI）
  const setState = useCallback(
    (newStateOrUpdater: T | ((prevState: T) => T)) => {
      // 関数の場合は前の状態を渡して新しい状態を計算
      const newState = typeof newStateOrUpdater === 'function'
        ? (newStateOrUpdater as (prevState: T) => T)(latestStateRef.current)
        : newStateOrUpdater

      latestStateRef.current = newState
      setLocalState(newState)
      // グローバルに送信（setLocalState に渡す関数の中で送ると、描画の途中で送られることがある）
      store.sendState(stateId, newState)
    },
    [store, stateId]
  )

  return [localState, setState]
}
