import { formSchema } from '../model/schema'
import type { FormDefinition } from '../model/form'
export const maxFileSize = 1024 * 1024
export function parseForm(text: string): FormDefinition | null {
  if (new TextEncoder().encode(text).byteLength > maxFileSize) return null
  try {
    const parsed = formSchema.safeParse(JSON.parse(text))
    return parsed.success ? parsed.data : null
  } catch { return null }
}
export function serializeForm(form: FormDefinition): string | null {
  const parsed = formSchema.safeParse(form)
  if (!parsed.success) return null
  const text = JSON.stringify(parsed.data, null, 2)
  return new TextEncoder().encode(text).byteLength <= maxFileSize ? text : null
}
