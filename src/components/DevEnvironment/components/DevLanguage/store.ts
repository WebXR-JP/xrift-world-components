import { DEFAULT_LANGUAGE, type Language } from '../../../../contexts/LanguageContext'
import { DEV_LANGUAGE_KEY, LANGUAGES } from './constants'

/**
 * DevEnvironment 用の画面の言語のストア（React 非依存）。
 * 本番ではプラットフォームの言語設定が渡る。開発中は、ダッシュボードで切り替えて各言語の見た目を確かめる。
 * ワールドを直してリロードするたびに選び直さなくてよいよう、localStorage に残す
 */
export interface DevLanguageStore {
  subscribe: (listener: () => void) => () => void
  getLanguage: () => Language
  setLanguage: (language: Language) => void
}

function readLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(DEV_LANGUAGE_KEY)
    return LANGUAGES.find((language) => language === saved) ?? DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

function writeLanguage(language: Language): void {
  try {
    window.localStorage.setItem(DEV_LANGUAGE_KEY, language)
  } catch {
    // 保存できなくても、開いている間は切り替えられればよい
  }
}

export function createDevLanguageStore(): DevLanguageStore {
  let current = readLanguage()
  const listeners = new Set<() => void>()

  return {
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getLanguage: () => current,
    setLanguage: (language) => {
      if (language === current) return
      current = language
      writeLanguage(language)
      for (const listener of listeners) listener()
    },
  }
}
