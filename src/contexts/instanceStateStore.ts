import type { InstanceStateContextValue } from './InstanceStateContext'

/** インスタンス状態を、再レンダーなしで読み・購読するための口 */
export interface InstanceStateStore {
  /** いまの全状態 */
  getStates: () => Map<string, unknown>
  sendState: (stateId: string, payload: unknown) => void
  /** 状態のどれかが変わったら呼ばれる。返り値で解除する */
  subscribe: (listener: () => void) => () => void
  /** プラットフォームの実装を差し替える。知らせはしない（描画中に呼べるように、知らせるのは分けてある） */
  setImplementation: (implementation: InstanceStateContextValue) => void
  /** 前に知らせたときから states が変わっていれば、購読している側に知らせる */
  notifyIfChanged: () => void
}

export function createInstanceStateStore(
  initialImplementation: InstanceStateContextValue,
): InstanceStateStore {
  let current = initialImplementation
  let notifiedStates = initialImplementation.states
  const listeners = new Set<() => void>()

  return {
    getStates: () => current.states,
    sendState: (stateId, payload) => current.sendState(stateId, payload),
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    setImplementation: (implementation) => {
      current = implementation
    },
    notifyIfChanged: () => {
      if (current.states === notifiedStates) return
      notifiedStates = current.states
      for (const listener of listeners) listener()
    },
  }
}
