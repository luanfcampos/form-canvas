import { expect, it } from 'vitest'
import { createField, createForm } from './form'
import { fieldSchema, formSchema } from './schema'

it('rejects required fields that cannot accept an answer', () => {
  for (const type of ['shortText', 'longText', 'multipleChoice'] as const) {
    const field = createField(type)
    const limit = type === 'multipleChoice' ? { maxSelections: 0 } : { maxLength: 0 }
    expect(fieldSchema.safeParse({ ...field, ...limit, required: true }).success).toBe(false)
    expect(fieldSchema.safeParse({ ...field, ...limit }).success).toBe(true)
  }
})
it('rejects oversized collections before inspecting their items', () => {
  const result = formSchema.safeParse({ ...createForm(), fields: Array(101).fill(null) })
  expect(result.success).toBe(false)
  if (!result.success) expect(result.error.issues).toHaveLength(1)
  const choice = fieldSchema.safeParse({ ...createField('select'), options: Array(51).fill(null) })
  expect(choice.success).toBe(false)
  if (!choice.success) expect(choice.error.issues).toHaveLength(1)
})
it('normalizes option labels for uniqueness without changing stored labels', () => {
  const field = { ...createField('select'), options: [{ id: 'a', label: 'Boa tarde' }, { id: 'b', label: ' BOA  TARDE ' }] }
  expect(fieldSchema.safeParse(field).success).toBe(false)
})
