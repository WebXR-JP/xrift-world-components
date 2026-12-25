import { createContext, type ReactNode, useContext } from 'react'

/** チャット欄に流すメッセージの長さの上限（プラットフォームはこれを超えたものを捨てる） */
export const CHAT_MESSAGE_MAX_LENGTH = 200

export interface ChatContextValue {
  /**
   * インスタンスの全員のチャット欄にテキストを流す。
   * 送り主はワールド名（アイテムから呼んだときはアイテム名）と、呼んだ人の名前で表示される
   */
  postMessage: (text: string) => void
}

/**
 * 開発環境用のデフォルト実装（console.log のみ）
 * プラットフォーム側が実装を注入しない場合に使用される
 */
export const createDefaultChatImplementation = (): ChatContextValue => ({
  postMessage: (text) => console.log('[Chat] postMessage called', text),
})

/**
 * チャット欄にメッセージを流す機能を提供する Context
 * xrift-frontend 側で実装を注入し、ワールド・アイテム側で利用できる。
 * アイテムの中では、プラットフォームがそのアイテム用の実装を Provider で渡す
 */
export const ChatContext = createContext<ChatContextValue | null>(null)

interface Props {
  value: ChatContextValue
  children: ReactNode
}

/**
 * チャット欄にメッセージを流す機能を提供する ContextProvider
 */
export const ChatProvider = ({ value, children }: Props) => {
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

/**
 * チャットの Context を取得する hook
 * @throws {Error} ChatProvider の外で呼び出された場合
 */
export const useChatContext = (): ChatContextValue => {
  const context = useContext(ChatContext)
  if (!context) {
    throw new Error('useChatContext must be used within ChatProvider')
  }
  return context
}
