import { z } from 'zod'
import type { Field, FormDefinition } from '../model/form'

const empty = (value: unknown) => value === null || (typeof value === 'string' && value.trim() === '') ? undefined : value
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return false
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  date.setUTCHours(0, 0, 0, 0)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}
function text(field: Field) {
  return z.string({ required_error: 'Este campo é obrigatório.', invalid_type_error: 'Informe um texto.' }).min(1, 'Este campo é obrigatório.').superRefine((value, ctx) => {
    if ((field.type === 'shortText' || field.type === 'longText') && field.minLength != null && value.length < field.minLength) ctx.addIssue({ code: 'custom', message: `Informe pelo menos ${field.minLength} caracteres.` })
    if ((field.type === 'shortText' || field.type === 'longText') && field.maxLength != null && value.length > field.maxLength) ctx.addIssue({ code: 'custom', message: `Informe no máximo ${field.maxLength} caracteres.` })
    if (field.type === 'email' && !z.string().email().safeParse(value).success) ctx.addIssue({ code: 'custom', message: 'Informe um e-mail válido.' })
    if (field.type === 'url') {
      try { if (!['http:', 'https:'].includes(new URL(value).protocol)) throw new Error() } catch { ctx.addIssue({ code: 'custom', message: 'Informe uma URL http ou https válida.' }) }
    }
    if (field.type === 'date') {
      if (!validDate(value)) ctx.addIssue({ code: 'custom', message: 'Informe uma data válida.' })
      else if (field.min && value < field.min || field.max && value > field.max) ctx.addIssue({ code: 'custom', message: 'A data está fora dos limites permitidos.' })
    }
    if ((field.type === 'select' || field.type === 'singleChoice') && !field.options.some(option => option.id === value)) ctx.addIssue({ code: 'custom', message: 'Escolha uma opção válida.' })
  })
}
function responseField(field: Field): z.ZodTypeAny {
  if (field.type === 'consent') return field.required ? z.literal(true, { errorMap: () => ({ message: 'É necessário aceitar.' }) }) : z.boolean().optional()
  if (field.type === 'number') {
    const number = z.number({ required_error: 'Este campo é obrigatório.', invalid_type_error: 'Informe um número válido.' }).finite('Informe um número válido.').superRefine((value, ctx) => {
      if (field.min != null && value < field.min || field.max != null && value > field.max) ctx.addIssue({ code: 'custom', message: 'O número está fora dos limites permitidos.' })
    })
    return z.preprocess(value => { const v = empty(value); return typeof v === 'string' ? Number(v) : v }, field.required ? number : number.optional())
  }
  if (field.type === 'multipleChoice') {
    const choices = z.array(z.string()).superRefine((values, ctx) => {
      if (new Set(values).size !== values.length || values.some(id => !field.options.some(option => option.id === id))) ctx.addIssue({ code: 'custom', message: 'Selecione opções válidas.' })
      if ((field.required && values.length === 0) || (values.length > 0 && field.minSelections != null && values.length < field.minSelections)) ctx.addIssue({ code: 'custom', message: 'Selecione mais opções.' })
      if (field.maxSelections != null && values.length > field.maxSelections) ctx.addIssue({ code: 'custom', message: 'Selecione menos opções.' })
    })
    return z.preprocess(value => value == null ? [] : value, choices)
  }
  const schema = text(field)
  return z.preprocess(empty, field.required ? schema : schema.optional())
}
export function responseSchema(form: FormDefinition) {
  const shape: Record<string, z.ZodTypeAny> = Object.create(null)
  for (const field of form.fields) shape[field.id] = responseField(field)
  return z.object(shape)
}
