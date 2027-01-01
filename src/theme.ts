// Farbschemata: nur die Darstellung, keine Regeln – deshalb jederzeit änderbar.
export type Theme = { id: string; name: string; light: boolean; bg: string }

export const THEMES: Theme[] = [
  { id: 'nacht', name: 'Nacht', light: false, bg: '#05060f' },
  { id: 'ozean', name: 'Ozean', light: false, bg: '#03111a' },
  { id: 'wald', name: 'Wald', light: false, bg: '#060d09' },
  { id: 'violett', name: 'Violett', light: false, bg: '#090617' },
  { id: 'glut', name: 'Glut', light: false, bg: '#0e0806' },
  { id: 'oled', name: 'Schwarz', light: false, bg: '#000000' },
  { id: 'weiss', name: 'Weiß', light: true, bg: '#ffffff' },
  { id: 'himmel', name: 'Himmel', light: true, bg: '#eff3fb' },
  { id: 'rose', name: 'Rosé', light: true, bg: '#fbf0f2' },
]
const KEY = 'sc.theme'
const find = (id: unknown) => THEMES.find(t => t.id === id)

export function loadTheme(): string {
  try {
    const id = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return find(id)?.id ?? THEMES[0].id
  } catch {
    return THEMES[0].id
  }
}

export function applyTheme(id: string) {
  const t = find(id) ?? THEMES[0]
  document.documentElement.dataset.theme = t.id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg)
  document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.setAttribute('content', t.light ? 'default' : 'black-translucent')
}

export function setTheme(id: string) {
  const t = find(id)
  if (!t) return
  try { localStorage.setItem(KEY, JSON.stringify(t.id)) } catch { /* ignorieren */ }
  applyTheme(t.id)
}
