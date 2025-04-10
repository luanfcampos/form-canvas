export const maxFields = 100
export const maxOptions = 50
export const maxLabelLength = 500
export const maxDescriptionLength = 2000
export const maxDocumentBytes = 1024 * 1024
export const normalizeOptionLabel = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
