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

it('restores the original history and redo branch after a reverted text edit', () => {
  const form = createForm()
  let history = initialHistory(form)
  history = historyReducer(history, { type: 'change', value: { ...form, title: 'Outro' }, group: null })
  history = historyReducer(history, { type: 'undo' })
  const before = history
  history = historyReducer(history, { type: 'change', value: { ...form, title: 'Temporário' }, group: 1 })
  history = historyReducer(history, { type: 'change', value: { ...form }, group: 1 })
  history = historyReducer(history, { type: 'endGroup' })
  expect(history).toEqual(before)
  expect(historyReducer(history, { type: 'change', value: structuredClone(form), group: null })).toBe(history)
})
it('preserves the oldest undo entry when a full history edit is reverted', () => {
  let state = initialHistory(createForm())
  for (let i = 0; i < 50; i++) state = historyReducer(state, { type: 'change', value: { ...state.present, title: String(i) }, group: null })
  const before = state
  state = historyReducer(state, { type: 'change', value: { ...state.present, title: 'Temporary' }, group: 1 })
  state = historyReducer(state, { type: 'change', value: before.present, group: 1 })
  expect(historyReducer(state, { type: 'endGroup' })).toEqual(before)
})
