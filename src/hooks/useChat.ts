import { useCallback } from 'react'
import { useChatContext } from '../contexts/ChatContext'

/**
 * インスタンスのチャット欄にテキストを流す hook
 *
 * 流したテキストはインスタンスの全員のチャット欄に出る。送り主はワールド名
 * （アイテムの中で呼んだときはアイテム名）と、呼んだ人の名前で表示される。
 *
 * 注意:
 * - ワールドのコードは参加者全員の端末で動く。全員の端末で同時に通る場所
 *   （タイマー、useInstanceState の変化など）で呼ぶと、人数分の同じメッセージが流れる。
 *   **操作した本人の端末だけで呼ぶ**（Interactable の onInteract の中など）
 * - 200 文字・5 行まで。1 人あたり 10 秒に 5 件まで。超えた分は捨てられる
 *
 * @example
 * const { postMessage } = useChat()
 *
 * <Interactable id="goal" onInteract={() => postMessage('ゴールしました！')}>
 *   ...
 * </Interactable>
 */
export const useChat = (): { postMessage: (text: string) => void } => {
  const { postMessage } = useChatContext()

  const stablePostMessage = useCallback(
    (text: string) => {
      postMessage(text)
    },
    [postMessage],
  )

  return { postMessage: stablePostMessage }
}
