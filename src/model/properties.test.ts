import fc from 'fast-check'
import { expect, it } from 'vitest'
import { createField, createForm, duplicateField, fieldCatalog, insertField, moveField, removeField } from './form'
import { historyReducer, initialHistory } from '../editor/history'

it('maintains unique identifiers through arbitrary field operations and history', () => {
  fc.assert(fc.property(fc.array(fc.tuple(fc.integer({ min: 0, max: 3 }), fc.nat(), fc.nat()), { maxLength: 100 }), actions => {
    let counter = 0
    const id = () => `id-${++counter}`
    let state = initialHistory(createForm(id))
    for (const [operation, source, target] of actions) {
      const before = state.present
      const item = before.fields.length ? before.fields[source % before.fields.length] : undefined
      let next = before
      if (operation === 0 && before.fields.length < 100) next = insertField(before, createField(fieldCatalog[source % fieldCatalog.length]!.type, id), target % (before.fields.length + 1))
      if (operation === 1 && item && before.fields.length < 100) next = duplicateField(before, item.id, id)
      if (operation === 2 && item) next = removeField(before, item.id)
      if (operation === 3 && item) next = moveField(before, item.id, target % before.fields.length)
      state = historyReducer(state, { type: 'change', value: next, group: null })
      const allIds = [state.present.id, ...state.present.fields.flatMap(field => [field.id, ...('options' in field ? field.options.map(option => option.id) : [])])]
      expect(new Set(allIds).size).toBe(allIds.length)
      expect(state.past.length).toBeLessThanOrEqual(50)
    }
    const present = state.present
    const count = state.past.length
    for (let i = 0; i < count; i++) state = historyReducer(state, { type: 'undo' })
    for (let i = 0; i < count; i++) state = historyReducer(state, { type: 'redo' })
    expect(state.present).toEqual(present)
  }), { numRuns: 100 })
})
