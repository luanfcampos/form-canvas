import { useEffect, useState } from 'react'
import type { Field, FormDefinition } from '../model/form'
import { createId } from '../model/form'

interface Props { form: FormDefinition; field: Field | undefined; onChange: (form: FormDefinition) => void; onValidityChange: (invalid: boolean) => void }
const input = 'mt-1 w-full rounded border border-slate-400 px-2 py-1'
export function Inspector({ form, field, onChange, onValidityChange }: Props) {
  const [draft, setDraft] = useState<Field | undefined>(field)
  useEffect(() => { setDraft(field); onValidityChange(false) }, [field, onValidityChange])
  function save(next: Field) {
    setDraft(next)
    const options = 'options' in next ? next.options.map(item => item.label.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')) : []
    const invalidOptions = ('options' in next && options.length === 0) || options.some(value => !value) || new Set(options).size !== options.length
    const bounds = 'minLength' in next ? [next.minLength, next.maxLength] : 'min' in next ? [next.min, next.max] : 'minSelections' in next ? [next.minSelections, next.maxSelections] : [null, null]
    const invalidCount = 'minSelections' in next && ((next.minSelections != null && (next.minSelections < 0 || next.minSelections > options.length || !Number.isInteger(next.minSelections))) || (next.maxSelections != null && (next.maxSelections < 0 || next.maxSelections > options.length || !Number.isInteger(next.maxSelections))))
    const invalidLength = 'minLength' in next && [next.minLength, next.maxLength].some(value => value != null && (value < 0 || !Number.isInteger(value)))
    const invalid = !next.label.trim() || invalidOptions || invalidCount || invalidLength || (bounds[0] != null && bounds[1] != null && bounds[0] > bounds[1])
    onValidityChange(invalid)
    if (invalid) return
    onChange({ ...form, fields: form.fields.map(item => item.id === next.id ? next : item) })
  }
  const update = (patch: Partial<Field>) => { if (draft) save({ ...draft, ...patch } as Field) }
  const options = draft && 'options' in draft ? draft.options : []
  const normalized = options.map(item => item.label.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR'))
  const invalidOptions = !!draft && 'options' in draft && (normalized.length === 0 || normalized.some(value => !value) || new Set(normalized).size !== normalized.length)
  const invalidRange = draft && 'minLength' in draft && [draft.minLength, draft.maxLength].some(value => value != null && (value < 0 || !Number.isInteger(value)))
  const invalidSelections = draft?.type === 'multipleChoice' && [draft.minSelections, draft.maxSelections].some(value => value != null && (value < 0 || !Number.isInteger(value) || value > draft.options.length))
  return <div className="grid gap-3 text-sm">
    <label>Título do formulário<input className={input} value={form.title} aria-invalid={!form.title.trim() || form.title.length > 500} aria-describedby={!form.title.trim() || form.title.length > 500 ? "title-error" : undefined} onChange={e => onChange({ ...form, title: e.target.value })} /></label>
    {(!form.title.trim() || form.title.length > 500) && <p id="title-error" role="alert" className="text-red-700">Informe um título com até 500 caracteres.</p>}
    <label>Descrição do formulário<textarea className={input} value={form.description} onChange={e => onChange({ ...form, description: e.target.value })} /></label>
    {draft ? <>
      <label>Rótulo<input className={input} value={draft.label} onChange={e => update({ label: e.target.value })} aria-invalid={!draft.label.trim()} /></label>
      {!draft.label.trim() && <p role="alert" className="text-red-700">Informe um rótulo.</p>}
      <label>Descrição<textarea className={input} value={draft.description} onChange={e => update({ description: e.target.value })} /></label>
      <label><input type="checkbox" checked={draft.required} onChange={e => update({ required: e.target.checked })} /> Obrigatório</label>
      {'placeholder' in draft && <label>Texto de exemplo<input className={input} value={draft.placeholder} onChange={e => update({ placeholder: e.target.value } as Partial<Field>)} /></label>}
      {'options' in draft && <fieldset><legend>Opções</legend>{draft.options.map((option, index) => <div key={option.id} className="flex gap-1"><input aria-label={`Opção ${index + 1}`} className={input} value={option.label} onChange={e => update({ options: draft.options.map(item => item.id === option.id ? { ...item, label: e.target.value } : item) } as Partial<Field>)} /><button type="button" onClick={() => update({ options: draft.options.filter(item => item.id !== option.id) } as Partial<Field>)} aria-label={`Excluir opção ${index + 1}`}>Excluir</button><button type="button" disabled={index === 0} aria-label={`Mover opção ${index + 1} para cima`} onClick={() => { const items = draft.options.slice(); const previous = items[index - 1]; if (!previous) return; items[index - 1] = option; items[index] = previous; update({ options: items } as Partial<Field>) }}>Subir</button><button type="button" disabled={index === draft.options.length - 1} aria-label={`Mover opção ${index + 1} para baixo`} onClick={() => { const items = draft.options.slice(); const following = items[index + 1]; if (!following) return; items[index + 1] = option; items[index] = following; update({ options: items } as Partial<Field>) }}>Descer</button></div>)}<button type="button" disabled={draft.options.length >= 50} className="mt-2 rounded border px-2 py-1 disabled:opacity-40" onClick={() => update({ options: [...draft.options, { id: createId(), label: 'Nova opção' }] } as Partial<Field>)}>Adicionar opção</button>{draft.options.length >= 50 && <p>Limite de 50 opções atingido.</p>}{invalidOptions && <p role="alert" className="text-red-700">As opções devem ser preenchidas e distintas.</p>}</fieldset>}
      {invalidRange && <p role="alert" className="text-red-700">Os limites de texto devem ser inteiros e não negativos.</p>}
      {invalidSelections && <p role="alert" className="text-red-700">Os limites devem ser inteiros entre zero e o número de opções.</p>}
      {'minLength' in draft && <Bounds min={draft.minLength} max={draft.maxLength} label="caracteres" onChange={(min, max) => update({ minLength: min, maxLength: max } as Partial<Field>)} />}
      {draft.type === 'number' && <Bounds min={draft.min} max={draft.max} label="valor" onChange={(min, max) => update({ min, max } as Partial<Field>)} />}
      {draft.type === 'multipleChoice' && <Bounds min={draft.minSelections} max={draft.maxSelections} label="seleções" onChange={(min, max) => update({ minSelections: min, maxSelections: max } as Partial<Field>)} />}
      {draft.type === 'date' && <><label>Data mínima<input type="date" className={input} value={draft.min ?? ''} onChange={e => update({ min: e.target.value || null } as Partial<Field>)} /></label><label>Data máxima<input type="date" className={input} value={draft.max ?? ''} onChange={e => update({ max: e.target.value || null } as Partial<Field>)} /></label>{draft.min && draft.max && draft.min > draft.max && <p role="alert" className="text-red-700">O mínimo deve ser menor ou igual ao máximo.</p>}</>}
    </> : <p>Selecione um campo para editar suas propriedades.</p>}
  </div>
}
function Bounds({ min, max, label, onChange }: { min: number | null; max: number | null; label: string; onChange: (min: number | null, max: number | null) => void }) {
  const value = (s: string) => s === '' ? null : Number(s)
  return <><label>Mínimo de {label}<input type="number" className={input} value={min ?? ''} onChange={e => onChange(value(e.target.value), max)} /></label><label>Máximo de {label}<input type="number" className={input} value={max ?? ''} onChange={e => onChange(min, value(e.target.value))} /></label>{min != null && max != null && min > max && <p role="alert" className="text-red-700">O mínimo deve ser menor ou igual ao máximo.</p>}</>
}
