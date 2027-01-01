import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Sicherheitsrichtlinie: nur eigene Skripte und Styles; Verbindungen nur zur YouTube-Schnittstelle;
// Videos nur über den datenschutzfreundlichen YouTube-Player; Bilder nur von YouTube.
// Wird nur in die fertige App eingefügt (der lokale Testserver braucht Inline-Styles).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' https://i.ytimg.com https://yt3.ggpht.com",
  'connect-src https://www.googleapis.com',
  'frame-src https://www.youtube-nocookie.com',
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "manifest-src 'self'"
].join('; ')

const csp = (): Plugin => ({
  name: 'csp',
  apply: 'build',
  transformIndexHtml: html =>
    html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`)
})

// Relative Pfade: Die App funktioniert unter jeder Adresse und jedem Repository-Namen
// (z. B. https://NUTZERNAME.github.io/REPOSITORY/ oder einer eigenen Domain).
export default defineConfig({
  base: './',
  plugins: [react(), csp()],
  build: { sourcemap: false }
})
