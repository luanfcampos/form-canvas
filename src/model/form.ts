import { maxFields } from './limits'

export type FieldType = 'shortText' | 'longText' | 'email' | 'number' | 'date' | 'select' | 'singleChoice' | 'multipleChoice' | 'consent' | 'url'

export interface Option { id: string; label: string }
interface BaseField { id: string; label: string; description: string; required: boolean }
type TextField = BaseField & { type: 'shortText' | 'longText'; placeholder: string; minLength: number | null; maxLength: number | null }
type InputField = BaseField & { type: 'email' | 'url'; placeholder: string }
type NumberField = BaseField & { type: 'number'; placeholder: string; min: number | null; max: number | null }
type DateField = BaseField & { type: 'date'; min: string | null; max: string | null }
type ChoiceField = BaseField & { type: 'select' | 'singleChoice'; options: Option[] }
type MultipleField = BaseField & { type: 'multipleChoice'; options: Option[]; minSelections: number | null; maxSelections: number | null }
type ConsentField = BaseField & { type: 'consent' }
export type Field = TextField | InputField | NumberField | DateField | ChoiceField | MultipleField | ConsentField
export interface FormDefinition { schemaVersion: 1; id: string; title: string; description: string; submitLabel: string; fields: Field[] }

export const fieldCatalog: { type: FieldType; label: string }[] = [
  { type: 'shortText', label: 'Texto curto' }, { type: 'longText', label: 'Texto longo' },
  { type: 'email', label: 'E-mail' }, { type: 'number', label: 'Número' },
  { type: 'date', label: 'Data' }, { type: 'select', label: 'Lista suspensa' },
  { type: 'singleChoice', label: 'Escolha única' }, { type: 'multipleChoice', label: 'Múltipla escolha' },
  { type: 'consent', label: 'Aceite' }, { type: 'url', label: 'URL' },
]
export type CreateId = () => string
export const createId: CreateId = () => crypto.randomUUID()
export function createField(type: FieldType, id: CreateId = createId): Field {
  const base = { id: id(), label: fieldCatalog.find(item => item.type === type)!.label, description: '', required: false }
  switch (type) {
    case 'shortText': case 'longText': return { ...base, type, placeholder: '', minLength: null, maxLength: null }
    case 'email': case 'url': return { ...base, type, placeholder: '' }
    case 'number': return { ...base, type, placeholder: '', min: null, max: null }
    case 'date': return { ...base, type, min: null, max: null }
    case 'select': case 'singleChoice': return { ...base, type, options: [{ id: id(), label: 'Opção 1' }] }
    case 'multipleChoice': return { ...base, type, options: [{ id: id(), label: 'Opção 1' }], minSelections: null, maxSelections: null }
    case 'consent': return { ...base, type }
  }
}
export function createForm(id: CreateId = createId): FormDefinition {
  return { schemaVersion: 1, id: id(), title: 'Formulário sem título', description: '', submitLabel: 'Enviar', fields: [] }
}
export function exampleForm(id: CreateId = createId): FormDefinition {
  const form = createForm(id)
  const name = createField('shortText', id)
  const email = createField('email', id)
  const shift = createField('select', id)
  if (shift.type !== 'select') throw new Error('Invalid field type')
  return { ...form, title: 'Inscrição na oficina de fotografia', fields: [
    { ...name, label: 'Nome', required: true }, { ...email, label: 'E-mail', required: true },
    { ...shift, label: 'Turno', options: [{ id: id(), label: 'Manhã' }, { id: id(), label: 'Tarde' }] },
  ] }
}
export function insertField(form: FormDefinition, field: Field, index: number): FormDefinition {
  if (form.fields.length >= maxFields || form.fields.some(item => item.id === field.id) || !Number.isInteger(index) || index < 0 || index > form.fields.length) return form
  return { ...form, fields: [...form.fields.slice(0, index), field, ...form.fields.slice(index)] }
}
export function removeField(form: FormDefinition, id: string): FormDefinition {
  if (!form.fields.some(field => field.id === id)) return form
  return { ...form, fields: form.fields.filter(field => field.id !== id) }
}
export function moveField(form: FormDefinition, id: string, index: number): FormDefinition {
  const from = form.fields.findIndex(field => field.id === id)
  if (from < 0 || !Number.isInteger(index) || index < 0 || index >= form.fields.length || from === index) return form
  const fields = form.fields.slice()
  const [field] = fields.splice(from, 1)
  if (!field) return form
  fields.splice(index, 0, field)
  return { ...form, fields }
}
export function duplicateField(form: FormDefinition, fieldId: string, id: CreateId = createId): FormDefinition {
  const index = form.fields.findIndex(field => field.id === fieldId)
  const field = form.fields[index]
  if (!field) return form
  const copy = structuredClone(field)
  copy.id = id()
  if ('options' in copy) copy.options = copy.options.map(option => ({ ...option, id: id() }))
  return insertField(form, copy, index + 1)
}
