/**
 * @vitest-environment jsdom
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { XRiftProvider } from '../../contexts/XRiftContext'
import type { WorldAudioContextValue } from '../../contexts/WorldAudioContext'
import { useWebAudioVolume } from '../useWebAudioVolume'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const createNode = () => ({ gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() })

const createWorldAudio = () => {
  const destination = { name: 'world-destination' }
  const gainNodes: ReturnType<typeof createNode>[] = []
  const sourceNodes: ReturnType<typeof createNode>[] = []
  const context = {
    state: 'running',
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    createGain: vi.fn(() => {
      const node = createNode()
      gainNodes.push(node)
      return node
    }),
    createMediaElementSource: vi.fn(() => {
      const node = createNode()
      sourceNodes.push(node)
      return node
    }),
  }
  const implementation = {
    getContext: () => context,
    getDestination: () => destination,
  } as unknown as WorldAudioContextValue

  return { implementation, context, destination, gainNodes, sourceNodes }
}

describe('useWebAudioVolume', () => {
  let container: HTMLDivElement
  let root: Root

  const Probe = ({ element, volume }: { element: HTMLAudioElement | null; volume: number }) => {
    useWebAudioVolume(element, volume)
    return null
  }

  const render = (
    worldAudio: WorldAudioContextValue,
    element: HTMLAudioElement | null,
    volume: number,
  ) => {
    act(() => {
      root.render(
        <XRiftProvider baseUrl="" worldAudioImplementation={worldAudio}>
          <Probe element={element} volume={volume} />
        </XRiftProvider>,
      )
    })
  }

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it('注入された context で source -> gain -> 出口 とつなぎ、音量を入れる', () => {
    const { implementation, context, destination, gainNodes, sourceNodes } = createWorldAudio()
    const element = document.createElement('audio')

    render(implementation, element, 0.4)

    expect(context.createMediaElementSource).toHaveBeenCalledWith(element)
    expect(sourceNodes[0].connect).toHaveBeenCalledWith(gainNodes[0])
    expect(gainNodes[0].connect).toHaveBeenCalledWith(destination)
    expect(gainNodes[0].gain.value).toBeCloseTo(0.4)
  })

  it('音量を変えてもつなぎ直さず、gain だけ変える', () => {
    const { implementation, context, gainNodes } = createWorldAudio()
    const element = document.createElement('audio')

    render(implementation, element, 0.4)
    render(implementation, element, 0.9)

    expect(context.createMediaElementSource).toHaveBeenCalledTimes(1)
    expect(gainNodes[0].connect).toHaveBeenCalledTimes(1)
    expect(gainNodes[0].gain.value).toBeCloseTo(0.9)
  })

  it('外すときは出口から切るだけで、共有の context は close しない', () => {
    const { implementation, context, gainNodes, sourceNodes } = createWorldAudio()
    const element = document.createElement('audio')

    render(implementation, element, 1)
    render(implementation, null, 1)

    expect(gainNodes[0].disconnect).toHaveBeenCalledTimes(1)
    expect(sourceNodes[0].disconnect).not.toHaveBeenCalled()
    expect(context.close).not.toHaveBeenCalled()
  })

  it('同じ要素をもう一度つなぐときは、source を作り直さない', () => {
    const { implementation, context, destination, gainNodes } = createWorldAudio()
    const element = document.createElement('audio')

    render(implementation, element, 1)
    render(implementation, null, 1)
    render(implementation, element, 0.5)

    expect(context.createMediaElementSource).toHaveBeenCalledTimes(1)
    expect(gainNodes).toHaveLength(1)
    expect(gainNodes[0].connect).toHaveBeenCalledTimes(2)
    expect(gainNodes[0].connect).toHaveBeenLastCalledWith(destination)
    expect(gainNodes[0].gain.value).toBeCloseTo(0.5)
  })

  it('止まっている context は resume する', () => {
    const { implementation, context } = createWorldAudio()
    context.state = 'suspended'

    render(implementation, document.createElement('audio'), 1)

    expect(context.resume).toHaveBeenCalledTimes(1)
  })
})
