import { createContext, useContext } from 'react'

/** 画面の言語 */
export type Language = 'ja' | 'en' | 'ko'

/** プラットフォームが言語を渡さないとき（DevEnvironment など）の言語 */
export const DEFAULT_LANGUAGE: Language = 'ja'

/**
 * 画面の言語を提供する Context
 * このパッケージの部品が自分で持つ文（「画面共有を開始」など）を、選ばれた言語で出すために使う。
 * XRiftProvider の外で使われた部品も描けるよう、既定値を持つ
 */
export const LanguageContext = createContext<Language>(DEFAULT_LANGUAGE)

/** 画面の言語を取得する hook。切り替わると再レンダーで受け取れる */
export const useLanguage = (): Language => useContext(LanguageContext)
