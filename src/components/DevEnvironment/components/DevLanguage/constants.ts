import type { Language } from '../../../../contexts/LanguageContext'

/** 選んだ言語を残す localStorage のキー */
export const DEV_LANGUAGE_KEY = 'xrift-dev-language'

/** 言語の名前は、どの言語を選んでいても読めるよう、その言語自身で書く */
export const LANGUAGE_NAMES: Record<Language, string> = {
  ja: '日本語',
  en: 'English',
  ko: '한국어',
}

export const LANGUAGES = Object.keys(LANGUAGE_NAMES) as Language[]
