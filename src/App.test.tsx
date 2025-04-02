import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { App } from './App'

it('renders the branded editor with an empty form and both panels', () => {
  render(<App />)

  expect(screen.getByText('FormCanvas')).toBeDefined()
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Formulário sem título')
  expect(screen.getByRole('main').textContent).toContain('Formulário vazio')
  expect(screen.getByRole('complementary', { name: 'Campos' })).toBeDefined()
  expect(screen.getByRole('complementary', { name: 'Propriedades' })).toBeDefined()
})
