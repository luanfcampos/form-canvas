import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { FieldType } from '../model/form'

export function PaletteItem({ type, label, onAdd }: { type: FieldType; label: string; onAdd: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `palette:${type}`, data: { type } })
  return <div ref={setNodeRef} className={`flex gap-1 ${isDragging ? 'opacity-50' : ''}`}>
    <button onClick={onAdd} className="min-w-0 flex-1 rounded border border-slate-300 px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-indigo-700">Adicionar {label}</button>
    <button {...attributes} {...listeners} aria-label={`Arrastar ${label}`} className="touch-none rounded border border-slate-300 px-2 focus-visible:outline-2 focus-visible:outline-indigo-700">⋮⋮</button>
  </div>
}

export function InsertionPoint({ index, empty = false }: { index: number; empty?: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `insert:${index}`, data: { index } })
  return <div ref={setNodeRef} aria-hidden="true" className={`${empty ? 'h-28 border border-dashed border-slate-300' : 'h-4'} rounded ${isOver ? 'bg-indigo-600' : 'bg-transparent'}`} />
}
