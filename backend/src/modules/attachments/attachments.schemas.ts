import { z } from 'zod'

// Anexos de uma tarefa: o projeto e a tarefa vêm sempre da URL.
const taskParams = z.strictObject({
  projectId: z.uuid(),
  taskId: z.uuid(),
})

const attachmentParams = taskParams.extend({ attachmentId: z.uuid() })

const emptyQuery = z.strictObject({})

export const listAttachmentsSchema = z.object({
  params: taskParams,
  query: emptyQuery,
})

// Descrição opcional do anexo: texto vazio vira null.
export const attachmentDescriptionSchema = z
  .string()
  .trim()
  .max(500)
  .transform((value) => value || null)

// O arquivo chega em multipart/form-data (campo "file", e "description"
// opcional), lido pelo uploadSingleFile depois desta validação. A descrição
// é validada no controller, depois que o multipart é lido.
export const uploadAttachmentSchema = z.object({
  params: taskParams,
  query: emptyQuery,
})

export const uploadAttachmentFieldsSchema = z.strictObject({
  description: attachmentDescriptionSchema.optional(),
})

export const updateAttachmentSchema = z.object({
  params: attachmentParams,
  query: emptyQuery,
  body: z.strictObject({
    description: attachmentDescriptionSchema.nullable(),
  }),
})

export const downloadAttachmentSchema = z.object({
  params: attachmentParams,
  query: emptyQuery,
})

export const deleteAttachmentSchema = z.object({
  params: attachmentParams,
  query: emptyQuery,
})

export type AttachmentParams = z.output<
  typeof downloadAttachmentSchema
>['params']
