import { useDraggable, useDroppable } from '@dnd-kit/core'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactNode } from 'react'
import type { FieldType } from '../model/form'

export function PaletteItem({ type, label, onAdd, disabled }: { type: FieldType; label: string; onAdd: () => void; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `palette:${type}`, data: { type }, disabled })
  return <div ref={setNodeRef} className={`flex gap-1 ${isDragging ? 'opacity-50' : ''}`}>
    <button onClick={onAdd} disabled={disabled} className="min-w-0 flex-1 rounded border border-slate-300 px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-indigo-700">Adicionar {label}</button>
    <button {...attributes} {...listeners} aria-roledescription="arrastável" disabled={disabled} aria-label={`Arrastar ${label}`} className="touch-none rounded border border-slate-300 px-2 focus-visible:outline-2 focus-visible:outline-indigo-700">⋮⋮</button>
  </div>
}

export function InsertionPoint({ index, empty = false }: { index: number; empty?: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `insert:${index}`, data: { index } })
  return <div ref={setNodeRef} aria-hidden="true" className={`${empty ? 'h-28 border border-dashed border-slate-300' : 'h-4'} rounded ${isOver ? 'bg-indigo-600' : 'bg-transparent'}`} />
}

export function SortableField({ id, label, children, selected }: { id: string; label: string; children: ReactNode; selected: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: `field:${id}` })
  return <li id={`sortable-${id}`} ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`rounded-lg border p-4 ${selected ? 'border-indigo-600' : 'border-slate-300'} ${isDragging ? 'opacity-50' : ''}`}>
    <button ref={setActivatorNodeRef} {...attributes} {...listeners} aria-roledescription="ordenável" aria-label={`Arrastar ${label} para reordenar`} className="touch-none rounded border px-2 py-1 focus-visible:outline-2 focus-visible:outline-indigo-700">⋮⋮</button>
    {children}
  </li>
}
