import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as Y from '../src/youtube.ts'
import { CH, CH2, DAY, NOW, Status, apiVideo, mockApi, video } from './helpers.ts'

const chan = (id: string, title = 'K') => ({ id, title, handle: '', thumb: '', fetchedAt: NOW })

test('Dauer lesen', () => {
  assert.equal(Y.parseDuration('PT1H2M3S'), 3723); assert.equal(Y.parseDuration('P1DT1S'), 86401); assert.equal(Y.parseDuration('bad'), 0)
})

test('Kanal finden, unsinnige Eingaben und falsche Schlüssel melden', async () => {
  const { calls } = mockApi((_p, q) => q.get('key') === 'gut' ? { items: [{ id: CH, snippet: { title: 'Kurz', customUrl: '@kurz', thumbnails: { default: { url: 'https://evil.example/x' } } } }] } : new Status(400, 'keyInvalid'))
  const c = await Y.findChannel('https://www.youtube.com/@kurz/videos', 'gut')
  assert.equal(c.id, CH); assert.equal(c.thumb, ''); assert.ok(c.fetchedAt > 0); assert.ok(calls[0].includes('forHandle=%40kurz'))
  await assert.rejects(Y.findChannel('@kurz', 'falsch'), /abgelehnt/)
  await assert.rejects(Y.findChannel('a b"><img', 'gut'), /gültiges/)
})

test('Feed: toter Kanal wird übersprungen, Live-Videos fehlen, höchstens 6 Abrufe gleichzeitig', async () => {
  const DEAD = 'UC' + 'd'.repeat(22)
  mockApi((p, q) => {
    if (p === 'playlistItems') return q.get('playlistId')!.endsWith('d'.repeat(22)) ? new Status(404, 'playlistNotFound') : { items: [{ contentDetails: { videoId: 'AAAAAAAAAAA' } }, { contentDetails: { videoId: 'LLLLLLLLLLL' } }, { contentDetails: { videoId: '<script>xx' } }] }
    return { items: q.get('id')!.split(',').map(id => apiVideo(id, { live: id[0] === 'L' ? 'live' : 'none' })) }
  })
  const r = await Y.fetchFeed([chan(CH), chan(DEAD, 'Tot')], true, 'k')
  assert.deepEqual(r.videos.map(v => v.id), ['AAAAAAAAAAA']); assert.deepEqual(r.skipped, ['Tot'])
  let cur = 0, max = 0
  const inner = globalThis.fetch
  ;(globalThis as any).fetch = async (u: string) => { max = Math.max(max, ++cur); try { return await inner(u) } finally { cur-- } }
  await Y.fetchFeed(Array.from({ length: 30 }, (_, i) => chan('UC' + String(i).padStart(22, '0'))), false, 'k')
  assert.ok(max > 1 && max <= 6, String(max))
})

test('Kontingent aufgebraucht wird verständlich gemeldet', async () => {
  mockApi(() => new Status(403, 'quotaExceeded'))
  await assert.rejects(Y.fetchFeed([chan(CH)], true, 'k'), /Tageskontingent/)
})

test('Kanalseiten und Online-Suche', async () => {
  mockApi((p, q) => {
    if (p === 'playlistItems') return { items: [{ contentDetails: { videoId: (q.get('pageToken') ? 'n' : 'p') + 'xxxxxxxxxx' } }], nextPageToken: q.get('pageToken') ? undefined : 'PAGE2' }
    if (p === 'search') return { items: [{ id: { videoId: 'MINExxxxxxx' }, snippet: { channelId: CH } }, { id: { videoId: 'OTHERxxxxxx' }, snippet: { channelId: CH2 } }] }
    return { items: q.get('id')!.split(',').map(id => apiVideo(id)) }
  })
  const p1 = await Y.fetchChannelPage(CH, true, 'k')
  assert.equal(p1.next?.token, 'PAGE2')
  assert.equal((await Y.fetchChannelPage(CH, true, 'k', p1.next!)).next, null)
  const s = await Y.searchYouTube('x', new Set([CH]), 'k')
  assert.deepEqual(s.map(v => v.id), ['MINExxxxxxx']); assert.ok(s[0].fromAllUploads)
})

test('Zwischenspeicher verfällt nach 7 Tagen', () => {
  const c = { at: NOW - 6 * DAY, key: 'k', videos: [video('a')] }
  assert.equal(Y.sanitizeCache(c, NOW)?.videos.length, 1)
  assert.equal(Y.sanitizeCache({ ...c, at: NOW - 8 * DAY }, NOW), null)
})
