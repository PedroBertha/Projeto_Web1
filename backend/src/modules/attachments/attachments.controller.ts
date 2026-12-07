import { AppError } from '../../errors/app-error.js'
import { currentUserId } from '../../middlewares/auth.middleware.js'
import type { ValidatedHandler } from '../../middlewares/validation.middleware.js'
import { sendStoredFile } from '../../storage/uploads.js'
import {
  type deleteAttachmentSchema,
  type downloadAttachmentSchema,
  type listAttachmentsSchema,
  type updateAttachmentSchema,
  type uploadAttachmentSchema,
  uploadAttachmentFieldsSchema,
} from './attachments.schemas.js'
import type { AttachmentsService, UploadedFile } from './attachments.service.js'

export function createAttachmentsController(service: AttachmentsService) {
  const list: ValidatedHandler<typeof listAttachmentsSchema> = async (
    req,
    res,
  ) => {
    const { params } = res.locals.validated
    const attachments = await service.list(
      params.projectId,
      params.taskId,
      currentUserId(req),
    )
    res.status(200).json({ attachments })
  }

  const upload: ValidatedHandler<typeof uploadAttachmentSchema> = async (
    req,
    res,
  ) => {
    const { params } = res.locals.validated
    const fields = uploadAttachmentFieldsSchema.safeParse(req.body ?? {})

    if (!fields.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Dados da requisição inválidos.',
      )
    }

    const attachment = await service.upload(
      params.projectId,
      params.taskId,
      currentUserId(req),
      req.file as UploadedFile,
      fields.data.description ?? null,
    )
    res.status(201).json({ attachment })
  }

  const update: ValidatedHandler<typeof updateAttachmentSchema> = async (
    req,
    res,
  ) => {
    const { params, body } = res.locals.validated
    const attachment = await service.updateDescription(
      params.projectId,
      params.taskId,
      params.attachmentId,
      currentUserId(req),
      body.description,
    )
    res.status(200).json({ attachment })
  }

  const download: ValidatedHandler<typeof downloadAttachmentSchema> = async (
    req,
    res,
  ) => {
    const { params } = res.locals.validated
    const { fileName, file } = await service.download(
      params.projectId,
      params.taskId,
      params.attachmentId,
      currentUserId(req),
    )
    sendStoredFile(res, file, { fileName, cacheControl: 'private, no-cache' })
  }

  const remove: ValidatedHandler<typeof deleteAttachmentSchema> = async (
    req,
    res,
  ) => {
    const { params } = res.locals.validated
    await service.remove(
      params.projectId,
      params.taskId,
      params.attachmentId,
      currentUserId(req),
    )
    res.status(204).end()
  }

  return { list, upload, update, download, remove }
}
