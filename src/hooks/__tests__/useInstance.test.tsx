/**
 * @vitest-environment jsdom
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfirmContext } from '../../contexts/ConfirmContext'
import { InstanceContext, type InstanceInfo } from '../../contexts/InstanceContext'
import { type Language, LanguageContext } from '../../contexts/LanguageContext'
import { useInstance } from '../useInstance'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const INFO = {
  id: 'i1',
  name: 'Room A',
  currentUsers: 3,
  maxCapacity: 20,
  world: { id: 'w1', name: 'Lobby', thumbnailUrl: null },
} as unknown as InstanceInfo

const requestConfirm = vi.fn(async () => false)
const instanceValue = {
  getInstanceInfo: async () => INFO,
  navigateToInstance: vi.fn(),
  navigateToWorld: vi.fn(),
}

describe('useInstance の移動の確認', () => {
  let root: Root
  let navigate: () => Promise<void>

  const Probe = () => {
    navigate = useInstance('i1').navigateWithConfirm
    return null
  }

  const confirmIn = async (language: Language) => {
    await act(async () => {
      root.render(
        <LanguageContext.Provider value={language}>
          <InstanceContext.Provider value={instanceValue}>
            <ConfirmContext.Provider value={{ requestConfirm }}>
              <Probe />
            </ConfirmContext.Provider>
          </InstanceContext.Provider>
        </LanguageContext.Provider>,
      )
    })
    await act(() => navigate())
  }

  beforeEach(() => {
    requestConfirm.mockClear()
    root = createRoot(document.createElement('div'))
  })

  afterEach(() => {
    act(() => root.unmount())
  })

  it('日本語の文はこれまでと同じ', async () => {
    await confirmIn('ja')
    expect(requestConfirm).toHaveBeenLastCalledWith({
      title: 'Lobby',
      message: '「Room A」に移動しますか？\n👥 3/20',
      confirmLabel: '移動する',
      cancelLabel: 'キャンセル',
    })
  })

  it('言語を切り替えると、次の確認から新しい言語で出す', async () => {
    await confirmIn('ja')
    await confirmIn('en')
    expect(requestConfirm).toHaveBeenLastCalledWith({
      title: 'Lobby',
      message: 'Go to "Room A"?\n👥 3/20',
      confirmLabel: 'Go',
      cancelLabel: 'Cancel',
    })
  })
})
