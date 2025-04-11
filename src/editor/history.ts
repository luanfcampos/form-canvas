import type { FormDefinition } from '../model/form'

interface Snapshot { past: FormDefinition[]; present: FormDefinition; future: FormDefinition[] }
export interface History extends Snapshot { group: { id: number; start: Snapshot } | null }
const equal = (a: FormDefinition, b: FormDefinition) => a === b || JSON.stringify(a) === JSON.stringify(b)
export type HistoryAction = { type: 'change'; value: FormDefinition; group: number | null } | { type: 'undo' } | { type: 'redo' } | { type: 'endGroup' }
export const initialHistory = (present: FormDefinition): History => ({ past: [], present, future: [], group: null })
export function historyReducer(state: History, action: HistoryAction): History {
  if (action.type === 'endGroup') return state.group === null ? state : { ...state, group: null }
  if (action.type === 'undo') {
    const previous = state.past.at(-1)
    if (!previous) return state
    return { past: state.past.slice(0, -1), present: previous, future: [state.present, ...state.future], group: null }
  }
  if (action.type === 'redo') {
    const next = state.future[0]
    if (!next) return state
    return { past: [...state.past, state.present].slice(-50), present: next, future: state.future.slice(1), group: null }
  }
  if (equal(state.present, action.value)) return state
  const group = action.group === null ? null : state.group?.id === action.group ? state.group : { id: action.group, start: { past: state.past, present: state.present, future: state.future } }
  const start = group?.start ?? state
  if (equal(start.present, action.value)) return { ...start, group }
  return { past: [...start.past, start.present].slice(-50), present: action.value, future: [], group }
}
