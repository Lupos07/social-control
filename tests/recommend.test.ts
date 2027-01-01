import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../src/recommend.ts'
import { searchLocal, terms } from '../src/search.ts'
import { CH, CH2, DAY, NOW, video } from './helpers.ts'

const vids = [
  ...Array.from({ length: 10 }, (_, i) => video('a' + i, { title: 'Schwarze Löcher und Galaxien ' + i, categoryId: 28 })),
  ...Array.from({ length: 10 }, (_, i) => video('b' + i, { title: 'Kochen mit Pasta ' + i, categoryId: 26, channelId: CH2 }))
]
const topOf = (p: P.Profile, ch: string) => {
  let n = 0
  for (let s = 1; s <= 200; s++) n += P.rank(p, vids, s, NOW).slice(0, 6).filter(v => v.channelId === ch).length
  return n / 200
}

test('„Für dich“ lernt Vorlieben, mischt neu und drückt Abgelehntes', () => {
  let p = P.emptyProfile(NOW)
  const before = topOf(p, CH)
  for (let i = 0; i < 4; i++) p = P.recordWatch(p, video('w' + i, { title: 'Schwarze Löcher', categoryId: 28 }), 300, NOW)
  assert.ok(topOf(p, CH) > before)
  const ids = (s: number) => P.rank(p, vids, s, NOW).map(v => v.id).join()
  assert.equal(ids(1), ids(1)); assert.notEqual(ids(1), ids(2))
  let d = P.emptyProfile(NOW)
  for (let i = 0; i < 3; i++) d = P.recordDislike(d, vids[10 + i], NOW)
  assert.ok(topOf(d, CH2) < 2)
})

test('Titelwörter wie „constructor“ stören die Sortierung nicht', () => {
  const v = video('k', { title: 'JavaScript constructor explained' })
  const p = P.emptyProfile(NOW)
  assert.ok(Number.isFinite(P.score(p, v, NOW, 0.5)))
  assert.ok(Number.isFinite(P.recordWatch(p, v, 200, NOW).words['constructor']))
})

test('Vergessen und Prüfung des Profils', () => {
  const p = P.recordWatch(P.emptyProfile(NOW), vids[0], 300, NOW)
  assert.ok(Math.abs(P.decay({ ...p, decayAt: NOW - 30 * DAY }, NOW).channels[CH] - Math.pow(0.97, 30)) < 1e-9)
  const e = P.sanitizeProfile(JSON.parse(`{"__proto__":{"z":1},"channels":{"bad":5,"${CH}":9999},"seen":{"<x>":1},"words":{"ab":1}}`))
  assert.equal(e.channels[CH], 50); assert.deepEqual([Object.keys(e.channels).length, Object.keys(e.seen).length, Object.keys(e.words).length], [1, 0, 0])
  assert.equal(({} as any).z, undefined)
})

test('Lokale Suche', () => {
  const v = [video('a', { title: 'Schwarze Löcher – was steckt dahinter?' }), video('b', { title: 'Die Geschichte Roms', channelTitle: 'Terra X' })]
  assert.deepEqual(terms('  Schwarze   LÖCHER!! '), ['schwarze', 'locher'])
  assert.equal(searchLocal(v, 'schwarze löcher').length, 1); assert.equal(searchLocal(v, 'terra').length, 1)
  assert.equal(searchLocal(v, 'roms löcher').length, 0); assert.equal(searchLocal(v, '').length, 0)
})
