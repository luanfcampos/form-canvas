import { useEffect, useId, useState, type ReactNode } from 'react'
import type { Field, FormDefinition } from '../model/form'
import { createId } from '../model/form'
import { fieldSchema, formPropertiesSchema } from '../model/schema'
import { maxOptions, normalizeOptionLabel } from '../model/limits'

interface Props { form: FormDefinition; field: Field | undefined; onChange: (form: FormDefinition) => void; onValidityChange: (invalid: boolean) => void }
const input = 'mt-1 min-w-0 w-full rounded border border-slate-400 px-2 py-1'
type Properties = Pick<FormDefinition, 'title' | 'description' | 'submitLabel'>

export function Inspector({ form, field, onChange, onValidityChange }: Props) {
  const [draft, setDraft] = useState(field)
  const [properties, setProperties] = useState<Properties>(form)
  const fieldResult = draft ? fieldSchema.safeParse(draft) : null
  const propertyResult = formPropertiesSchema.safeParse({ title: properties.title, description: properties.description, submitLabel: properties.submitLabel })
  const invalid = fieldResult?.success === false || !propertyResult.success
  useEffect(() => { setDraft(field) }, [field])
  useEffect(() => { setProperties({ title: form.title, description: form.description, submitLabel: form.submitLabel }) }, [form.id, form.title, form.description, form.submitLabel])
  useEffect(() => { onValidityChange(invalid) }, [invalid, onValidityChange])
  function update(patch: Partial<Field>) {
    if (!draft) return
    const next = { ...draft, ...patch } as Field
    setDraft(next)
    if (fieldSchema.safeParse(next).success) onChange({ ...form, fields: form.fields.map(item => item.id === next.id ? next : item) })
  }
  function updateProperties(patch: Partial<Properties>) {
    const next = { title: properties.title, description: properties.description, submitLabel: properties.submitLabel, ...patch }
    setProperties(next)
    if (formPropertiesSchema.safeParse(next).success) onChange({ ...form, ...next })
  }
  const fieldError = (key: string) => fieldResult?.success === false ? fieldResult.error.issues.find(issue => issue.path[0] === key)?.message : undefined
  const propertyError = (key: string) => !propertyResult.success ? propertyResult.error.issues.find(issue => issue.path[0] === key)?.message : undefined
  const generalError = fieldResult?.success === false ? fieldResult.error.issues.find(issue => !issue.path.length)?.message : undefined
  return <div className="grid gap-3 text-sm">
    <Property label="Título do formulário" value={properties.title} error={propertyError('title')} onChange={title => updateProperties({ title })} />
    <Property label="Descrição do formulário" multiline value={properties.description} error={propertyError('description')} onChange={description => updateProperties({ description })} />
    {draft ? <>
      <Property label="Rótulo" value={draft.label} error={!draft.label.trim() ? 'Informe um rótulo.' : fieldError('label')} onChange={label => update({ label })} />
      <Property label="Descrição" multiline value={draft.description} error={fieldError('description')} onChange={description => update({ description })} />
      <label><input type="checkbox" checked={draft.required} onChange={e => update({ required: e.target.checked })} /> Obrigatório</label>
      {'placeholder' in draft && <Property label="Texto de exemplo" value={draft.placeholder} error={fieldError('placeholder')} onChange={placeholder => update({ placeholder })} />}
      {'options' in draft && <OptionEditor options={draft.options} error={fieldError('options')} onChange={options => update({ options })} />}
      {'minLength' in draft && <Bounds min={draft.minLength} max={draft.maxLength} label="caracteres" error={generalError || fieldError('minLength') || fieldError('maxLength')} onChange={(minLength, maxLength) => update({ minLength, maxLength })} />}
      {draft.type === 'number' && <Bounds min={draft.min} max={draft.max} label="valor" error={generalError || fieldError('min') || fieldError('max')} onChange={(min, max) => update({ min, max })} />}
      {draft.type === 'multipleChoice' && <Bounds min={draft.minSelections} max={draft.maxSelections} label="seleções" error={generalError || fieldError('minSelections') || fieldError('maxSelections')} onChange={(minSelections, maxSelections) => update({ minSelections, maxSelections })} />}
      {draft.type === 'date' && <ErrorGroup error={generalError || fieldError('min') || fieldError('max')}>{describedBy => <>
        <label>Data mínima<input type="date" className={input} aria-describedby={describedBy} value={draft.min ?? ''} onChange={e => update({ min: e.target.value || null })} /></label>
        <label>Data máxima<input type="date" className={input} aria-describedby={describedBy} value={draft.max ?? ''} onChange={e => update({ max: e.target.value || null })} /></label>
      </>}</ErrorGroup>}
    </> : <p>Selecione um campo para editar suas propriedades.</p>}
  </div>
}
function ErrorGroup({ error, children }: { error?: string; children: (id: string | undefined) => ReactNode }) {
  const id = useId()
  return <>{children(error ? id : undefined)}{error && <p id={id} role="alert" className="text-red-700">{error}</p>}</>
}
function Property({ label, value, onChange, error, multiline = false }: { label: string; value: string; onChange: (value: string) => void; error?: string; multiline?: boolean }) {
  return <ErrorGroup error={error}>{describedBy => {
    const props = { className: input, value, 'aria-invalid': !!error, 'aria-describedby': describedBy, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value) }
    return <label>{label}{multiline ? <textarea {...props} /> : <input {...props} />}</label>
  }}</ErrorGroup>
}
function Bounds({ min, max, label, error, onChange }: { min: number | null; max: number | null; label: string; error?: string; onChange: (min: number | null, max: number | null) => void }) {
  const value = (s: string) => s === '' ? null : Number(s)
  return <ErrorGroup error={error}>{describedBy => <>
    <label>Mínimo de {label}<input type="number" className={input} aria-invalid={!!error} aria-describedby={describedBy} value={min ?? ''} onChange={e => onChange(value(e.target.value), max)} /></label>
    <label>Máximo de {label}<input type="number" className={input} aria-invalid={!!error} aria-describedby={describedBy} value={max ?? ''} onChange={e => onChange(min, value(e.target.value))} /></label>
  </>}</ErrorGroup>
}
function OptionEditor({ options, error, onChange }: { options: { id: string; label: string }[]; error?: string; onChange: (options: { id: string; label: string }[]) => void }) {
  const prefix = useId()
  const [announcement, setAnnouncement] = useState('')
  function move(index: number, to: number) {
    const next = options.slice()
    const option = next[index], other = next[to]
    if (!option || !other) return
    next[to] = option
    next[index] = other
    onChange(next)
    setAnnouncement(`Opção movida para a posição ${to + 1}.`)
    requestAnimationFrame(() => document.getElementById(`${prefix}-${option.id}`)?.focus())
  }
  return <ErrorGroup error={error}>{describedBy => <fieldset aria-describedby={describedBy} className="min-w-0">
    <legend>Opções</legend>
    {options.map((option, index) => <div key={option.id} className="mt-2 flex flex-wrap gap-1">
      <input id={`${prefix}-${option.id}`} aria-label={`Opção ${index + 1}`} aria-invalid={!!error} aria-describedby={describedBy} className={input} value={option.label} onChange={e => onChange(options.map(item => item.id === option.id ? { ...item, label: e.target.value } : item))} />
      <button type="button" onClick={() => {
        const next = options[index + 1] ?? options[index - 1]
        onChange(options.filter(item => item.id !== option.id))
        setAnnouncement('Opção excluída.')
        requestAnimationFrame(() => document.getElementById(next ? `${prefix}-${next.id}` : `${prefix}-add`)?.focus())
      }} aria-label={`Excluir opção ${index + 1}`}>Excluir</button>
      <button type="button" disabled={index === 0} aria-label={`Mover opção ${index + 1} para cima`} onClick={() => move(index, index - 1)}>Subir</button>
      <button type="button" disabled={index === options.length - 1} aria-label={`Mover opção ${index + 1} para baixo`} onClick={() => move(index, index + 1)}>Descer</button>
    </div>)}
    <button id={`${prefix}-add`} type="button" disabled={options.length >= maxOptions} className="mt-2 rounded border px-2 py-1 disabled:opacity-40" onClick={() => {
      let number = 1
      while (options.some(option => normalizeOptionLabel(option.label) === `opção ${number}`)) number++
      onChange([...options, { id: createId(), label: `Opção ${number}` }])
    }}>Adicionar opção</button>
    {options.length >= maxOptions && <p>Limite de 50 opções atingido.</p>}
    <span aria-live="polite" className="sr-only">{announcement}</span>
  </fieldset>}</ErrorGroup>
}
