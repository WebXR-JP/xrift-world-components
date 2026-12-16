import { createContext, type ReactNode, use, useContext, useEffect, useMemo, useState } from 'react'
import { createInstanceStateStore, type InstanceStateStore } from './instanceStateStore'

/**
 * インスタンス状態を管理するためのインターフェース
 * プラットフォーム側（xrift-frontend）がWebSocket実装を注入する
 */
export interface InstanceStateContextValue {
  /**
   * 全ての状態を保持するMap
   * stateId -> 状態の値
   */
  states: Map<string, unknown>
  /**
   * 状態を送信する関数
   * @param stateId 状態の一意識別子
   * @param payload 送信する状態
   */
  sendState: (stateId: string, payload: unknown) => void
}

/**
 * デフォルト実装: Context未設定時はローカル状態として動作
 * 開発時やテスト時に使用される
 */
const createDefaultImplementation = (): InstanceStateContextValue => {
  const states = new Map<string, unknown>()

  return {
    states,
    sendState: (stateId: string, payload: unknown) => {
      states.set(stateId, payload)
    },
  }
}

/**
 * インスタンス状態を管理するContext
 * ワールド作成者はこのContextを通じてインスタンス全体で同期される状態にアクセスする
 */
export const InstanceStateContext = createContext<InstanceStateContextValue>(
  createDefaultImplementation()
)

/**
 * `useInstanceState` が値を購読するための Context（パッケージの外には出さない）
 *
 * `InstanceStateContext` は、どれか1つの状態が変わるたびに値が差し替わる。それを読むと、
 * 自分と関係ない状態の変化でも再レンダーされる。こちらの値は差し替わらない
 */
const InstanceStateStoreContext = createContext<InstanceStateStore | null>(null)

interface Props {
  /**
   * プラットフォーム側が提供する実装（WebSocket同期など）
   * 未指定の場合はデフォルト実装（ローカルstate）が使用される
   */
  implementation?: InstanceStateContextValue
  children: ReactNode
}

/**
 * インスタンス状態を提供するContextProvider
 * プラットフォーム側（xrift-frontend）がWebSocket実装を注入するために使用
 *
 * @example
 * // プラットフォーム側での使用例
 * <InstanceStateProvider implementation={webSocketImplementation}>
 *   <WorldComponent />
 * </InstanceStateProvider>
 */
export const InstanceStateProvider = ({ implementation, children }: Props) => {
  const [defaultImplementation] = useState(createDefaultImplementation)
  const value = implementation || defaultImplementation
  const [store] = useState(() => createInstanceStateStore(value))

  // 中身の差し替えは描画中に行う。後にすると、状態が届くのと同時に現れた部品が古い値で描かれる
  store.setImplementation(value)
  useEffect(() => store.notifyIfChanged(), [store, value])

  return (
    <InstanceStateStoreContext.Provider value={store}>
      <InstanceStateContext.Provider value={value}>
        {children}
      </InstanceStateContext.Provider>
    </InstanceStateStoreContext.Provider>
  )
}

/**
 * インスタンス状態のContextを取得するhook
 * 通常、ワールド作成者は直接このhookを使用せず、useInstanceStateを使用する
 *
 * どの状態が変わっても再レンダーされる（全状態を見る用途のため）
 */
export const useInstanceStateContext = (): InstanceStateContextValue => {
  return useContext(InstanceStateContext)
}

/**
 * 値を購読するための store を取得する hook（`useInstanceState` 用）
 *
 * `InstanceStateProvider` を通さず `InstanceStateContext` だけを渡している場合（テストなど）は、
 * その Context の値をそのまま使う
 */
export const useInstanceStateStore = (): InstanceStateStore => {
  const store = useContext(InstanceStateStoreContext)
  // 読むと変化のたびに再レンダーされるので、store があるときは読まない（use は条件の中で呼べる）
  const fallback = store ? null : use(InstanceStateContext)

  return useMemo(() => {
    if (store) return store
    return createInstanceStateStore(fallback!)
  }, [store, fallback])
}
