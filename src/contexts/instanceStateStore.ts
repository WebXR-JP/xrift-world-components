import type { InstanceStateContextValue } from './InstanceStateContext'

/** インスタンス状態を、再レンダーなしで読み・購読するための口 */
export interface InstanceStateStore {
  /** いまの全状態 */
  getStates: () => Map<string, unknown>
  sendState: (stateId: string, payload: unknown) => void
  /** 状態のどれかが変わったら呼ばれる。返り値で解除する */
  subscribe: (listener: () => void) => () => void
  /** プラットフォームの実装を差し替える。states が変わっていれば購読している側に知らせる */
  setImplementation: (implementation: InstanceStateContextValue) => void
}

export function createInstanceStateStore(
  initialImplementation: InstanceStateContextValue,
): InstanceStateStore {
  let current = initialImplementation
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
      const statesChanged = implementation.states !== current.states
      current = implementation
      if (!statesChanged) return
      for (const listener of listeners) listener()
    },
  }
}
