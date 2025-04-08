import { z } from 'zod'
import type { FormDefinition } from './form'
import { validDate } from './date'

const identifier = z.string().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/).refine(value => !['__proto__', 'prototype', 'constructor'].includes(value))
const calendarDate = z.string().refine(validDate).nullable()
const label = z.string().max(500).refine(value => value.trim().length > 0)
const base = { id: identifier, label, description: z.string().max(2000), required: z.boolean() }
const textBounds = { placeholder: z.string().max(500), minLength: z.number().int().nonnegative().nullable(), maxLength: z.number().int().nonnegative().nullable() }
const options = z.array(z.object({ id: identifier, label }).strict()).min(1).max(50)
const field = z.union([
  z.object({ ...base, type: z.literal('shortText'), ...textBounds }).strict(),
  z.object({ ...base, type: z.literal('longText'), ...textBounds }).strict(),
  z.object({ ...base, type: z.literal('email'), placeholder: z.string().max(500) }).strict(),
  z.object({ ...base, type: z.literal('url'), placeholder: z.string().max(500) }).strict(),
  z.object({ ...base, type: z.literal('number'), placeholder: z.string().max(500), min: z.number().finite().nullable(), max: z.number().finite().nullable() }).strict(),
  z.object({ ...base, type: z.literal('date'), min: calendarDate, max: calendarDate }).strict(),
  z.object({ ...base, type: z.literal('select'), options }).strict(),
  z.object({ ...base, type: z.literal('singleChoice'), options }).strict(),
  z.object({ ...base, type: z.literal('multipleChoice'), options, minSelections: z.number().int().nonnegative().nullable(), maxSelections: z.number().int().nonnegative().nullable() }).strict(),
  z.object({ ...base, type: z.literal('consent') }).strict(),
])
export const formSchema: z.ZodType<FormDefinition> = z.object({ schemaVersion: z.literal(1), id: identifier, title: label, description: z.string().max(2000), submitLabel: label, fields: z.array(field).max(100) }).strict().superRefine((form, ctx) => {
  const ids = new Set<string>([form.id])
  for (const item of form.fields) {
    if (ids.has(item.id)) ctx.addIssue({ code: 'custom', message: 'Identificadores repetidos.' })
    ids.add(item.id)
    if ('options' in item) {
      const labels = new Set<string>()
      for (const option of item.options) {
        const normalized = option.label.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
        if (ids.has(option.id) || labels.has(normalized)) ctx.addIssue({ code: 'custom', message: 'Opções ou identificadores repetidos.' })
        ids.add(option.id); labels.add(normalized)
      }
    }
    const bounds = 'minLength' in item ? [item.minLength, item.maxLength] : 'min' in item ? [item.min, item.max] : 'minSelections' in item ? [item.minSelections, item.maxSelections] : [null, null]
    if (bounds[0] != null && bounds[1] != null && bounds[0] > bounds[1]) ctx.addIssue({ code: 'custom', message: 'Limites incompatíveis.' })
    if (item.type === 'multipleChoice' && [item.minSelections, item.maxSelections].some(value => value != null && value > item.options.length)) ctx.addIssue({ code: 'custom', message: 'Limites de seleção incompatíveis.' })
  }
})
