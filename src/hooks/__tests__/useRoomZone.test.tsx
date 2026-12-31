/**
 * @vitest-environment jsdom
 */
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type RoomZoneContextValue,
  type RoomZoneDefinition,
  type RoomZoneInfo,
  RoomZoneProvider,
} from '../../contexts/RoomZoneContext'
import { createRoomZoneTracker, type RoomZoneTracker } from '../../contexts/roomZoneTracker'
import { XRiftProvider } from '../../contexts/XRiftContext'
import { useCurrentRoomZone } from '../useCurrentRoomZone'
import { useRoomZone } from '../useRoomZone'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const ORIGIN = { x: 0, y: 0, z: 0 }

function Zone(props: RoomZoneDefinition) {
  useRoomZone(props)
  return null
}

describe('useRoomZone / useCurrentRoomZone', () => {
  let root: Root
  let tracker: RoomZoneTracker
  let latest: RoomZoneInfo | null | undefined

  function Probe() {
    latest = useCurrentRoomZone()
    return null
  }

  const render = (children: ReactNode) => act(() => root.render(children))
  /** 原点に 0.3 秒居たことにする */
  const stay = (fromMs = 0) =>
    act(() => {
      tracker.update(ORIGIN, fromMs)
      tracker.update(ORIGIN, fromMs + 300)
    })

  beforeEach(() => {
    root = createRoot(document.createElement('div'))
    tracker = createRoomZoneTracker()
    latest = undefined
  })

  afterEach(() => {
    act(() => root.unmount())
  })

  describe('useRoomZone', () => {
    it('マウントしている間だけ登録する', () => {
      render(
        <RoomZoneProvider value={tracker}>
          <Zone id="stage" name="03 Stage" contains={() => true} />
        </RoomZoneProvider>,
      )
      expect(tracker.getZones()).toEqual([{ id: 'stage', name: '03 Stage' }])

      render(<RoomZoneProvider value={tracker}>{null}</RoomZoneProvider>)
      expect(tracker.getZones()).toEqual([])
    })

    it('毎回新しい contains を渡しても登録し直さず、最新の contains で判定する', () => {
      const registerZone = vi.spyOn(tracker, 'registerZone')
      const show = (isInside: boolean) =>
        render(
          <RoomZoneProvider value={tracker}>
            <Zone id="stage" name="03 Stage" contains={() => isInside} />
          </RoomZoneProvider>,
        )

      show(false)
      stay()
      expect(tracker.getCurrentZone()).toBeNull()

      show(true)
      stay(1000)
      expect(tracker.getCurrentZone()?.id).toBe('stage')
      expect(registerZone).toHaveBeenCalledTimes(1)
    })

    it('id か name が変わったら登録し直す', () => {
      const show = (id: string, name: string) =>
        render(
          <RoomZoneProvider value={tracker}>
            <Zone id={id} name={name} contains={() => true} />
          </RoomZoneProvider>,
        )

      show('stage', '03 Stage')
      show('stage', '03 ステージ')
      expect(tracker.getZones()).toEqual([{ id: 'stage', name: '03 ステージ' }])
      show('hall', '03 ステージ')
      expect(tracker.getZones()).toEqual([{ id: 'hall', name: '03 ステージ' }])
    })
  })

  describe('useCurrentRoomZone', () => {
    it('部屋が変わると、使っている部品だけが再レンダーされる', () => {
      const onParentRender = vi.fn()
      function Parent() {
        onParentRender()
        return (
          <>
            <Zone id="stage" name="03 Stage" contains={() => true} />
            <Probe />
          </>
        )
      }
      render(
        <RoomZoneProvider value={tracker}>
          <Parent />
        </RoomZoneProvider>,
      )
      expect(latest).toBeNull()

      stay()
      expect(latest).toEqual({ id: 'stage', name: '03 Stage' })
      expect(onParentRender).toHaveBeenCalledTimes(1)
    })
  })

  describe('部屋に対応していない本体', () => {
    const zoneAndProbe = (
      <>
        <Zone id="stage" name="03 Stage" contains={() => true} />
        <Probe />
      </>
    )

    it('Provider の外でも例外を投げず、部屋なしになる', () => {
      render(zoneAndProbe)
      expect(latest).toBeNull()
    })

    it('XRiftProvider に roomZoneImplementation を渡さなければ、部屋なしになる', () => {
      render(<XRiftProvider baseUrl="">{zoneAndProbe}</XRiftProvider>)
      expect(latest).toBeNull()
    })
  })

  it('XRiftProvider に渡した roomZoneImplementation を使う', () => {
    render(
      <XRiftProvider baseUrl="" roomZoneImplementation={tracker}>
        <Zone id="stage" name="03 Stage" contains={() => true} />
        <Probe />
      </XRiftProvider>,
    )
    stay()
    expect(latest?.id).toBe('stage')
  })

  it('RoomZoneProvider で一部だけ差し替えられる（アイテムには読むことだけできる物を渡す）', () => {
    const readOnly: RoomZoneContextValue = { ...tracker, registerZone: () => () => {} }
    render(
      <XRiftProvider baseUrl="" roomZoneImplementation={tracker}>
        <Zone id="stage" name="03 Stage" contains={() => true} />
        <RoomZoneProvider value={readOnly}>
          <Zone id="item" name="アイテムの部屋" contains={() => true} />
          <Probe />
        </RoomZoneProvider>
      </XRiftProvider>,
    )
    stay()
    expect(tracker.getZones()).toEqual([{ id: 'stage', name: '03 Stage' }])
    expect(latest?.id).toBe('stage')
  })
})
