import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { FormDefinition } from '../model/form'
import { responseSchema } from './validation'

type Answers = Record<string, unknown>
type Props = { form: FormDefinition; definitionInvalid?: boolean }
export function Preview(props: Props) {
  return <PreviewForm key={props.form.id} {...props} />
}
function PreviewForm({ form, definitionInvalid = false }: Props) {
  const prefix = useId()
  const controlId = (id: string) => `${prefix}:control:${id}`
  function focusField(id: string) {
    const target = document.getElementById(controlId(id))
    const control = target?.querySelector<HTMLInputElement>('input') ?? target
    control?.focus()
  }
  const schema = useMemo(() => responseSchema(form), [form])
  const [success, setSuccess] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const { register, control, getValues, setValue, unregister, trigger, clearErrors, handleSubmit, reset, formState: { errors } } = useForm<Answers>({ resolver: zodResolver(schema), shouldUnregister: false })
  const previousFields = useRef(form.fields)
  useEffect(() => {
    const previous = previousFields.current
    if (previous !== form.fields) setSuccess(false)
    const currentIds = new Set(form.fields.map(field => field.id))
    for (const old of previous) if (!currentIds.has(old.id)) { unregister(old.id); clearErrors(old.id) }
    for (const field of form.fields) {
      const old = previous.find(item => item.id === field.id)
      if (!old) continue
      if (old.type !== field.type) { unregister(field.id); clearErrors(field.id); continue }
      const value = getValues(field.id)
      if ('options' in field) {
        const ids = new Set(field.options.map(option => option.id))
        if (Array.isArray(value)) {
          const retained = value.filter(item => typeof item === 'string' && ids.has(item))
          if (retained.length !== value.length) setValue(field.id, retained)
        } else if (typeof value === 'string' && value && !ids.has(value)) setValue(field.id, '')
      }
      const rules = (item: typeof field) => {
        return JSON.stringify(item, (key, value: unknown) => ['label', 'description', 'placeholder'].includes(key) ? undefined : value)
      }
      if (rules(old) !== rules(field)) void trigger(field.id)
    }
    previousFields.current = form.fields
  }, [form.fields, getValues, setValue, unregister, trigger, clearErrors])
  return <section aria-label="Prévia do formulário" className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <p className="text-sm font-semibold text-indigo-700">Prévia</p>
    <h2 className="mt-2 text-2xl font-bold">{form.title}</h2>
    {form.description && <p className="mt-2">{form.description}</p>}
    <p className="mt-3 text-sm text-slate-600">Use apenas dados fictícios nesta prévia.</p>
    <form autoComplete="off" className="mt-6 grid gap-5" noValidate onChangeCapture={() => setSuccess(false)} onSubmit={event => { if (form.fields.length === 0 || definitionInvalid) { event.preventDefault(); return } void handleSubmit(() => { setSubmitted(true); setSuccess(true) }, invalid => {
      setSubmitted(true)
      setSuccess(false)
      requestAnimationFrame(() => {
        const first = form.fields.find(field => invalid[field.id])
        if (first) focusField(first.id)
      })
    })(event) }}>
    {submitted && Object.keys(errors).length > 0 && <div role="alert" className="rounded border border-red-600 p-3"><p className="font-semibold">Revise os campos abaixo.</p><ul>{form.fields.filter(field => errors[field.id]).map(field => <li key={field.id}><a className="underline" href={`#${controlId(field.id)}`} onClick={event => { event.preventDefault(); focusField(field.id) }}>{field.label}</a></li>)}</ul></div>}
    {form.fields.map(field => {
      const error = errors[field.id]?.message
      const descriptionId = `${prefix}:description:${field.id}`
      const errorId = `${prefix}:error:${field.id}`
      const describedBy = [field.description && descriptionId, error && errorId].filter(Boolean).join(' ') || undefined
      const shared = { id: controlId(field.id), required: field.required, 'aria-describedby': describedBy, 'aria-invalid': !!error, className: 'mt-2 w-full rounded border border-slate-400 px-3 py-2' }
      return <div key={field.id}>
        {field.type === 'multipleChoice' || field.type === 'singleChoice' ? <fieldset id={controlId(field.id)} tabIndex={-1} aria-invalid={!!error} aria-describedby={describedBy}>
          <legend className="font-medium">{field.label}{field.required && ' *'}</legend>
          {field.description && <p id={descriptionId} className="text-sm text-slate-600">{field.description}</p>}
          {field.type === 'singleChoice' ? field.options.map(option => <label key={option.id} className="mt-2 flex gap-2"><input type="radio" required={field.required} aria-invalid={!!error} aria-describedby={describedBy} value={option.id} {...register(field.id)} />{option.label}</label>) : <Controller control={control} name={field.id} defaultValue={[]} render={({ field: answer }) => <>{field.options.map(option => <label key={option.id} className="mt-2 flex gap-2"><input type="checkbox" aria-invalid={!!error} aria-describedby={describedBy} checked={Array.isArray(answer.value) && answer.value.includes(option.id)} onChange={e => { const current = Array.isArray(answer.value) ? answer.value : []; answer.onChange(e.target.checked ? [...current, option.id] : current.filter(id => id !== option.id)) }} />{option.label}</label>)}</>} />}
        </fieldset> : field.type === 'consent' ? <><label className="flex gap-2"><input id={controlId(field.id)} type="checkbox" required={field.required} aria-invalid={!!error} {...register(field.id)} aria-describedby={describedBy} />{field.label}{field.required && ' *'}</label>{field.description && <p id={descriptionId} className="text-sm text-slate-600">{field.description}</p>}</> : <>
          <label htmlFor={controlId(field.id)} className="font-medium">{field.label}{field.required && ' *'}</label>
          {field.description && <p id={descriptionId} className="text-sm text-slate-600">{field.description}</p>}
          {field.type === 'longText' ? <textarea {...shared} placeholder={field.placeholder} {...register(field.id)} /> : field.type === 'select' ? <select {...shared} {...register(field.id)} defaultValue=""><option value="">Selecione</option>{field.options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select> : <input {...shared} type={field.type === 'shortText' ? 'text' : field.type} placeholder={'placeholder' in field ? field.placeholder : undefined} {...register(field.id)} />}
        </>}
        {error && <p id={errorId} className="mt-1 text-sm text-red-700">{String(error)}</p>}
      </div>
    })}
    {form.fields.length === 0 && <p>Adicione ao menos um campo para testar o envio.</p>}
    {success && !definitionInvalid && <p role="status" className="text-green-800">Teste concluído. Nenhuma resposta foi enviada.</p>}
    <div className="flex flex-wrap gap-3"><button type="submit" disabled={form.fields.length === 0 || definitionInvalid} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-40">Testar envio</button><button type="button" className="rounded border px-4 py-2" onClick={() => { reset(Object.fromEntries(form.fields.map(field => [field.id, field.type === 'multipleChoice' ? [] : field.type === 'consent' ? false : '']))); setSubmitted(false); setSuccess(false) }}>Limpar respostas</button></div>
    </form>
  </section>
}
