import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { uploadSingleFile } from '../../middlewares/upload.middleware.js'
import { validateRequest } from '../../middlewares/validation.middleware.js'
import type { FileStorage } from '../../storage/file-storage.js'
import { ATTACHMENT_MAX_BYTES } from '../../storage/uploads.js'
import { createAttachmentsController } from './attachments.controller.js'
import {
  deleteAttachmentSchema,
  downloadAttachmentSchema,
  listAttachmentsSchema,
  updateAttachmentSchema,
  uploadAttachmentSchema,
} from './attachments.schemas.js'
import { createAttachmentsService } from './attachments.service.js'

// Montado em /api/projects/:projectId/tasks/:taskId/attachments.
export function createAttachmentsRouter(storage: FileStorage): Router {
  const router = Router({ mergeParams: true })
  const controller = createAttachmentsController(
    createAttachmentsService(storage),
  )

  router.get(
    '/',
    requireAuth,
    validateRequest(listAttachmentsSchema),
    controller.list,
  )

  // O arquivo só é lido depois de validar a URL e a sessão.
  router.post(
    '/',
    requireAuth,
    validateRequest(uploadAttachmentSchema),
    // Até um campo de texto junto do arquivo: a descrição.
    uploadSingleFile(ATTACHMENT_MAX_BYTES, 1),
    controller.upload,
  )

  router.get(
    '/:attachmentId/download',
    requireAuth,
    validateRequest(downloadAttachmentSchema),
    controller.download,
  )

  router.patch(
    '/:attachmentId',
    requireAuth,
    validateRequest(updateAttachmentSchema),
    controller.update,
  )

  router.delete(
    '/:attachmentId',
    requireAuth,
    validateRequest(deleteAttachmentSchema),
    controller.remove,
  )

  return router
}
