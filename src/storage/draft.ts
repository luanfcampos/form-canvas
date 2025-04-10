import { parseForm, serializeForm } from '../files/portability'
import type { FormDefinition } from '../model/form'
export const draftKey = 'formcanvas:draft:v1'
export type DraftResult = { status: 'empty' } | { status: 'ready'; form: FormDefinition } | { status: 'error' }
export function loadDraft(storage: Storage): DraftResult {
  try {
    const raw = storage.getItem(draftKey)
    if (raw === null) return { status: 'empty' }
    const form = parseForm(raw)
    return form ? { status: 'ready', form } : { status: 'error' }
  } catch { return { status: 'error' } }
}
export function saveDraft(storage: Storage, form: FormDefinition): boolean {
  try {
    const text = serializeForm(form)
    if (text === null) return false
    storage.setItem(draftKey, text)
    return true
  } catch { return false }
}
