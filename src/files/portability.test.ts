import { expect, it } from 'vitest'
import { exampleForm } from '../model/form'
import { maxFileSize, parseForm, serializeForm } from './portability'

it('round trips a definition with stable IDs and order', () => {
  let n = 0
  const form = exampleForm(() => `id-${++n}`)
  const exported = serializeForm(form)!
  expect(parseForm(exported)).toEqual(form)
  expect(serializeForm(parseForm(exported)!)).toBe(exported)
})
it('rejects malformed, oversized, unknown and unsafe definitions', () => {
  let n = 0
  const form = exampleForm(() => `id-${++n}`)
  expect(parseForm('not json')).toBeNull()
  expect(parseForm('x'.repeat(maxFileSize + 1))).toBeNull()
  expect(parseForm(JSON.stringify({ ...form, schemaVersion: 2 }))).toBeNull()
  expect(parseForm(JSON.stringify({ ...form, extra: true }))).toBeNull()
  expect(parseForm(JSON.stringify({ ...form, id: '__proto__' }))).toBeNull()
  expect(parseForm(JSON.stringify({ ...form, fields: [form.fields[0], form.fields[0]] }))).toBeNull()
})

it('rejects invalid calendar bounds and excessive field counts', () => {
  let n = 0
  const form = exampleForm(() => `id-${++n}`)
  const field = { id: 'date', type: 'date', label: 'Data', description: '', required: false, min: '2025-02-29', max: null }
  expect(parseForm(JSON.stringify({ ...form, fields: [field] }))).toBeNull()
  expect(parseForm(JSON.stringify({ ...form, fields: Array.from({ length: 101 }, (_, i) => ({ ...field, id: `id-${i}` })) }))).toBeNull()
})
