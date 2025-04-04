import { expect, it } from 'vitest'
import { createField, createForm, type Field } from '../model/form'
import { responseSchema } from './validation'

function check(field: Field, value: unknown) {
  return responseSchema({ ...createForm(() => 'form'), fields: [field] }).safeParse({ [field.id]: value }).success
}
it('validates text length, email and URLs', () => {
  const text = createField('shortText', () => 'field')
  if (text.type !== 'shortText') throw new Error()
  expect(check({ ...text, required: true, minLength: 3, maxLength: 4 }, 'Lu')).toBe(false)
  expect(check({ ...text, minLength: 3, maxLength: 4 }, '')).toBe(true)
  expect(check({ ...text, minLength: 3, maxLength: 4 }, 'Luan')).toBe(true)
  expect(check(createField('email', () => 'email'), 'bad')).toBe(false)
  expect(check(createField('url', () => 'url'), 'ftp://example.com')).toBe(false)
  expect(check(createField('url', () => 'url'), 'https://example.com')).toBe(true)
})
it('preserves zero, rejects invalid dates, and enforces inclusive bounds', () => {
  const number = createField('number', () => 'n'), date = createField('date', () => 'd')
  if (number.type !== 'number' || date.type !== 'date') throw new Error()
  expect(check({ ...number, min: 0, max: 2 }, '')).toBe(true)
  expect(check({ ...number, required: true }, '   ')).toBe(false)
  expect(check({ ...number, required: true, min: 0, max: 2 }, '0')).toBe(true)
  expect(check({ ...number, min: 0, max: 2 }, '3')).toBe(false)
  expect(check({ ...date, min: '2024-02-01', max: '2024-02-29' }, '2024-02-29')).toBe(true)
  expect(check(date, '2025-02-29')).toBe(false)
})
it('validates choice IDs, cardinality and required consent', () => {
  let n = 0; const id = () => String(++n)
  const choice = createField('multipleChoice', id)
  if (choice.type !== 'multipleChoice') throw new Error()
  const option = choice.options[0]!.id
  expect(check({ ...choice, required: true }, [])).toBe(false)
  expect(check({ ...choice, required: true, minSelections: 1, maxSelections: 1 }, [option])).toBe(true)
  expect(check(choice, ['missing'])).toBe(false)
  expect(check(choice, [option, option])).toBe(false)
  expect(check({ ...createField('consent', id), required: true }, false)).toBe(false)
})

it('enforces required input for every field type', () => {
  const types = ['shortText', 'longText', 'email', 'number', 'date', 'select', 'singleChoice', 'multipleChoice', 'consent', 'url'] as const
  for (const type of types) {
    let n = 0
    const field = { ...createField(type, () => `id-${++n}`), required: true }
    expect(check(field, undefined), type).toBe(false)
  }
})
it('accepts optional empty selections and validates option identifiers', () => {
  let n = 0
  for (const type of ['select', 'singleChoice'] as const) {
    const field = createField(type, () => `id-${++n}`)
    if (field.type !== type) throw new Error()
    expect(check(field, '')).toBe(true)
    expect(check(field, field.options[0]!.id)).toBe(true)
    expect(check(field, 'unknown')).toBe(false)
  }
  expect(check(createField('multipleChoice', () => `id-${++n}`), [])).toBe(true)
})
