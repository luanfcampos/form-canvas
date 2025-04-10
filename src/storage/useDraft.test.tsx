import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createForm } from '../model/form'
import { draftKey } from './draft'
import { readInitialDraft, useDraft } from './useDraft'

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); localStorage.clear() })
it('debounces changes and flushes the latest document on pagehide', () => {
  vi.useFakeTimers()
  const form = createForm()
  const { rerender, result } = renderHook(({ value }) => useDraft(value, { status: 'empty' }), { initialProps: { value: form } })
  act(() => vi.advanceTimersByTime(500))
  expect(result.current.status).toBe('saved')
  const edited = { ...form, title: 'Rascunho editado' }
  rerender({ value: edited })
  expect(JSON.parse(localStorage.getItem(draftKey)!).title).toBe(form.title)
  act(() => window.dispatchEvent(new Event('pagehide')))
  expect(JSON.parse(localStorage.getItem(draftKey)!)).toEqual(edited)
  expect(readInitialDraft()).toEqual({ status: 'ready', form: edited })
})
it('preserves unreadable drafts until replacement is allowed', () => {
  vi.useFakeTimers()
  localStorage.setItem(draftKey, '{"schemaVersion":99}')
  const form = createForm()
  const { result } = renderHook(() => useDraft(form, readInitialDraft()))
  act(() => { vi.advanceTimersByTime(1000); window.dispatchEvent(new Event('pagehide')) })
  expect(localStorage.getItem(draftKey)).toBe('{"schemaVersion":99}')
  act(() => result.current.allowReplacement())
  act(() => vi.advanceTimersByTime(500))
  expect(readInitialDraft()).toEqual({ status: 'ready', form })
})
it('reports quota errors and recovers on the next edit', () => {
  vi.useFakeTimers()
  const form = createForm()
  const failure = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('QuotaExceededError') })
  const { result, rerender } = renderHook(({ value }) => useDraft(value, { status: 'empty' }), { initialProps: { value: form } })
  act(() => vi.advanceTimersByTime(500))
  expect(result.current.status).toBe('error')
  failure.mockRestore()
  rerender({ value: { ...form, title: 'Novo título' } })
  act(() => vi.advanceTimersByTime(500))
  expect(result.current.status).toBe('saved')
})
