/**
 * @vitest-environment jsdom
 */
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMutedUserIds } from '../MutedUserIdsContext'
import { type UsersContextValue, useUsers } from '../UsersContext'
import { XRiftProvider } from '../XRiftContext'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe('useMutedUserIds', () => {
  let container: HTMLDivElement
  let root: Root
  let latest: ReadonlySet<string> | null
  const onRender = vi.fn()

  const Probe = () => {
    latest = useMutedUserIds()
    onRender()
    return null
  }
  // プラットフォームと同じく、描き直しても同じ要素を渡し続ける
  const probe = <Probe />

  const render = (mutedUserIds?: ReadonlySet<string>, children: ReactNode = probe) => {
    act(() => {
      root.render(
        <XRiftProvider baseUrl="" mutedUserIds={mutedUserIds}>
          {children}
        </XRiftProvider>,
      )
    })
  }

  beforeEach(() => {
    latest = null
    onRender.mockClear()
    container = document.createElement('div')
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
  })

  it('渡されなければ誰も入っていない。描き直しても同じ Set を返す', () => {
    render()
    const first = latest
    expect(first?.size).toBe(0)

    render()
    expect(latest).toBe(first)
    expect(onRender).toHaveBeenCalledTimes(1)
  })

  it('XRiftProvider の外でも例外を投げず、空の Set を返す', () => {
    act(() => root.render(<Probe />))
    expect(latest?.size).toBe(0)
  })

  it('Set が差し替わると、新しい一覧を受け取る', () => {
    render(new Set(['me']))
    expect(latest?.has('me')).toBe(true)

    render(new Set(['someone']))
    expect(latest?.has('me')).toBe(false)
    expect(latest?.has('someone')).toBe(true)
  })

  it('同じ Set を渡し続ける間は再レンダーしない', () => {
    const mutedUserIds = new Set(['me'])
    render(mutedUserIds)
    render(mutedUserIds)
    expect(onRender).toHaveBeenCalledTimes(1)
  })

  it('一覧が変わっても、useUsers だけを使う部品は再レンダーしない', () => {
    const onUsersRender = vi.fn()
    const UsersProbe = () => {
      useUsers()
      onUsersRender()
      return null
    }
    const usersImplementation: UsersContextValue = {
      localUser: { id: 'me', displayName: 'Me', avatarUrl: null, isGuest: false },
      remoteUsers: [],
      getMovement: () => undefined,
      getLocalMovement: () => {
        throw new Error('使わない')
      },
    }
    const children = <UsersProbe />
    const show = (mutedUserIds: ReadonlySet<string>) =>
      act(() => {
        root.render(
          <XRiftProvider
            baseUrl=""
            usersImplementation={usersImplementation}
            mutedUserIds={mutedUserIds}
          >
            {children}
          </XRiftProvider>,
        )
      })

    show(new Set())
    show(new Set(['me']))
    expect(onUsersRender).toHaveBeenCalledTimes(1)
  })
})
