import { z } from 'zod'
import type { FormDefinition } from './form'
import { validDate } from './date'
import { maxFields, maxOptions, maxLabelLength, maxDescriptionLength, normalizeOptionLabel } from './limits'

const identifier = z.string().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/).refine(value => !['__proto__', 'prototype', 'constructor'].includes(value))
const calendarDate = z.string().refine(validDate, 'Informe uma data válida.').nullable()
const label = z.string().max(maxLabelLength, 'Use até 500 caracteres.').refine(value => value.trim().length > 0, 'Preencha este texto.')
const base = { id: identifier, label, description: z.string().max(maxDescriptionLength, 'Use até 2000 caracteres.'), required: z.boolean() }
const textBounds = { placeholder: z.string().max(maxLabelLength, 'Use até 500 caracteres.'), minLength: z.number().int('Informe um número inteiro.').nonnegative('Informe um número não negativo.').nullable(), maxLength: z.number().int('Informe um número inteiro.').nonnegative('Informe um número não negativo.').nullable() }
const options = z.unknown().superRefine((value, ctx) => {
  if (Array.isArray(value) && value.length > maxOptions) ctx.addIssue({ code: 'custom', message: 'Use até 50 opções.', fatal: true })
}).pipe(z.array(z.object({ id: identifier, label }).strict()).min(1, 'Adicione uma opção.').max(maxOptions))
const field = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('shortText'), ...textBounds }).strict(),
  z.object({ ...base, type: z.literal('longText'), ...textBounds }).strict(),
  z.object({ ...base, type: z.literal('email'), placeholder: z.string().max(maxLabelLength, 'Use até 500 caracteres.') }).strict(),
  z.object({ ...base, type: z.literal('url'), placeholder: z.string().max(maxLabelLength, 'Use até 500 caracteres.') }).strict(),
  z.object({ ...base, type: z.literal('number'), placeholder: z.string().max(maxLabelLength, 'Use até 500 caracteres.'), min: z.number().finite('Informe um número finito.').nullable(), max: z.number().finite('Informe um número finito.').nullable() }).strict(),
  z.object({ ...base, type: z.literal('date'), min: calendarDate, max: calendarDate }).strict(),
  z.object({ ...base, type: z.literal('select'), options }).strict(),
  z.object({ ...base, type: z.literal('singleChoice'), options }).strict(),
  z.object({ ...base, type: z.literal('multipleChoice'), options, minSelections: z.number().int('Informe um número inteiro.').nonnegative('Informe um número não negativo.').nullable(), maxSelections: z.number().int('Informe um número inteiro.').nonnegative('Informe um número não negativo.').nullable() }).strict(),
  z.object({ ...base, type: z.literal('consent') }).strict(),
])
export const fieldSchema = field.superRefine((item, ctx) => {
  const bounds = 'minLength' in item ? [item.minLength, item.maxLength] : 'min' in item ? [item.min, item.max] : 'minSelections' in item ? [item.minSelections, item.maxSelections] : [null, null]
  if (bounds[0] != null && bounds[1] != null && bounds[0] > bounds[1]) ctx.addIssue({ code: 'custom', message: 'O mínimo deve ser menor ou igual ao máximo.' })
  if ('options' in item) {
    const labels = item.options.map(option => normalizeOptionLabel(option.label))
    if (new Set(labels).size !== labels.length) ctx.addIssue({ code: 'custom', path: ['options'], message: 'As opções devem ser preenchidas e distintas.' })
  }
  if (item.required && (('maxLength' in item && item.maxLength === 0) || ('maxSelections' in item && item.maxSelections === 0))) ctx.addIssue({ code: 'custom', message: 'Um campo obrigatório deve permitir ao menos uma resposta.' })
  if (item.type === 'multipleChoice' && [item.minSelections, item.maxSelections].some(value => value != null && value > item.options.length)) ctx.addIssue({ code: 'custom', message: 'Os limites não podem exceder o número de opções.' })
})
export const formPropertiesSchema = z.object({ title: label, description: z.string().max(maxDescriptionLength, 'Use até 2000 caracteres.'), submitLabel: label }).strict()
const fields = z.unknown().superRefine((value, ctx) => {
  if (Array.isArray(value) && value.length > maxFields) ctx.addIssue({ code: 'custom', message: 'Use até 100 campos.', fatal: true })
}).pipe(z.array(fieldSchema).max(maxFields))
export const formSchema: z.ZodType<FormDefinition, z.ZodTypeDef, unknown> = formPropertiesSchema.extend({ schemaVersion: z.literal(1), id: identifier, fields }).strict().superRefine((form, ctx) => {
  const ids = new Set<string>([form.id])
  for (const item of form.fields) {
    for (const id of [item.id, ...('options' in item ? item.options.map(option => option.id) : [])]) {
      if (ids.has(id)) ctx.addIssue({ code: 'custom', message: 'Identificadores repetidos.' })
      ids.add(id)
    }
  }
})
