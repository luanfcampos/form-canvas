import { expect, it } from 'vitest'
import { createForm } from '../model/form'
import { historyReducer, initialHistory } from './history'

it('groups edits, supports undo and redo, and discards a future branch', () => {
  const form = createForm(() => 'id')
  let history = initialHistory(form)
  history = historyReducer(history, { type: 'change', value: { ...form, title: 'A' }, group: 1 })
  history = historyReducer(history, { type: 'change', value: { ...form, title: 'AB' }, group: 1 })
  expect(history.past).toHaveLength(1)
  history = historyReducer(history, { type: 'undo' })
  expect(history.present).toBe(form)
  history = historyReducer(history, { type: 'redo' })
  expect(history.present.title).toBe('AB')
  history = historyReducer(history, { type: 'undo' })
  history = historyReducer(history, { type: 'change', value: { ...form, title: 'C' }, group: null })
  expect(history.future).toHaveLength(0)
})
it('retains at most fifty changes and ignores no-op actions', () => {
  let history = initialHistory(createForm(() => 'id'))
  expect(historyReducer(history, { type: 'undo' })).toBe(history)
  expect(historyReducer(history, { type: 'change', value: history.present, group: null })).toBe(history)
  for (let i = 0; i < 60; i++) history = historyReducer(history, { type: 'change', value: { ...history.present, title: String(i) }, group: null })
  expect(history.past).toHaveLength(50)
})
