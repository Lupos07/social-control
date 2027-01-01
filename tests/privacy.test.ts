import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../src/retention.ts'
import * as B from '../src/backup.ts'
import * as L from '../src/library.ts'
import * as P from '../src/recommend.ts'
import * as S from '../src/storage.ts'
import { sanitize } from '../src/rules.ts'
import { refreshChannels, refreshVideos } from '../src/youtube.ts'
import { CH, CH2, DAY, NOW, Status, apiVideo, mockApi, mockStorage, video } from './helpers.ts'

const PL = 'a'.repeat(16)
const list = (...items: any[]) => [{ id: PL, name: 'Liste', at: 1, items }]
const prog = (v: any, t = 300, at = NOW) => ({ [v.id]: { t, d: v.duration, at, v } })

test('Nach 25 Tagen fällig, nach 30 Tagen ohne Neuladen bleiben nur die Kennungen', () => {
  const fresh = video('a', { fetchedAt: NOW - 24 * DAY }), due = video('b', { fetchedAt: NOW - 26 * DAY }), old = video('c', { fetchedAt: NOW - 30 * DAY })
  assert.deepEqual(T.dueVideoIds(prog(due), list(fresh, due, old), NOW), [due.id, old.id])
  const [pl] = T.purgePlaylists(list(fresh, due, old), NOW)
  assert.deepEqual(pl.items.map(v => v.title), [fresh.title, due.title, ''])
  const { id, channelId, fromAllUploads, ...rest } = pl.items[2]
  assert.equal(id, old.id); assert.equal(channelId, CH); assert.equal(fromAllUploads, false)
  assert.ok(Object.values(rest).every(x => !x), 'keine weiteren Angaben übrig')
  const p = T.purgeProgress(prog(old), NOW)[old.id]
  assert.equal(p.v.title, ''); assert.equal(p.d, 0)
  assert.equal(L.sanitizeProgress({ [old.id]: p })[old.id].t, 300, 'Position bleibt erhalten')
  const ch = { id: CH, title: 'K', handle: '@k', thumb: 'x', fetchedAt: NOW - 31 * DAY }
  assert.deepEqual(T.purgeChannels([ch], NOW), [{ id: CH, title: '', handle: '', thumb: '', fetchedAt: 0 }])
})

test('Ältere Daten ohne Zeitstempel sind sofort fällig, aber nicht sofort weg', () => {
  const { fetchedAt: _f, ...legacy } = video('a')
  const pl = L.sanitizePlaylists(list(legacy), NOW)
  assert.equal(T.dueVideoIds({}, pl, NOW).length, 1)
  assert.equal(T.purgePlaylists(pl, NOW)[0].items[0].title, legacy.title)
  assert.ok(L.sanitizePlaylists(list(video('a', { fetchedAt: NOW + 99 * DAY })), NOW)[0].items[0].fetchedAt <= NOW, 'Zukunft zählt nicht')
})

test('Auffrischen: neue Angaben, Gelöschtes verschwindet, bei Abbruch bleibt der Rest', async () => {
  const a = video('a', { fromAllUploads: true, fetchedAt: 1 }), gone = video('g', { fetchedAt: 1 })
  mockApi((_p, q) => ({ items: q.get('id')!.split(',').filter(x => x[0] !== 'g').map(id => apiVideo(id, { live: 'live' })) }))
  const r = await refreshVideos([a.id, gone.id], 'k')
  const [pl] = T.renewPlaylists(list(a, gone), r)
  assert.deepEqual(pl.items.map(v => v.title), ['Neu ' + a.id]); assert.equal(pl.items[0].fromAllUploads, true); assert.ok(pl.items[0].fetchedAt >= NOW)
  assert.deepEqual(Object.keys(T.renewProgress({ ...prog(a), ...prog(gone) }, r)), [a.id])
  assert.equal(T.renewProgress({ [a.id]: { t: 300, d: 0, at: 1, v: T.bareVideo(a) } }, r)[a.id].d, 600)

  let n = 0
  mockApi((_p, q) => (++n === 1 ? { items: q.get('id')!.split(',').map(id => apiVideo(id)) } : new Status(403, 'quotaExceeded')))
  const many = Array.from({ length: 60 }, (_, i) => video('v' + i))
  const part = await refreshVideos(many.map(v => v.id), 'k')
  assert.ok(part.error); assert.equal(part.asked.size, 50)
  assert.equal(T.renewPlaylists(list(...many), part)[0].items.length, 60)
})

test('Nicht mehr vorhandene Kanäle bleiben als Kennung in der Liste', async () => {
  mockApi(() => ({ items: [{ id: CH, snippet: { title: 'Neu' } }] }))
  const c = (id: string) => ({ id, title: 'Alt', handle: '', thumb: '', fetchedAt: 1 })
  assert.deepEqual(T.renewChannels([c(CH), c(CH2)], await refreshChannels([CH, CH2], 'k')).map(x => [x.id, x.title]), [[CH, 'Neu'], [CH2, '']])
})

test('Verlauf 12 Monate, Gesehen-Markierungen 180 Tage', () => {
  assert.deepEqual(Object.keys(T.purgeProgress({ ...prog(video('a'), 1, NOW - 366 * DAY), ...prog(video('b'), 1, NOW - 300 * DAY) }, NOW)), [video('b').id])
  const p = { ...P.emptyProfile(NOW), seen: { [video('a').id]: NOW - 181 * DAY, [video('b').id]: NOW - 10 * DAY } }
  assert.deepEqual(Object.keys(T.purgeProfile(p, NOW).seen), [video('b').id])
})

const data = (): B.BackupData => ({
  settings: sanitize({ limits: { enabled: true, same: { budget: 75 } }, content: { channels: [{ id: CH, title: 'Geheimer Titel' }] } }),
  playlists: list(video('a')), progress: prog(video('b')), profile: P.recordWatch(P.emptyProfile(NOW), video('b', { title: 'Galaxien' }), 200, NOW), theme: 'ozean'
})

test('Export: kein API-Schlüssel, keine YouTube-Titel; Import stellt alles andere wieder her', () => {
  const m = mockStorage()
  S.storeApiKey('K'.repeat(39))
  const text = B.buildBackup(data())
  assert.ok(m.get('sc.apiKey')); assert.ok(!text.includes('K'.repeat(39))); assert.ok(!/apiKey|Geheimer Titel|Titel a/.test(text))
  const b = B.parseBackup(text)
  assert.equal(b.settings.limits.same.budget, 75); assert.equal(b.settings.content.channels[0].id, CH)
  assert.equal(b.playlists[0].items[0].id, video('a').id); assert.equal(b.progress[video('b').id].t, 300)
  assert.ok(b.profile.words['galaxien'] > 0); assert.equal(b.theme, 'ozean')
  assert.deepEqual(T.dueVideoIds(b.progress, b.playlists, NOW).sort(), [video('a').id, video('b').id].sort())
})

test('Import: fremde, kaputte und bösartige Dateien', () => {
  for (const t of ['', 'x', '[]', 'null', '{"app":"andere"}']) assert.throws(() => B.parseBackup(t), /keine Exportdatei/)
  assert.throws(() => B.parseBackup('{"app":"social-control","format":2}'), /neueren Version/)
  const e = B.parseBackup(`{"app":"social-control","format":1,"__proto__":{"p":1},"settings":{"content":{"channels":[{"id":"<img>"}]}},"playlists":[{"id":"../x"}],"progress":{"bad":{}},"theme":{}}`)
  assert.equal(e.settings.content.channels.length + e.playlists.length + Object.keys(e.progress).length, 0)
  assert.equal(e.theme, ''); assert.equal(({} as any).p, undefined)
})

test('Import ergänzt, statt zu überschreiben', () => {
  const merged = B.mergePlaylists(list(video('a')), [{ ...list(T.bareVideo(video('a')), T.bareVideo(video('c')))[0], name: 'Anders' }])
  assert.equal(merged.length, 1); assert.equal(merged[0].name, 'Liste')
  assert.deepEqual(merged[0].items.map(v => v.title), [video('a').title, ''])
  const mp = B.mergeProgress(prog(video('a'), 100, 1000), { [video('a').id]: { t: 200, d: 0, at: 2000, v: T.bareVideo(video('a')) } })
  assert.equal(mp[video('a').id].t, 200); assert.equal(mp[video('a').id].v.title, video('a').title)
})

test('Zustimmung und vollständiges Löschen', () => {
  const m = mockStorage()
  assert.equal(S.hasConsent(), false)
  S.giveConsent(); assert.equal(S.hasConsent(), true)
  m.set('sc.consent', '{"version":"alt"}'); assert.equal(S.hasConsent(), false, 'neue Fassung fragt erneut')
  S.giveConsent(); S.revokeConsent(); assert.equal(S.hasConsent(), false)
  S.storeApiKey('K'.repeat(39)); S.storePlaylists([]); m.set('sc.theme', '"wald"'); m.set('anderes-projekt', '1')
  S.wipeAll()
  assert.deepEqual([...m.keys()], ['anderes-projekt'])
})
