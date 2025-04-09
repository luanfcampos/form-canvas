import { expect, it, vi } from 'vitest'
import { createForm, exampleForm } from '../model/form'
import { draftKey, loadDraft, saveDraft } from './draft'

it('round trips a definition including an empty form', () => {
  const form = createForm(() => 'form')
  const store = { value: '', getItem: vi.fn(() => store.value || null), setItem: vi.fn((_key: string, value: string) => { store.value = value }) } as unknown as Storage
  expect(loadDraft(store)).toEqual({ status: 'empty' })
  expect(saveDraft(store, form)).toBe(true)
  expect(loadDraft(store)).toEqual({ status: 'ready', form })
})
it('preserves corrupted and unsupported drafts and reports unavailable storage', () => {
  const raw = '{"schemaVersion":99}'
  const store = { getItem: vi.fn(() => raw), setItem: vi.fn() } as unknown as Storage
  expect(loadDraft(store)).toEqual({ status: 'error' })
  expect(store.setItem).not.toHaveBeenCalled()
  expect(loadDraft({ getItem: () => 'x'.repeat(1024 * 1024 + 1) } as unknown as Storage)).toEqual({ status: 'error' })
  expect(draftKey).toBe('formcanvas:draft:v1')
  const failing = { getItem: () => { throw new Error() }, setItem: () => { throw new Error() } } as unknown as Storage
  expect(loadDraft(failing)).toEqual({ status: 'error' })
  expect(saveDraft(failing, exampleForm())).toBe(false)
})
