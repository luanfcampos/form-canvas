import { describe, expect, it } from 'vitest'
import { createField, createForm, duplicateField, exampleForm, fieldCatalog, insertField, moveField, removeField } from './form'

const ids = () => { let n = 0; return () => `id-${++n}` }
describe('form model', () => {
  it('creates all types with unique IDs and an ordered example', () => {
    const id = ids()
    const fields = fieldCatalog.map(item => createField(item.type, id))
    expect(new Set(fields.map(field => field.id)).size).toBe(10)
    expect(exampleForm(id).fields.map(field => field.label)).toEqual(['Nome', 'E-mail', 'Turno'])
  })
  it('duplicates deeply, moves and removes only the intended field', () => {
    const id = ids()
    const form = exampleForm(id)
    const choice = form.fields[2]!
    const duplicated = duplicateField(form, choice.id, id)
    const copy = duplicated.fields[3]!
    expect(copy.id).not.toBe(choice.id)
    expect('options' in copy && 'options' in choice && copy.options[0]?.id).not.toBe('options' in choice && choice.options[0]?.id)
    expect(moveField(duplicated, copy.id, 0).fields[0]).toBe(copy)
    expect(removeField(duplicated, choice.id).fields).not.toContain(choice)
    expect(form.fields).toHaveLength(3)
  })
  it('preserves identity for operations without effect', () => {
    const id = ids(), form = createForm(id), field = createField('consent', id)
    expect(removeField(form, 'missing')).toBe(form)
    expect(moveField(form, 'missing', 0)).toBe(form)
    expect(duplicateField(form, 'missing', id)).toBe(form)
    const added = insertField(form, field, 0)
    expect(insertField(added, field, 0)).toBe(added)
    expect(moveField(added, field.id, 0)).toBe(added)
  })
})
