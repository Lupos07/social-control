import { createRoot } from 'react-dom/client'
import App from './App'
import './themes.css'
import './styles.css'
import { applyTheme, loadTheme } from './theme'

applyTheme(loadTheme())

// Ohne StrictMode: der Player speichert beim Schließen die Position und soll das genau einmal tun.
createRoot(document.getElementById('root')!).render(<App />)
