import type { FormDefinition } from '../model/form'

export interface History { past: FormDefinition[]; present: FormDefinition; future: FormDefinition[]; group: number | null }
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
  if (state.present === action.value) return state
  const grouped = action.group !== null && action.group === state.group
  return { past: grouped ? state.past : [...state.past, state.present].slice(-50), present: action.value, future: [], group: action.group }
}
