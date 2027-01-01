import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/rules.ts'
import { makeFilter, applyFilter } from '../src/filter.ts'
import * as L from '../src/library.ts'
import { CH, video } from './helpers.ts'

const M = 60000
const now = new Date(2027, 0, 15, 10, 0).getTime() // mittags, damit kein Test über Mitternacht läuft
const limited = R.sanitize({ limits: { enabled: true, same: { budget: 180 }, pauseMinutes: 10 } })

test('Tagesbudget: Dauer wählen, früher beenden, Rest zurück, Pause, Schluss', () => {
  let u: any = null
  let st: any = R.status(limited, u, now)
  assert.equal(st.reason, 'pick'); assert.equal(st.maxPick, 180)
  assert.equal(R.startSession(limited, u, 181, now), null)
  assert.equal(R.startSession(limited, u, 0, now), null)
  assert.equal(R.startSession(limited, u, NaN, now), null)
  u = R.startSession(limited, u, 60, now)
  st = R.status(limited, u, now + 10 * M)
  assert.ok(st.active); assert.equal(Math.round(st.remaining / 60), 50); assert.equal(Math.round(st.leftSec / 60), 170)
  assert.equal(R.startSession(limited, u, 10, now + 10 * M), null)
  u = R.endSession(u, now + 20 * M)
  st = R.status(limited, u, now + 20 * M)
  assert.equal(st.reason, 'pause'); assert.equal(Math.round(st.leftSec / 60), 160)
  u = R.startSession(limited, u, 160, now + 31 * M)
  assert.equal((R.status(limited, u, now + 191 * M) as any).reason, 'dayDone')
})

test('Sperren: Limits einmal täglich, Inhalte nur in den ersten 5 Minuten', () => {
  const base = R.sanitize({})
  const on = R.saveLimits(base, { limitsChangedDate: '' }, { ...base.limits, enabled: true }, now)!
  const second = R.saveLimits(on.settings, on.meta, { ...on.settings.limits, pauseMinutes: 1 }, now)!
  assert.ok(second)
  assert.equal(R.saveLimits(second.settings, second.meta, { ...second.settings.limits, enabled: false }, now), null)
  assert.equal(R.saveContent(limited, null, limited.content, now), null)
  const u = R.startSession(limited, null, 30, now)
  assert.ok(R.saveContent(limited, u, limited.content, now + M))
  assert.equal(R.saveContent(limited, u, limited.content, now + 6 * M), null)
})

test('Gespeicherte Einstellungen werden geprüft', () => {
  const s = R.sanitize(JSON.parse(`{"__proto__":{"x":1},"limits":{"same":{"budget":99999}},"content":{"channels":[{"id":"${CH}","thumb":"javascript:alert(1)"},{"id":"evil"}],"categories":{"list":[20,999]}}}`))
  assert.equal(s.limits.same.budget, 1440)
  assert.equal(s.content.channels.length, 1); assert.equal(s.content.channels[0].thumb, '')
  assert.deepEqual(s.content.categories.list, [20])
  assert.equal(({} as any).x, undefined)
  assert.equal(R.sanitize({ limits: { same: { uses: 3, maxMinutes: 30 } } }).limits.same.budget, 90)
  assert.equal(R.normalizeUsage({ date: R.dateKey(new Date(now)), sessions: [{ start: now, end: now + 999 * M }, { start: 'x' }] }, now).sessions.length, 0)
})

test('Filter: Restlänge, Kategorie, Kanal, Shorts, gelöschte Angaben', () => {
  const progress = L.updateProgress({}, video('a'), 300)
  const s = R.sanitize({ content: { channels: [{ id: CH, title: 'K' }], categories: { enabled: true, mode: 'block', list: [20] } } })
  const f = makeFilter(s, 400, progress)
  assert.equal(f(video('a')), 'ok')
  assert.equal(f(video('c')), 'tooLong')
  assert.equal(f(video('d', { duration: 60, categoryId: 20 })), 'category')
  assert.equal(f(video('e', { duration: 60, channelId: 'UC' + 'z'.repeat(22) })), 'channel')
  assert.equal(f(video('s', { duration: 60, fromAllUploads: true })), 'shorts')
  assert.equal(f(video('b', { title: '', duration: 0 })), 'stale') // darf das Zeitlimit nicht umgehen
  assert.deepEqual(applyFilter([video('a'), video('c'), video('b', { title: '' })], f), { shown: [video('a')], tooLong: 1, stale: 1 })
})
