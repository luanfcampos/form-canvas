import { Inspector } from './editor/Inspector'
import { useEffect, useRef, useState } from 'react'
import { ClipboardList, LayoutGrid, SlidersHorizontal } from 'lucide-react'
import { createField, createForm, duplicateField, exampleForm, fieldCatalog, insertField, moveField, removeField, type FieldType } from './model/form'

export function App() {
  const [form, setForm] = useState(exampleForm)
  const [selected, setSelected] = useState<string | null>(null)
  const [replacement, setReplacement] = useState<'blank' | 'example' | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const trigger = useRef<HTMLButtonElement | null>(null)
  const dialog = useRef<HTMLDialogElement | null>(null)
  useEffect(() => {
    if (replacement) dialog.current?.showModal()
  }, [replacement])
  const field = form.fields.find(item => item.id === selected)

  function add(type: FieldType) {
    const next = createField(type)
    setForm(current => insertField(current, next, current.fields.length))
    setSelected(next.id)
    setAnnouncement(`${next.label} adicionado na posição ${form.fields.length + 1}.`)
  }
  function move(id: string, index: number) {
    const item = form.fields.find(value => value.id === id)
    setForm(current => moveField(current, id, index))
    if (item) setAnnouncement(`${item.label} movido para a posição ${index + 1}.`)
  }
  function remove(id: string) {
    const index = form.fields.findIndex(item => item.id === id)
    const next = form.fields[index + 1] ?? form.fields[index - 1]
    setForm(current => removeField(current, id))
    setSelected(next?.id ?? null)
    setAnnouncement('Campo removido.')
    requestAnimationFrame(() => document.getElementById(next ? `field-${next.id}` : 'palette-heading')?.focus())
  }
  function replace() {
    setForm(replacement === 'blank' ? createForm() : exampleForm())
    setSelected(null)
    setReplacement(null)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  return (
    <div className="flex min-h-dvh flex-col bg-white text-slate-900">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
        <span className="rounded-lg bg-indigo-600 p-2 text-white"><ClipboardList size={20} aria-hidden="true" /></span>
        <span className="mr-auto text-lg font-bold">FormCanvas</span>
        <button className="rounded border border-slate-400 px-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-700" onClick={event => { trigger.current = event.currentTarget; setReplacement('blank') }}>Novo em branco</button>
        <button className="rounded border border-slate-400 px-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-700" onClick={event => { trigger.current = event.currentTarget; setReplacement('example') }}>Carregar exemplo</button>
      </header>
      <div className="grid flex-1 grid-cols-1 wrap-anywhere md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_18rem]">
        <aside aria-label="Campos" className="border-b border-slate-200 p-5 md:border-r md:border-b-0">
          <h2 id="palette-heading" tabIndex={-1} className="flex items-center gap-2 font-semibold"><LayoutGrid size={18} aria-hidden="true" /> Campos</h2>
          <div className="mt-3 grid gap-2">{fieldCatalog.map(item => <button key={item.type} onClick={() => add(item.type)} className="rounded border border-slate-300 px-3 py-2 text-left text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-700">Adicionar {item.label}</button>)}</div>
        </aside>
        <main className="workspace bg-slate-100 p-4 sm:p-8 xl:p-12">
          <article className="mx-auto max-w-3xl rounded-xl border border-slate-200 border-t-4 border-t-indigo-600 bg-white p-5 shadow-sm sm:p-8">
            <h1 className="text-2xl font-bold">{form.title}</h1>
            {form.fields.length === 0 ? <p className="mt-6 rounded-lg border border-dashed border-slate-300 p-8 text-center">Formulário vazio. Adicione um campo.</p> : <ol className="mt-6 grid gap-3">{form.fields.map((item, index) => <li key={item.id} className={`rounded-lg border p-4 ${selected === item.id ? 'border-indigo-600' : 'border-slate-300'}`}>
              <button id={`field-${item.id}`} onClick={() => setSelected(item.id)} className="font-semibold focus-visible:outline-2 focus-visible:outline-indigo-700">{item.label}</button>
              <p className="text-sm text-slate-600">{fieldCatalog.find(entry => entry.type === item.type)?.label}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <button disabled={index === 0} onClick={() => move(item.id, index - 1)} aria-label={`Mover ${item.label} para cima`} className="rounded border px-2 py-1 disabled:opacity-40">Subir</button>
                <button disabled={index === form.fields.length - 1} onClick={() => move(item.id, index + 1)} aria-label={`Mover ${item.label} para baixo`} className="rounded border px-2 py-1 disabled:opacity-40">Descer</button>
                <button onClick={() => { const next = duplicateField(form, item.id); setForm(next); setSelected(next.fields[index + 1]?.id ?? null); setAnnouncement(`${item.label} duplicado.`) }} aria-label={`Duplicar ${item.label}`} className="rounded border px-2 py-1">Duplicar</button>
                <button onClick={() => remove(item.id)} aria-label={`Excluir ${item.label}`} className="rounded border px-2 py-1">Excluir</button>
              </div>
            </li>)}</ol>}
          </article>
        </main>
        <aside aria-label="Propriedades" className="border-t border-slate-200 p-5 md:col-span-2 xl:col-auto xl:border-t-0 xl:border-l"><h2 className="flex items-center gap-2 font-semibold"><SlidersHorizontal size={18} aria-hidden="true" /> Propriedades</h2><div className="mt-3"><Inspector form={form} field={field} onChange={setForm} /></div></aside>
      </div>
      <div aria-live="polite" className="sr-only">{announcement}</div>
      {replacement && <dialog ref={dialog} aria-labelledby="confirm-title" onCancel={() => { setReplacement(null); requestAnimationFrame(() => trigger.current?.focus()) }} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-6 backdrop:bg-black/50"><h2 id="confirm-title" className="text-lg font-bold">Substituir formulário?</h2><p className="mt-2">O formulário atual será substituído.</p><div className="mt-4 flex gap-3"><button autoFocus className="rounded border px-3 py-2" onClick={() => { setReplacement(null); requestAnimationFrame(() => trigger.current?.focus()) }}>Cancelar</button><button className="rounded bg-indigo-700 px-3 py-2 text-white" onClick={replace}>Substituir</button></div></dialog>}
    </div>
  )
}
