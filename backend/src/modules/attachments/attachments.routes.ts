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
    validateRequest(listAttachmentsSchema),
    requireAuth,
    controller.list,
  )

  // O arquivo só é lido depois de validar a URL e a sessão.
  router.post(
    '/',
    validateRequest(uploadAttachmentSchema),
    requireAuth,
    // Até um campo de texto junto do arquivo: a descrição.
    uploadSingleFile(ATTACHMENT_MAX_BYTES, 1),
    controller.upload,
  )

  router.get(
    '/:attachmentId/download',
    validateRequest(downloadAttachmentSchema),
    requireAuth,
    controller.download,
  )

  router.patch(
    '/:attachmentId',
    validateRequest(updateAttachmentSchema),
    requireAuth,
    controller.update,
  )

  router.delete(
    '/:attachmentId',
    validateRequest(deleteAttachmentSchema),
    requireAuth,
    controller.remove,
  )

  return router
}
