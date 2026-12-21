import { createRoot } from 'react-dom/client'
import { initAudio } from '../audio/player'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { App } from './App'
import { initPhoneUi } from './phoneUi'
import './styles.css'

initAudio()
initPhoneUi()

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
)
