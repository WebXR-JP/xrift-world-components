/**
 * @vitest-environment jsdom
 */
import { act, type ReactNode, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  InstanceStateContext,
  type InstanceStateContextValue,
  InstanceStateProvider,
  useInstanceStateContext,
} from '../../contexts/InstanceStateContext'
import { useInstanceState } from '../useInstanceState'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const last = (values: unknown[]) => values[values.length - 1]

/** 描画のたびに値を記録する部品 */
const createProbe = (stateId: string) => {
  const values: unknown[] = []
  const api: { set?: (state: unknown) => void } = {}
  const Probe = () => {
    const [value, setValue] = useInstanceState<unknown>(stateId, 'initial')
    values.push(value)
    api.set = setValue
    return null
  }
  return { Probe, values, api }
}

describe('useInstanceState', () => {
  let root: Root

  beforeEach(() => {
    root = createRoot(document.createElement('div'))
  })

  afterEach(() => {
    act(() => root.unmount())
  })

  /** xrift-frontend と同じく、状態が変わるたびに states を新しい Map に差し替える */
  const setup = (children: ReactNode, entries: [string, unknown][] = []) => {
    let states = new Map(entries)
    const sendState = vi.fn((stateId: string, payload: unknown) => receive(stateId, payload))
    const render = () =>
      root.render(
        <InstanceStateProvider implementation={{ states, sendState }}>{children}</InstanceStateProvider>,
      )
    function receive(stateId: string, payload: unknown) {
      states = new Map(states).set(stateId, payload)
      render()
    }
    act(render)
    return { sendState, receive: (id: string, payload: unknown) => act(() => receive(id, payload)) }
  }

  it('自分の stateId の値が届くと 1 回だけ再レンダーし、ほかの状態では再レンダーしない', () => {
    const door = createProbe('door')
    const lamp = createProbe('lamp')
    const { receive } = setup(
      <>
        <door.Probe />
        <lamp.Probe />
      </>,
    )
    door.values.length = 0
    lamp.values.length = 0

    receive('door', 'open')
    receive('score', 1)
    receive('score', 2)

    expect(door.values).toEqual(['open'])
    expect(lamp.values).toEqual([])
  })

  it('マウントした時点で届いている値から始まる', () => {
    const door = createProbe('door')
    setup(<door.Probe />, [['door', 'open']])

    expect(door.values[0]).toBe('open')
  })

  it('更新すると自分にすぐ反映し、最新の実装の sendState で送る', () => {
    const door = createProbe('door')
    const { sendState, receive } = setup(<door.Probe />)
    receive('door', 1)

    act(() => door.api.set?.((prev: number) => prev + 1))

    expect(last(door.values)).toBe(2)
    expect(sendState).toHaveBeenCalledWith('door', 2)
  })

  it('同じ stateId を使う部品どうしは同じ値になる', () => {
    const a = createProbe('door')
    const b = createProbe('door')
    setup(
      <>
        <a.Probe />
        <b.Probe />
      </>,
    )

    act(() => a.api.set?.('open'))

    expect(last(b.values)).toBe('open')
  })

  it('InstanceStateContext だけを渡しても値が届く', () => {
    const door = createProbe('door')
    const render = (value: InstanceStateContextValue) =>
      act(() =>
        root.render(
          <InstanceStateContext.Provider value={value}>
            <door.Probe />
          </InstanceStateContext.Provider>,
        ),
      )
    render({ states: new Map(), sendState: vi.fn() })
    render({ states: new Map([['door', 'open']]), sendState: vi.fn() })

    expect(last(door.values)).toBe('open')
  })

  it('useInstanceStateContext は、どの状態が変わっても再レンダーされる（XRift Studio が頼っている）', () => {
    const seen: unknown[] = []
    const Reader = () => {
      seen.push(useInstanceStateContext().states.get('door'))
      return null
    }
    const { receive } = setup(<Reader />)

    receive('door', 'open')

    expect(seen).toEqual([undefined, 'open'])
  })

  it('状態が届くのと同時に現れた部品も、最初から届いた値で描く', () => {
    const item = createProbe('item')
    const List = () => (useInstanceStateContext().states.has('item') ? <item.Probe /> : null)
    const { receive } = setup(<List />)

    receive('item', 'ready')

    expect(item.values[0]).toBe('ready')
  })

  it('続けて更新しても 1 回ずつ順に送り、描画の途中では送らない', () => {
    const onError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const count = createProbe('count')
    const { sendState, receive } = setup(
      <StrictMode>
        <count.Probe />
      </StrictMode>,
    )
    receive('count', 0)
    const increment = () => count.api.set?.((prev: number) => prev + 1)

    act(() => {
      increment()
      increment()
      increment()
      // 描画を待たずに送り終えている
      expect(sendState.mock.calls).toEqual([
        ['count', 1],
        ['count', 2],
        ['count', 3],
      ])
    })

    expect(last(count.values)).toBe(3)
    expect(sendState).toHaveBeenCalledTimes(3)
    expect(onError).not.toHaveBeenCalled()
    onError.mockRestore()
  })
})
