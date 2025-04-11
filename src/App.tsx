import { closestCenter, pointerWithin, DndContext, KeyboardSensor, MouseSensor, TouchSensor, type CollisionDetection, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { InsertionPoint, PaletteItem, SortableField } from './editor/DragControls'
import { editorKeyboardCoordinates } from './editor/keyboard'
import { maxFields } from './model/limits'
import { insertFromDrag } from './editor/drag'
import { readInitialDraft, useDraft } from './storage/useDraft'
import { maxFileSize, parseForm, serializeForm } from './files/portability'
import { historyReducer, initialHistory } from './editor/history'
import { Inspector } from './editor/Inspector'
import { lazy, Suspense, useEffect, useReducer, useRef, useState } from 'react'
import { ClipboardList, LayoutGrid, SlidersHorizontal } from 'lucide-react'
import { createField, createForm, duplicateField, exampleForm, fieldCatalog, insertField, moveField, removeField, type FieldType, type FormDefinition, createId } from './model/form'

const Preview = lazy(() => import('./preview/Preview').then(module => ({ default: module.Preview })))

export function App() {
  const [initial] = useState(readInitialDraft)
  const [history, dispatch] = useReducer(historyReducer, initial, draft => initialHistory(draft.status === 'ready' ? draft.form : exampleForm()))
  const form = history.present
  const draft = useDraft(form, initial)
  const group = useRef<number | null>(null)
  const groupCounter = useRef(0)
  function setForm(value: FormDefinition | ((current: FormDefinition) => FormDefinition)) {
    const next = typeof value === 'function' ? value(form) : value
    dispatch({ type: 'change', value: next, group: group.current })
  }
  function endGroup() { group.current = null; dispatch({ type: 'endGroup' }) }
  function travel(type: 'undo' | 'redo') { endGroup(); dispatch({ type }); setSelected(null) }
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit'].includes(target.type)))) return
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 'z') { event.preventDefault(); travel(event.shiftKey ? 'redo' : 'undo') }
      else if (key === 'y' && !event.metaKey && !event.shiftKey) { event.preventDefault(); travel('redo') }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  })
  const [selected, setSelected] = useState<string | null>(null)
  const [replacement, setReplacement] = useState<'blank' | 'example' | 'import' | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [pendingImport, setPendingImport] = useState<FormDefinition | null>(null)
  const [fileError, setFileError] = useState('')
  const [invalidDraft, setInvalidDraft] = useState(false)
  const fileInput = useRef<HTMLInputElement | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [previewOpened, setPreviewOpened] = useState(false)
  const [mobilePanel, setMobilePanel] = useState<'fields' | 'properties' | null>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const dialog = useRef<HTMLDialogElement | null>(null)
  useEffect(() => {
    if (replacement) dialog.current?.showModal()
  }, [replacement])
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 8 } }), useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: editorKeyboardCoordinates }))
  const collision: CollisionDetection = args => (args.pointerCoordinates ? pointerWithin : closestCenter)({ ...args, droppableContainers: args.droppableContainers.filter(item => String(item.id).startsWith(String(args.active.id).startsWith('palette:') ? 'insert:' : 'field:')) })
  function onDragEnd(event: DragEndEvent) {
    endGroup()
    if (String(event.active.id).startsWith('field:')) {
      const id = String(event.active.id).slice(6)
      const target = event.over && String(event.over.id).startsWith('field:') ? String(event.over.id).slice(6) : null
      const index = form.fields.findIndex(item => item.id === target)
      const old = form.fields.findIndex(item => item.id === id)
      if (index >= 0 && old >= 0 && index !== old) {
        move(id, index)
        requestAnimationFrame(() => document.getElementById(`sortable-${id}`)?.querySelector<HTMLButtonElement>('button')?.focus())
      }
      return
    }
    const next = insertFromDrag(form, String(event.active.id), event.over ? String(event.over.id) : null, createId)
    if (next === form) return
    const inserted = next.fields.find(item => !form.fields.some(previous => previous.id === item.id))
    setForm(next)
    setSelected(inserted?.id ?? null)
    if (inserted) setAnnouncement(`${inserted.label} adicionado na posição ${next.fields.indexOf(inserted) + 1}.`)
  }
  const field = form.fields.find(item => item.id === selected)

  function add(type: FieldType) {
    if (form.fields.length >= maxFields) return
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
    requestAnimationFrame(() => document.getElementById(next ? `field-${next.id}` : 'editor-title')?.focus())
  }
  function replace() {
    setForm(replacement === 'blank' ? createForm() : replacement === 'import' && pendingImport ? pendingImport : exampleForm())
    setPendingImport(null)
    setSelected(null)
    setReplacement(null)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  async function importFile(file: File | undefined) {
    setFileError('')
    if (!file) return
    if (file.size > maxFileSize) { setFileError('O arquivo deve ter no máximo 1 MiB.'); return }
    try {
      const parsed = parseForm(await file.text())
      if (!parsed) { setFileError('Arquivo inválido ou incompatível.'); return }
      setPendingImport(parsed)
      setReplacement('import')
    } catch { setFileError('Não foi possível ler o arquivo.') }
  }
  function exportFile() {
    const json = invalidDraft ? null : serializeForm(form)
    if (!json) { setFileError('Corrija as configurações antes de exportar.'); return }
    setFileError('')
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url; link.download = 'formcanvas.json'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="flex min-h-dvh flex-col bg-white text-slate-900" onFocusCapture={event => {
      if (event.target instanceof HTMLInputElement && ['text', 'number', 'date', 'email', 'url'].includes(event.target.type) || event.target instanceof HTMLTextAreaElement) group.current = ++groupCounter.current
    }} onBlurCapture={event => { if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) endGroup() }}>
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
        <span className="rounded-lg bg-indigo-600 p-2 text-white"><ClipboardList size={20} aria-hidden="true" /></span>
        <span className="text-lg font-bold">FormCanvas</span>
        <span role="status" className="mr-auto w-48 max-w-full shrink-0 text-sm text-slate-600">{draft.status === 'saving' ? 'Salvando' : draft.status === 'saved' ? 'Salvo neste navegador' : 'Não foi possível salvar neste navegador'}</span>
        {draft.blocked && <button onClick={() => { if (window.confirm('O rascunho anterior não pôde ser lido. Substituí-lo pelo formulário atual?')) draft.allowReplacement() }} className="rounded border px-3 py-2">Substituir rascunho ilegível</button>}
        <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={event => { void importFile(event.target.files?.[0]); event.target.value = '' }} />
        <button onClick={event => { trigger.current = event.currentTarget; fileInput.current?.click() }} className="rounded border px-3 py-2">Importar JSON</button>
        <button onClick={exportFile} disabled={invalidDraft} className="rounded border px-3 py-2 disabled:opacity-40">Exportar JSON</button>
        <button onClick={() => { setPreviewOpened(true); setShowPreview(value => !value) }} aria-pressed={showPreview} className="rounded bg-indigo-700 px-3 py-2 text-white">{showPreview ? 'Voltar ao editor' : 'Prévia'}</button>
        <button disabled={!history.past.length} onClick={() => travel('undo')} className="rounded border px-3 py-2 disabled:opacity-40">Desfazer</button>
        <button disabled={!history.future.length} onClick={() => travel('redo')} className="rounded border px-3 py-2 disabled:opacity-40">Refazer</button>
        <button className="rounded border border-slate-400 px-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-700" onClick={event => { trigger.current = event.currentTarget; setReplacement('blank') }}>Novo em branco</button>
        <button className="rounded border border-slate-400 px-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-700" onClick={event => { trigger.current = event.currentTarget; setReplacement('example') }}>Carregar exemplo</button>
      </header>
      {fileError && <p role="alert" className="px-4 py-2 text-red-700">{fileError}</p>}
      <nav aria-label="Painéis do editor" className="flex flex-wrap gap-2 border-b border-slate-200 p-3 md:hidden">
        <button aria-expanded={mobilePanel === 'fields'} aria-controls="field-panel" onClick={() => setMobilePanel(current => current === 'fields' ? null : 'fields')} className="rounded border px-3 py-2">Campos</button>
        <button aria-expanded={mobilePanel === 'properties'} aria-controls="properties-panel" onClick={() => setMobilePanel(current => current === 'properties' ? null : 'properties')} className="rounded border px-3 py-2">Propriedades</button>
      </nav>
      <DndContext sensors={sensors} collisionDetection={collision} onDragEnd={onDragEnd} accessibility={{
        screenReaderInstructions: { draggable: 'Para iniciar o arraste, pressione espaço. Use as setas para mover, espaço para soltar e Escape para cancelar.' },
        announcements: {
          onDragStart: () => 'Arraste iniciado.',
          onDragOver: ({ over }) => over ? 'Destino de inserção selecionado.' : 'Fora da área de inserção.',
          onDragEnd: ({ active, over }) => over ? (String(active.id).startsWith('field:') ? 'Campo reordenado.' : 'Campo inserido.') : 'Arraste cancelado.',
          onDragCancel: () => 'Arraste cancelado.',
        },
      }}><div className="grid flex-1 grid-cols-1 wrap-anywhere md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_18rem]">
        <aside id="field-panel" aria-label="Campos" className={`${mobilePanel === 'fields' ? 'block' : 'hidden'} border-b border-slate-200 p-5 md:block md:border-r md:border-b-0`}>
          <h2 id="palette-heading" tabIndex={-1} className="flex items-center gap-2 font-semibold"><LayoutGrid size={18} aria-hidden="true" /> Campos</h2>
          {form.fields.length >= maxFields && <p className="mt-2 text-sm">Limite de 100 campos atingido.</p>}
          <div className="mt-3 grid gap-2">{fieldCatalog.map(item => <PaletteItem key={item.type} type={item.type} label={item.label} disabled={form.fields.length >= maxFields} onAdd={() => add(item.type)} />)}</div>
        </aside>
        <main className={`workspace min-w-0 bg-slate-100 p-4 sm:p-8 xl:p-12 ${showPreview ? 'xl:grid xl:grid-cols-2 xl:items-start xl:gap-4' : ''}`}>
          <div className={showPreview ? 'hidden xl:block' : 'block'}>
          <article className="mx-auto max-w-3xl rounded-xl border border-slate-200 border-t-4 border-t-indigo-600 bg-white p-5 shadow-sm sm:p-8">
            <h1 id="editor-title" tabIndex={-1} className="text-2xl font-bold">{form.title}</h1>
            <InsertionPoint index={0} empty={form.fields.length === 0} />
            {form.fields.length === 0 ? <p className="mt-6 rounded-lg border border-dashed border-slate-300 p-8 text-center">Formulário vazio. Adicione um campo.</p> : <SortableContext items={form.fields.map(item => `field:${item.id}`)} strategy={verticalListSortingStrategy}><ol className="mt-6 grid gap-3">{form.fields.map((item, index) => <SortableField key={item.id} id={item.id} label={item.label} selected={selected === item.id}>
              {index > 0 && <InsertionPoint index={index} />}<button id={`field-${item.id}`} onClick={() => setSelected(item.id)} className="font-semibold focus-visible:outline-2 focus-visible:outline-indigo-700">{item.label}</button>
              <p className="text-sm text-slate-600">{fieldCatalog.find(entry => entry.type === item.type)?.label}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <button disabled={index === 0} onClick={event => { const button = event.currentTarget; move(item.id, index - 1); requestAnimationFrame(() => button.disabled ? document.getElementById(`sortable-${item.id}`)?.querySelector<HTMLButtonElement>('button')?.focus() : button.focus()) }} aria-label={`Mover ${item.label} para cima`} className="rounded border px-2 py-1 disabled:opacity-40">Subir</button>
                <button disabled={index === form.fields.length - 1} onClick={event => { const button = event.currentTarget; move(item.id, index + 1); requestAnimationFrame(() => button.disabled ? document.getElementById(`sortable-${item.id}`)?.querySelector<HTMLButtonElement>('button')?.focus() : button.focus()) }} aria-label={`Mover ${item.label} para baixo`} className="rounded border px-2 py-1 disabled:opacity-40">Descer</button>
                <button disabled={form.fields.length >= maxFields} onClick={() => { const next = duplicateField(form, item.id); setForm(next); setSelected(next.fields[index + 1]?.id ?? null); setAnnouncement(`${item.label} duplicado.`) }} aria-label={`Duplicar ${item.label}`} className="rounded border px-2 py-1 disabled:opacity-40">Duplicar</button>
                <button onClick={() => remove(item.id)} aria-label={`Excluir ${item.label}`} className="rounded border px-2 py-1">Excluir</button>
              </div>
            </SortableField>)}</ol></SortableContext>}
            {form.fields.length > 0 && <InsertionPoint index={form.fields.length} />}
          </article>
          </div>
          <div className={showPreview ? 'block' : 'hidden'}>{previewOpened && <Suspense fallback={<p>Carregando prévia...</p>}><Preview form={form} definitionInvalid={invalidDraft || !serializeForm(form)} /></Suspense>}</div>
        </main>
        <aside id="properties-panel" aria-label="Propriedades" className={`${mobilePanel === 'properties' ? 'block' : 'hidden'} border-t border-slate-200 p-5 md:col-span-2 md:block xl:col-auto xl:border-t-0 xl:border-l`}><h2 className="flex items-center gap-2 font-semibold"><SlidersHorizontal size={18} aria-hidden="true" /> Propriedades</h2><div className="mt-3"><Inspector form={form} field={field} onChange={setForm} onValidityChange={setInvalidDraft} /></div></aside>
      </div></DndContext>
      <div aria-live="polite" className="sr-only">{announcement}</div>
      {replacement && <dialog ref={dialog} aria-labelledby="confirm-title" onCancel={() => { setReplacement(null); requestAnimationFrame(() => trigger.current?.focus()) }} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-6 backdrop:bg-black/50"><h2 id="confirm-title" className="text-lg font-bold">Substituir formulário?</h2><p className="mt-2">O formulário atual será substituído.</p><div className="mt-4 flex gap-3"><button autoFocus className="rounded border px-3 py-2" onClick={() => { setReplacement(null); requestAnimationFrame(() => trigger.current?.focus()) }}>Cancelar</button><button className="rounded bg-indigo-700 px-3 py-2 text-white" onClick={replace}>Substituir</button></div></dialog>}
    </div>
  )
}
