import type { KeyboardCoordinateGetter } from '@dnd-kit/core'

export const editorKeyboardCoordinates: KeyboardCoordinateGetter = (event, { active, currentCoordinates, context }) => {
  if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(event.code)) return
  const prefix = String(active).startsWith('palette:') ? 'insert:' : 'field:'
  const targets = context.droppableContainers.getEnabled().filter(item => String(item.id).startsWith(prefix))
    .map(item => ({ item, rect: context.droppableRects.get(item.id) }))
    .filter(target => target.rect)
    .sort((a, b) => a.rect!.top - b.rect!.top)
  const activeIndex = targets.findIndex(target => String(target.item.id) === String(active))
  const direction = event.code === 'ArrowDown' ? 1 : event.code === 'ArrowUp' ? -1 : 0
  const target = targets[Math.max(0, Math.min(targets.length - 1, (activeIndex < 0 ? 0 : activeIndex) + direction))]
  const rect = context.collisionRect
  if (!target?.rect || !rect) return
  event.preventDefault()
  return { x: currentCoordinates.x + target.rect.left + target.rect.width / 2 - rect.left - rect.width / 2, y: currentCoordinates.y + target.rect.top + target.rect.height / 2 - rect.top - rect.height / 2 }
}
