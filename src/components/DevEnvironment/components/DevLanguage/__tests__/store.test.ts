/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEV_LANGUAGE_KEY } from '../constants'
import { createDevLanguageStore } from '../store'

describe('createDevLanguageStore', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('はじめは日本語', () => {
    expect(createDevLanguageStore().getLanguage()).toBe('ja')
  })

  it('選んだ言語を知らせ、作り直しても残す', () => {
    const store = createDevLanguageStore()
    const listener = vi.fn()
    store.subscribe(listener)
    store.setLanguage('ko')
    expect(store.getLanguage()).toBe('ko')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(createDevLanguageStore().getLanguage()).toBe('ko')
  })

  it('同じ言語を選び直しても知らせない', () => {
    const store = createDevLanguageStore()
    const listener = vi.fn()
    store.subscribe(listener)
    store.setLanguage('ja')
    expect(listener).not.toHaveBeenCalled()
  })

  it('保存された値が知らない言語なら日本語に戻す', () => {
    window.localStorage.setItem(DEV_LANGUAGE_KEY, 'fr')
    expect(createDevLanguageStore().getLanguage()).toBe('ja')
  })
})
