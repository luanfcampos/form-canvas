import { formSchema } from '../model/schema'
import type { FormDefinition } from '../model/form'
export const draftKey = 'formcanvas:draft:v1'
export type DraftResult = { status: 'empty' } | { status: 'ready'; form: FormDefinition } | { status: 'error' }
export function loadDraft(storage: Storage): DraftResult {
  try {
    const raw = storage.getItem(draftKey)
    if (raw === null) return { status: 'empty' }
    if (new TextEncoder().encode(raw).byteLength > 1024 * 1024) return { status: 'error' }
    const result = formSchema.safeParse(JSON.parse(raw))
    return result.success ? { status: 'ready', form: result.data } : { status: 'error' }
  } catch { return { status: 'error' } }
}
export function saveDraft(storage: Storage, form: FormDefinition): boolean {
  try {
    if (!formSchema.safeParse(form).success) return false
    const text = JSON.stringify(form)
    if (new TextEncoder().encode(text).byteLength > 1024 * 1024) return false
    storage.setItem(draftKey, text)
    return true
  } catch { return false }
}
