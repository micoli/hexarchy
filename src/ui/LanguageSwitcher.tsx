import { useI18n } from '../i18n/language'

export const LanguageSwitcher = () => {
  const { language, setLanguage, t } = useI18n()
  return (
    <button className="chip" aria-label={t.language} onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}>
      {language === 'fr' ? 'EN' : 'FR'}
    </button>
  )
}
