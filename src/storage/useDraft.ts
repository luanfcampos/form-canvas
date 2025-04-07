import { useEffect, useRef, useState } from 'react'
import { loadDraft, saveDraft, type DraftResult } from './draft'
import type { FormDefinition } from '../model/form'

export function readInitialDraft(): DraftResult {
  try { return loadDraft(window.localStorage) } catch { return { status: 'error' } }
}
export function useDraft(form: FormDefinition, initial: DraftResult) {
  const [blocked, setBlocked] = useState(initial.status === 'error')
  const [status, setStatus] = useState<'saving' | 'saved' | 'error'>(initial.status === 'error' ? 'error' : 'saving')
  const latest = useRef(form)
  latest.current = form
  const blockedRef = useRef(blocked)
  blockedRef.current = blocked
  useEffect(() => {
    if (blocked) return
    setStatus('saving')
    const timer = window.setTimeout(() => {
      try { setStatus(saveDraft(window.localStorage, form) ? 'saved' : 'error') } catch { setStatus('error') }
    }, 500)
    return () => window.clearTimeout(timer)
  }, [form, blocked])
  useEffect(() => {
    function flush() {
      if (blockedRef.current) return
      try { saveDraft(window.localStorage, latest.current) } catch { /* Storage may be unavailable. */ }
    }
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])
  function allowReplacement() { setBlocked(false) }
  return { status, blocked, allowReplacement }
}
