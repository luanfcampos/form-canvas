import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { exampleForm } from '../model/form'
import { Preview } from './Preview'

afterEach(cleanup)
it('keeps compatible values across label and order changes and clears removed choices', async () => {
  let n = 0
  const form = exampleForm(() => `id-${++n}`)
  const choice = form.fields[2]!
  if (choice.type !== 'select') throw new Error()
  const { rerender } = render(<Preview form={form} />)
  fireEvent.change(screen.getByLabelText('Nome *'), { target: { value: 'Ana' } })
  fireEvent.change(screen.getByLabelText('Turno'), { target: { value: choice.options[0]!.id } })
  const renamed = { ...form, fields: [{ ...form.fields[1]!, label: 'Correio' }, { ...form.fields[0]!, label: 'Nome completo' }, choice] }
  rerender(<Preview form={renamed} />)
  expect((screen.getByLabelText('Nome completo *') as HTMLInputElement).value).toBe('Ana')
  expect((screen.getByLabelText('Turno') as HTMLSelectElement).value).toBe(choice.options[0]!.id)
  const updated = { ...renamed, fields: [renamed.fields[0]!, renamed.fields[1]!, { ...choice, options: [choice.options[1]!] }] }
  rerender(<Preview form={updated} />)
  await waitFor(() => expect((screen.getByLabelText('Turno') as HTMLSelectElement).value).toBe(''))
  expect((screen.getByLabelText('Nome completo *') as HTMLInputElement).value).toBe('Ana')
})

it('revalidates when a rule changes without losing the answer', async () => {
  let n = 0
  const form = exampleForm(() => `id-${++n}`)
  const field = form.fields[0]!
  if (field.type !== 'shortText') throw new Error()
  const { rerender } = render(<Preview form={form} />)
  fireEvent.change(screen.getByLabelText('Nome *'), { target: { value: 'Lu' } })
  rerender(<Preview form={{ ...form, fields: [{ ...field, minLength: 3 }, ...form.fields.slice(1)] }} />)
  await waitFor(() => expect(screen.getByText('Informe pelo menos 3 caracteres.')).toBeDefined())
  expect((screen.getByLabelText('Nome *') as HTMLInputElement).value).toBe('Lu')
})
