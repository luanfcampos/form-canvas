import { createField, fieldCatalog, insertField, type CreateId, type FormDefinition } from '../model/form'

export function insertFromDrag(form: FormDefinition, activeId: string, targetId: string | null, createId: CreateId): FormDefinition {
  const type = fieldCatalog.find(item => `palette:${item.type}` === activeId)?.type
  const match = targetId?.match(/^insert:(\d+)$/)
  if (!type || !match || form.fields.length >= 100) return form
  const index = Number(match[1])
  if (index > form.fields.length) return form
  return insertField(form, createField(type, createId), index)
}
