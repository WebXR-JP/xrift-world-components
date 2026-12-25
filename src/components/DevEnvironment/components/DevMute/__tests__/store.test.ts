/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEV_MUTED_KEY } from '../constants'
import { createDevMuteStore } from '../store'

describe('createDevMuteStore', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('はじめはミュートしていない', () => {
    expect(createDevMuteStore().isMuted()).toBe(false)
  })

  it('切り替えるたびに知らせ、作り直しても残す', () => {
    const store = createDevMuteStore()
    const listener = vi.fn()
    store.subscribe(listener)

    store.toggleMuted()
    expect(store.isMuted()).toBe(true)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(createDevMuteStore().isMuted()).toBe(true)

    store.toggleMuted()
    expect(store.isMuted()).toBe(false)
    expect(listener).toHaveBeenCalledTimes(2)
    expect(createDevMuteStore().isMuted()).toBe(false)
  })

  it('購読をやめたら知らせない', () => {
    const store = createDevMuteStore()
    const listener = vi.fn()
    store.subscribe(listener)()
    store.toggleMuted()
    expect(listener).not.toHaveBeenCalled()
  })

  it('保存された値が読めないものならミュートしていない扱い', () => {
    window.localStorage.setItem(DEV_MUTED_KEY, 'yes')
    expect(createDevMuteStore().isMuted()).toBe(false)
  })
})
