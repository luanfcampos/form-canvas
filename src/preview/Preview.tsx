import { useEffect, useMemo, useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { FormDefinition } from '../model/form'
import { responseSchema } from './validation'

type Answers = Record<string, unknown>
export function Preview({ form }: { form: FormDefinition }) {
  const schema = useMemo(() => responseSchema(form), [form])
  const { register, control, getValues, setValue, unregister, trigger, clearErrors, formState: { errors } } = useForm<Answers>({ resolver: zodResolver(schema), shouldUnregister: false })
  const previousFields = useRef(form.fields)
  useEffect(() => {
    const previous = previousFields.current
    const currentIds = new Set(form.fields.map(field => field.id))
    for (const old of previous) if (!currentIds.has(old.id)) { unregister(old.id); clearErrors(old.id) }
    for (const field of form.fields) {
      const old = previous.find(item => item.id === field.id)
      if (!old) continue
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
    <div className="mt-6 grid gap-5">{form.fields.map(field => {
      const error = errors[field.id]?.message
      const descriptionId = `${field.id}-description`
      const errorId = `${field.id}-error`
      const describedBy = [field.description && descriptionId, error && errorId].filter(Boolean).join(' ') || undefined
      const shared = { id: field.id, 'aria-describedby': describedBy, 'aria-invalid': !!error, className: 'mt-2 w-full rounded border border-slate-400 px-3 py-2' }
      return <div key={field.id}>
        {field.type === 'multipleChoice' || field.type === 'singleChoice' ? <fieldset aria-describedby={describedBy}>
          <legend className="font-medium">{field.label}{field.required && ' *'}</legend>
          {field.description && <p id={descriptionId} className="text-sm text-slate-600">{field.description}</p>}
          {field.type === 'singleChoice' ? field.options.map(option => <label key={option.id} className="mt-2 flex gap-2"><input type="radio" value={option.id} {...register(field.id)} />{option.label}</label>) : <Controller control={control} name={field.id} defaultValue={[]} render={({ field: answer }) => <>{field.options.map(option => <label key={option.id} className="mt-2 flex gap-2"><input type="checkbox" checked={Array.isArray(answer.value) && answer.value.includes(option.id)} onChange={e => { const current = Array.isArray(answer.value) ? answer.value : []; answer.onChange(e.target.checked ? [...current, option.id] : current.filter(id => id !== option.id)) }} />{option.label}</label>)}</>} />}
        </fieldset> : field.type === 'consent' ? <><label className="flex gap-2"><input type="checkbox" {...register(field.id)} aria-describedby={describedBy} />{field.label}{field.required && ' *'}</label>{field.description && <p id={descriptionId} className="text-sm text-slate-600">{field.description}</p>}</> : <>
          <label htmlFor={field.id} className="font-medium">{field.label}{field.required && ' *'}</label>
          {field.description && <p id={descriptionId} className="text-sm text-slate-600">{field.description}</p>}
          {field.type === 'longText' ? <textarea {...shared} placeholder={field.placeholder} {...register(field.id)} /> : field.type === 'select' ? <select {...shared} {...register(field.id)} defaultValue=""><option value="">Selecione</option>{field.options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select> : <input {...shared} type={field.type === 'shortText' ? 'text' : field.type} placeholder={'placeholder' in field ? field.placeholder : undefined} {...register(field.id)} />}
        </>}
        {error && <p id={errorId} className="mt-1 text-sm text-red-700">{String(error)}</p>}
      </div>
    })}</div>
  </section>
}
