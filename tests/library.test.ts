import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as L from '../src/library.ts'
import { CH, video } from './helpers.ts'

test('Fortschritt: speichern, weiterschauen, angesehen', () => {
  let p = L.updateProgress({}, video('a'), 300)
  const a = p['axxxxxxxxxx']
  assert.equal(L.resumeAt(a), 298); assert.equal(L.fraction(a), 0.5); assert.equal(L.leftToWatch(video('a'), a), 302)
  p = L.updateProgress(p, video('b'), 590)
  assert.ok(L.isFinished(p['bxxxxxxxxxx'])); assert.equal(L.resumeAt(p['bxxxxxxxxxx']), 0)
})

test('Gespeicherter Fortschritt wird geprüft', () => {
  const bad = L.sanitizeProgress(JSON.parse(`{"__proto__":{"q":1},"<evil>":{"t":1},"axxxxxxxxxx":{"t":99999,"d":600,"at":1,"v":{"id":"axxxxxxxxxx","channelId":"${CH}","duration":600,"thumb":"javascript:x"}}}`))
  assert.deepEqual(Object.keys(bad), ['axxxxxxxxxx'])
  assert.equal(bad['axxxxxxxxxx'].t, 600); assert.equal(bad['axxxxxxxxxx'].v.thumb, '')
  assert.equal(({} as any).q, undefined)
})

test('Playlists: anlegen, füllen, umbenennen, prüfen', () => {
  let pl = L.createPlaylist([], '  Lernen  ')
  const id = pl[0].id
  assert.equal(pl[0].name, 'Lernen'); assert.match(id, /^[a-f0-9]{16}$/)
  pl = L.toggleInPlaylist(L.toggleInPlaylist(pl, id, video('a')), id, video('c'))
  assert.equal(pl[0].items.length, 2)
  pl = L.toggleInPlaylist(pl, id, video('a'))
  assert.equal(pl[0].items.length, 1)
  assert.equal(L.renamePlaylist(pl, id, 'x'.repeat(200))[0].name.length, 60)
  assert.equal(L.sanitizePlaylists([{ id: 'nope', name: 'x' }, { id, name: '<b>', items: [{ id: 'bad' }, video('z')] }])[0].items.length, 1)
})
