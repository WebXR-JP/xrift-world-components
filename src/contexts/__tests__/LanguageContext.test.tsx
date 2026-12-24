/**
 * @vitest-environment jsdom
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { type Language, useLanguage } from '../LanguageContext'
import { XRiftProvider } from '../XRiftContext'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe('useLanguage', () => {
  let container: HTMLDivElement
  let root: Root
  let latest: Language | null

  const Probe = () => {
    latest = useLanguage()
    return null
  }

  const render = (language?: Language) => {
    act(() => {
      root.render(
        <XRiftProvider baseUrl="" language={language}>
          <Probe />
        </XRiftProvider>,
      )
    })
  }

  beforeEach(() => {
    latest = null
    container = document.createElement('div')
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
  })

  it('言語が渡されなければ日本語', () => {
    render()
    expect(latest).toBe('ja')
  })

  it('XRiftProvider の外でも日本語を返す', () => {
    act(() => root.render(<Probe />))
    expect(latest).toBe('ja')
  })

  it('渡された言語が変わると、新しい言語を受け取る', () => {
    render('en')
    expect(latest).toBe('en')
    render('ko')
    expect(latest).toBe('ko')
  })
})
