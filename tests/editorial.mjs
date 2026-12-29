import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fermatAt } from '../src/fermat.js'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const reader = read('AATF-2026-Editorial-Outline.html')
const reel = JSON.parse(reader.match(/<script type="application\/json" id="reelData">([\s\S]+?)<\/script>/)[1])
const catalog = JSON.parse(read('research/2026-catalog.json'))

test('one clock runs at 30 h/s, rewinds once, then stops at 30 hours', () => {
  assert.deepEqual(fermatAt(0), { phase: 'september', hours: 0, november: false })
  assert.deepEqual(fermatAt(8.8), { phase: 'hold', hours: 264, november: false })
  let previous = 264
  for (let frame = 0; frame < 108; frame++) {
    const t = fermatAt(10 + frame / 60)
    assert.equal(t.phase, 'rewind')
    assert.ok(t.hours <= previous && t.hours >= 0)
    previous = t.hours
  }
  assert.deepEqual(fermatAt(11.8), { phase: 'reset', hours: 0, november: true })
  for (const t of [0, .25, .5, .75]) {
    assert.equal(fermatAt(13 + t).hours, fermatAt(t).hours)
    assert.equal(fermatAt(t).hours, t * 30)
  }
  for (const t of [14, 17, 20]) {
    assert.deepEqual(fermatAt(t), { phase: 'done', hours: 30, november: true })
  }
})

test('the self-contained script covers all twelve months without a gap and matches each chapter’s running time', () => {
  let cursor = 0
  for (const shot of reel) {
    assert.equal(shot.start, cursor)
    assert.ok(shot.end > cursor)
    cursor = shot.end
  }
  assert.match(reader,new RegExp('id="playhead"[^>]*max="'+cursor+'"'))
  assert.equal(cursor, catalog.summary.guidedSeconds)
  const chapters = reel.filter(s => !['Opening', 'Close'].includes(s.month))
  assert.equal(chapters.length, catalog.summary.guidedScenes)
  assert.equal(chapters[0].start, 52)
  assert.equal(chapters.at(-1).end, cursor - 28)
  const months = [...new Set(chapters.map(s => s.month))]
  assert.equal(months.length, 12)
  for (const [i, month] of months.entries()) {
    const name = new Date(Date.UTC(2026, i, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })
    assert.equal(month, name)
    const source = JSON.parse(read('research/outline/' + String(i+1).padStart(2,'0') + '.json'))
    const stories = [source, ...source.beats]
    const lead = stories.find(s => s.refs.includes(source.feature)) || source
    assert.equal(lead.title, source.indexTitle)
    const expected = stories.filter(s => s.film).sort((a,b) => a.film.order-b.film.order)
    const actual = chapters.filter(s => s.month === month)
    assert.deepEqual(actual.map(s => s.line), expected.map(s => s.film.line))
    assert.deepEqual(actual.map(s => s.end - s.start), expected.map(s => s.film.seconds))
    assert.equal(actual.at(-1).end - actual[0].start, source.seconds)
  }
  const clocks = chapters.filter(s => s.clock)
  assert.equal(clocks.length, 1)
  const [september, november] = clocks[0].line.split('\n')
  assert.match(september, /264 hours/)
  assert.doesNotMatch(september, /30 hours/)
  assert.match(november, /30 hours/)
})

test('edition dates stay one day after the coverage date across the full archive', () => {
  const { days } = JSON.parse(read('src/content/days.json'))
  const iso = offset => new Date(Date.UTC(2026, 0, 1 + offset)).toISOString().slice(0, 10)
  for (const [i, day] of days.entries()) {
    assert.equal(day.date, iso(i))
    assert.equal(day.report, iso(i + 1))
  }
  // Sources can already tell of days whose covers aren't in the archive yet, never the other way round.
  assert.ok(days.at(-1).date <= catalog.summary.through)
})
