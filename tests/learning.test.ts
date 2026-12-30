import assert from 'node:assert/strict'
import { test } from 'node:test'
import { learningTracks, prepareTrack } from '../src/content/learning.ts'
import type { LearningTrack } from '../src/content/types.ts'

test('progress uses completed days and sorts published highlights', () => {
  const track = learningTracks[0]
  assert.equal(track.completedDays, 18)
  assert.equal(track.percentage, 18)
  assert.deepEqual(track.recent.map(({ day }) => day), [18, 17, 16])
  assert.deepEqual(track.earlier.map(({ day }) => day), [15, 13, 4])
  const unsorted = [...track.earlier, ...track.recent]
  const changed = prepareTrack({ ...track, totalDays: 30, completedDays: 20, highlights: unsorted })
  assert.equal(changed.percentage, 67)
  assert.deepEqual(changed.recent.map(({ day }) => day), [18, 17, 16])
  assert.equal(unsorted[0].day, 15)
})

test('invalid bounds and duplicate highlight IDs fail validation', () => {
  const base: LearningTrack = { ...learningTracks[0], highlights: [] }
  for (const completedDays of [-1, 1.5, 101, Number.NaN]) {
    assert.throws(() => prepareTrack({ ...base, completedDays }), /Invalid day counts/)
  }
  assert.throws(() => prepareTrack({ ...base, totalDays: 0 }), /Invalid day counts/)
  const entry = learningTracks[0].recent[0]
  assert.throws(() => prepareTrack({ ...base, highlights: [entry, entry] }), /Invalid or duplicate highlight/)
  assert.throws(() => prepareTrack({ ...base, completedDays: 5, highlights: [entry] }), /Invalid or duplicate highlight/)
})
