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

it('validates locally, shows a summary and clears answers without changing the form', async () => {
  let n = 0
  const form = exampleForm(() => `id-${++n}`)
  render(<Preview form={form} />)
  fireEvent.click(screen.getByRole('button', { name: 'Testar envio' }))
  await waitFor(() => expect(screen.getByText('Revise os campos abaixo.')).toBeDefined())
  expect(screen.getByRole('link', { name: 'Nome' })).toBeDefined()
  fireEvent.change(screen.getByLabelText('Nome *'), { target: { value: 'Ana' } })
  fireEvent.change(screen.getByLabelText('E-mail *'), { target: { value: 'ana@example.com' } })
  fireEvent.click(screen.getByRole('button', { name: 'Testar envio' }))
  await waitFor(() => expect(screen.getByText('Teste concluído. Nenhuma resposta foi enviada.')).toBeDefined())
  fireEvent.click(screen.getByRole('button', { name: 'Limpar respostas' }))
  expect((screen.getByLabelText('Nome *') as HTMLInputElement).value).toBe('')
  expect(form.fields).toHaveLength(3)
})

it('clears answers when the document identity changes despite reused field IDs', () => {
  const form = exampleForm()
  const { rerender } = render(<Preview form={form} />)
  fireEvent.change(screen.getByLabelText('Nome *'), { target: { value: 'Ana' } })
  rerender(<Preview form={{ ...form, id: 'another-document' }} />)
  expect((screen.getByLabelText('Nome *') as HTMLInputElement).value).toBe('')
})
it('invalidates a successful submission when rules change', async () => {
  const original = exampleForm()
  const field = original.fields[0]!
  if (field.type !== 'shortText') throw new Error()
  const form = { ...original, fields: [field] }
  const { rerender } = render(<Preview form={form} />)
  fireEvent.change(screen.getByLabelText('Nome *'), { target: { value: 'Lu' } })
  fireEvent.click(screen.getByText('Testar envio'))
  await screen.findByText(/Teste concluído/)
  rerender(<Preview form={{ ...form, fields: [{ ...field, minLength: 3 }] }} />)
  await screen.findByText(/Informe pelo menos/)
  expect(screen.queryByText(/Teste concluído/)).toBeNull()
})
it('keeps DOM identifiers unique for imported IDs and focuses the matching error', async () => {
  const form = exampleForm()
  const field = form.fields[0]!
  render(<Preview form={{ ...form, fields: [{ ...field, id: 'a', description: 'Ajuda' }, { ...field, id: 'a-description', label: 'Segundo' }] }} />)
  const ids = Array.from(document.querySelectorAll('[id]'), element => element.id)
  expect(new Set(ids).size).toBe(ids.length)
  fireEvent.click(screen.getByText('Testar envio'))
  const link = await screen.findByRole('link', { name: 'Segundo' })
  fireEvent.click(link)
  expect(document.activeElement).toBe(screen.getByLabelText('Segundo *'))
})
