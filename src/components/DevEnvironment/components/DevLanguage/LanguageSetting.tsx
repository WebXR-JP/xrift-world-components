import { useSyncExternalStore } from 'react'
import { DEFAULT_LANGUAGE } from '../../../../contexts/LanguageContext'
import { toggleDescriptionStyle, toggleLabelStyle } from '../DevDashboard/styles'
import { LANGUAGE_NAMES, LANGUAGES } from './constants'
import type { DevLanguageStore } from './store'
import { languageButtonsStyle, languageButtonStyle, languageOptionStyle } from './styles'

interface Props {
  store: DevLanguageStore
}

/** ダッシュボードの「言語」。選んだ言語が useLanguage() と部品の既定の文に効く */
export function LanguageSetting({ store }: Props) {
  const current = useSyncExternalStore(store.subscribe, store.getLanguage, () => DEFAULT_LANGUAGE)
  return (
    <div style={languageOptionStyle}>
      <div style={toggleLabelStyle}>
        <span>言語（Language）</span>
        <span style={toggleDescriptionStyle}>useLanguage() が返す値と、部品の既定の文を切り替える</span>
      </div>
      <div style={languageButtonsStyle} role="group" aria-label="言語（Language）">
        {LANGUAGES.map((language) => (
          <button
            key={language}
            type="button"
            lang={language}
            style={languageButtonStyle(language === current)}
            onClick={() => store.setLanguage(language)}
            aria-pressed={language === current}
          >
            {LANGUAGE_NAMES[language]}
          </button>
        ))}
      </div>
    </div>
  )
}
