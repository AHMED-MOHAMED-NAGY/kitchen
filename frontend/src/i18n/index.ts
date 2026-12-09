import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { translations } from './translations'
import type { SupportedLanguage } from '../types'

const resources = {
  ar: { translation: translations.ar },
  en: { translation: translations.en },
  tr: { translation: translations.tr },
}

const savedLanguage = (localStorage.getItem('preferred_language') as SupportedLanguage) || 'ar'

i18n.use(initReactI18next).init({
  resources,
  lng: savedLanguage,
  fallbackLng: 'ar',
  interpolation: {
    escapeValue: false,
  },
})

export const applyDocumentDirection = (lang: SupportedLanguage) => {
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.dir = dir
  document.documentElement.lang = lang
}

// Set initial document direction
applyDocumentDirection(savedLanguage)

// Update document direction on language change
i18n.on('languageChanged', (lng: string) => {
  const lang = (lng === 'ar' || lng === 'en' || lng === 'tr' ? lng : 'ar') as SupportedLanguage
  localStorage.setItem('preferred_language', lang)
  applyDocumentDirection(lang)
})

export default i18n
