/**
 * @vitest-environment jsdom
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useChat } from '../../hooks/useChat'
import { ChatProvider, type ChatContextValue } from '../ChatContext'
import { XRiftProvider } from '../XRiftContext'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe('useChat', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement('div')
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
  })

  it('注入した実装の postMessage に渡す', () => {
    const impl: ChatContextValue = { postMessage: vi.fn() }
    let post: ((text: string) => void) | undefined
    const Probe = () => {
      post = useChat().postMessage
      return null
    }

    act(() => {
      root.render(
        <ChatProvider value={impl}>
          <Probe />
        </ChatProvider>,
      )
    })
    post?.('ゴール！')

    expect(impl.postMessage).toHaveBeenCalledWith('ゴール！')
  })

  it('XRiftProvider に実装を渡さなければ、既定の実装（console.log）が使われる', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    let post: ((text: string) => void) | undefined
    const Probe = () => {
      post = useChat().postMessage
      return null
    }

    act(() => {
      root.render(
        <XRiftProvider baseUrl="/">
          <Probe />
        </XRiftProvider>,
      )
    })
    post?.('hello')

    expect(log).toHaveBeenCalledWith('[Chat] postMessage called', 'hello')
    log.mockRestore()
  })

  it('Provider の外で使うと例外を投げる', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const Probe = () => {
      useChat()
      return null
    }

    expect(() => act(() => root.render(<Probe />))).toThrow('useChatContext must be used within ChatProvider')
    error.mockRestore()
  })
})
