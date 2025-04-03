import { expect, it } from 'vitest'
import { createForm } from '../model/form'
import { insertFromDrag } from './drag'

it('inserts at valid positions and ignores canceled or invalid drops', () => {
  let n = 0
  const id = () => `id-${++n}`
  const empty = createForm(id)
  expect(insertFromDrag(empty, 'palette:email', null, id)).toBe(empty)
  expect(insertFromDrag(empty, 'palette:email', 'insert:1', id)).toBe(empty)
  const first = insertFromDrag(empty, 'palette:email', 'insert:0', id)
  const end = insertFromDrag(first, 'palette:number', 'insert:1', id)
  const middle = insertFromDrag(end, 'palette:date', 'insert:1', id)
  const start = insertFromDrag(middle, 'palette:url', 'insert:0', id)
  expect(start.fields.map(field => field.type)).toEqual(['url', 'email', 'date', 'number'])
  expect(insertFromDrag(start, 'other', 'insert:0', id)).toBe(start)
})
