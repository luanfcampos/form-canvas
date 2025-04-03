import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { App } from './App'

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
