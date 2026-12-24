import { createContext, useContext } from 'react'

/** 画面の言語 */
export type Language = 'ja' | 'en' | 'ko'

/** プラットフォームが言語を渡さないときの言語 */
export const DEFAULT_LANGUAGE: Language = 'ja'

/**
 * 画面の言語を提供する Context
 * このパッケージの部品が自分で持つ文（「画面共有を開始」など）を、選ばれた言語で出すために使う。
 * XRiftProvider の外で使われた部品も描けるよう、既定値を持つ
 */
export const LanguageContext = createContext<Language>(DEFAULT_LANGUAGE)

/**
 * XRift で選ばれている言語を取得する hook。ワールドやアイテムの文・画像・音声を言語ごとに出し分けるときに使う。
 * 見ている人それぞれの設定を返す（インスタンスの全員で同じとは限らない）。切り替わると再レンダーで受け取れる。
 *
 * useInstanceState など全員で共有する値には、訳した文ではなく id などを入れ、出すときに言語を選ぶ。
 * 訳した文を入れると、書き込んだ人の言語が全員に出てしまう
 *
 * @example
 * ```tsx
 * const WELCOME: Record<Language, string> = { ja: 'ようこそ', en: 'Welcome', ko: '환영합니다' }
 *
 * const Sign = () => {
 *   const language = useLanguage()
 *   return <Text>{WELCOME[language]}</Text>
 * }
 * ```
 */
export const useLanguage = (): Language => useContext(LanguageContext)
