/**
 * @vitest-environment jsdom
 */
import ReactThreeTestRenderer from '@react-three/test-renderer'
import type { ReactNode } from 'react'
import { type Object3D, Texture, TextureLoader } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RoomZoneProvider } from '../../../contexts/RoomZoneContext'
import { createRoomZoneTracker, type RoomZoneTracker } from '../../../contexts/roomZoneTracker'
import {
  type ScreenShareContextValue,
  ScreenShareProvider,
} from '../../../contexts/ScreenShareContext'
import { XRiftProvider } from '../../../contexts/XRiftContext'
import { ScreenShareDisplay, type ScreenShareDisplayProps } from '..'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

// 本物の Text はフォントをネットワークから読み込むので、置いてあるかと visible だけが分かる物に差し替える
vi.mock('@react-three/drei', () => ({
  Text: ({ visible }: { visible?: boolean; children?: ReactNode }) => (
    <group name="guide" visible={visible} />
  ),
}))

const { act } = ReactThreeTestRenderer

const STAGE = 'stage'
const IN_STAGE = { x: 0, y: 0, z: 0 }
const IN_HALL = { x: 100, y: 0, z: 0 }
const IN_LOBBY = { x: -100, y: 0, z: 0 }

function createVideo(): HTMLVideoElement {
  const video = document.createElement('video')
  // jsdom の video は再生できない
  video.play = () => Promise.resolve()
  return video
}

describe('ScreenShareDisplay の roomZoneId', () => {
  let tracker: RoomZoneTracker
  let now: number
  let startScreenShare: ReturnType<typeof vi.fn<() => void>>
  let stopScreenShare: ReturnType<typeof vi.fn<() => void>>

  const show = async (
    props: Partial<ScreenShareDisplayProps>,
    screenShare: Partial<ScreenShareContextValue> = {},
  ) => {
    const renderer = await ReactThreeTestRenderer.create(
      <XRiftProvider baseUrl="">
        <ScreenShareProvider
          value={{
            videoElement: createVideo(),
            isSharing: false,
            startScreenShare,
            stopScreenShare,
            isRoomConnected: true,
            ...screenShare,
          }}
        >
          <RoomZoneProvider value={tracker}>
            <ScreenShareDisplay id="screen" {...props} />
          </RoomZoneProvider>
        </ScreenShareProvider>
      </XRiftProvider>,
    )

    /** いま見えているもの（描いた順）と、操作できるか */
    const read = () => {
      const [interactable, guide] = renderer.scene.instance.children[0].children as Object3D[]
      const [background, placeholder, video] = interactable.children
      return {
        background: background.visible,
        placeholder: placeholder.visible,
        video: video.visible,
        guide: guide?.visible ?? false,
        enabled: interactable.userData.enabled as boolean,
        interact: () => act(async () => interactable.userData.onInteract('screen')),
      }
    }
    return { renderer, read }
  }

  /** そこに 0.3 秒居たことにする */
  const moveTo = async (position: typeof IN_STAGE) => {
    await act(async () => {
      tracker.update(position, now)
      tracker.update(position, now + 300)
    })
    now += 1000
  }

  beforeEach(() => {
    now = 0
    tracker = createRoomZoneTracker()
    tracker.registerZone({ id: STAGE, name: '03 Stage', contains: ({ x }) => Math.abs(x) < 10 })
    tracker.registerZone({ id: 'hall', name: '04 Hall', contains: ({ x }) => x > 50 })
    startScreenShare = vi.fn<() => void>()
    stopScreenShare = vi.fn<() => void>()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('その部屋にいるときだけ、映像が映って操作できる', async () => {
    const { read } = await show({ roomZoneId: STAGE })
    expect(read()).toMatchObject({ video: false, background: true, enabled: false })

    await moveTo(IN_STAGE)
    expect(read()).toMatchObject({ video: true, background: false, enabled: true })
    await read().interact()
    expect(startScreenShare).toHaveBeenCalledTimes(1)

    await moveTo(IN_LOBBY)
    expect(read()).toMatchObject({ video: false, background: true, enabled: false })
  })

  it('ほかの部屋にいるときも、外と同じになる', async () => {
    const { read } = await show({ roomZoneId: STAGE })
    await moveTo(IN_HALL)
    expect(tracker.getCurrentZone()?.id).toBe('hall')
    expect(read()).toMatchObject({ video: false, background: true, enabled: false })
  })

  it('外では、押されても共有を始めも止めもしない（DevEnvironment は enabled を見ない）', async () => {
    const idle = await show({ roomZoneId: STAGE })
    await idle.read().interact()
    const sharing = await show({ roomZoneId: STAGE }, { isSharing: true })
    await sharing.read().interact()
    expect(startScreenShare).not.toHaveBeenCalled()
    expect(stopScreenShare).not.toHaveBeenCalled()
  })

  it('外ではガイドの文字を隠す。外すと、入ったときの読み込みでワールドが消えるので、置いたままにする', async () => {
    const { renderer, read } = await show({ roomZoneId: STAGE }, { videoElement: null })
    const guide = renderer.scene.instance.getObjectByName('guide')
    expect(guide).toBeDefined()
    expect(read().guide).toBe(false)

    await moveTo(IN_STAGE)
    expect(read().guide).toBe(true)
    expect(renderer.scene.instance.getObjectByName('guide')).toBe(guide)
  })

  it('外でもプレースホルダー画像は出す', async () => {
    vi.spyOn(TextureLoader.prototype, 'load').mockImplementation((_url, onLoad) => {
      const texture = new Texture<HTMLImageElement>()
      onLoad?.(texture)
      return texture
    })
    const { read } = await show({ roomZoneId: STAGE, placeholderImageUrl: 'poster.png' })
    expect(read()).toMatchObject({ placeholder: true, video: false, guide: false })
  })

  it('付けなければ、どこにいても今までどおり映って操作できる', async () => {
    const { read } = await show({})
    for (const position of [IN_LOBBY, IN_STAGE, IN_HALL]) {
      await moveTo(position)
      expect(read()).toMatchObject({ video: true, background: false, enabled: true })
    }
    await read().interact()
    expect(startScreenShare).toHaveBeenCalledTimes(1)
  })
})
