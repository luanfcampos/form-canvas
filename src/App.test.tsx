import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { App } from './App'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

it('adds, moves, duplicates and removes fields and confirms replacement', () => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Novo em branco' }))
  fireEvent.click(screen.getByRole('button', { name: 'Substituir' }))
  expect(screen.getByText(/Formulário vazio/)).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar E-mail' }))
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar Número' }))
  fireEvent.click(screen.getByRole('button', { name: 'Mover Número para cima' }))
  const list = screen.getByRole('list')
  expect(within(list).getAllByRole('listitem')[0]?.textContent).toContain('Número')
  fireEvent.click(screen.getByRole('button', { name: 'Duplicar Número' }))
  expect(within(list).getAllByRole('listitem')).toHaveLength(3)
  fireEvent.click(screen.getAllByRole('button', { name: 'Excluir Número' })[0]!)
  expect(within(list).getAllByRole('listitem')).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'Carregar exemplo' }))
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(within(list).getAllByRole('listitem')).toHaveLength(2)
})

it('edits a selected field and preserves its last valid label', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Nome' }))
  const label = screen.getByLabelText('Rótulo')
  fireEvent.change(label, { target: { value: '' } })
  expect(screen.getByRole('alert').textContent).toContain('Informe um rótulo')
  expect(screen.getByRole('button', { name: 'Nome' })).toBeDefined()
  fireEvent.change(label, { target: { value: 'Nome completo' } })
  expect(screen.getByRole('button', { name: 'Nome completo' })).toBeDefined()
})

it('rejects duplicate choices while retaining the valid definition', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Turno' }))
  const second = screen.getByLabelText('Opção 2')
  fireEvent.change(second, { target: { value: ' MANHÃ ' } })
  expect(screen.getByRole('alert').textContent).toContain('distintas')
  fireEvent.change(second, { target: { value: 'Noite' } })
  expect(screen.queryByRole('alert')).toBeNull()
  expect((screen.getByLabelText('Opção 2') as HTMLInputElement).value).toBe('Noite')
})

it('undoes and redoes a field move without changing text input shortcuts', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Mover Turno para cima' }))
  expect(screen.getAllByRole('listitem')[1]?.textContent).toContain('Turno')
  fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
  expect(screen.getAllByRole('listitem')[2]?.textContent).toContain('Turno')
  fireEvent.click(screen.getByRole('button', { name: 'Refazer' }))
  expect(screen.getAllByRole('listitem')[1]?.textContent).toContain('Turno')
  const title = screen.getByLabelText('Título do formulário')
  fireEvent.keyDown(title, { key: 'z', ctrlKey: true })
  expect(screen.getAllByRole('listitem')[1]?.textContent).toContain('Turno')
})

it('switches the compact editor panels', () => {
  render(<App />)
  const fields = screen.getByRole('button', { name: 'Campos' })
  const properties = screen.getByRole('button', { name: 'Propriedades' })
  fireEvent.click(fields)
  expect(fields.getAttribute('aria-expanded')).toBe('true')
  fireEvent.click(properties)
  expect(fields.getAttribute('aria-expanded')).toBe('false')
  expect(properties.getAttribute('aria-expanded')).toBe('true')
})

it('keeps preview answers when switching back and forth', async () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Prévia' }))
  const preview = await screen.findByRole('region', { name: 'Prévia do formulário' })
  const name = within(preview).getByLabelText('Nome *') as HTMLInputElement
  fireEvent.change(name, { target: { value: 'Ana' } })
  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao editor' }))
  fireEvent.click(screen.getByRole('button', { name: 'Prévia' }))
  expect((within(preview).getByLabelText('Nome *') as HTMLInputElement).value).toBe('Ana')
})

it('blocks export and test submission while field configuration is invalid', async () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Nome' }))
  fireEvent.change(screen.getByLabelText('Rótulo'), { target: { value: '' } })
  expect((screen.getByRole('button', { name: 'Exportar JSON' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Prévia' }))
  expect((await screen.findByRole('button', { name: 'Testar envio' }) as HTMLButtonElement).disabled).toBe(true)
})

it('keeps the last valid title and label while oversized edits are corrected', () => {
  render(<App />)
  const title = screen.getByLabelText('Título do formulário')
  fireEvent.change(title, { target: { value: '' } })
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Inscrição na oficina de fotografia')
  expect((screen.getByRole('button', { name: 'Exportar JSON' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.change(title, { target: { value: 'Inscrição' } })
  fireEvent.click(screen.getByRole('button', { name: 'Nome' }))
  fireEvent.change(screen.getByLabelText('Rótulo'), { target: { value: 'x'.repeat(501) } })
  expect(screen.getByRole('button', { name: 'Nome' })).toBeDefined()
  expect(screen.getByRole('alert').textContent).toContain('500')
  fireEvent.change(screen.getByLabelText('Rótulo'), { target: { value: 'Nome completo' } })
  expect(screen.queryByRole('alert')).toBeNull()
})
