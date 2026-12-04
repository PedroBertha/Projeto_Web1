import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { validateRequest } from '../../middlewares/validation.middleware.js'
import * as controller from './columns.controller.js'
import {
  createColumnSchema,
  deleteColumnSchema,
  listColumnsSchema,
  moveColumnSchema,
  updateColumnSchema,
} from './columns.schemas.js'

// Montado em /api/projects/:projectId/columns. mergeParams expõe o projectId.
export const columnsRouter = Router({ mergeParams: true })

columnsRouter.get(
  '/',
  validateRequest(listColumnsSchema),
  requireAuth,
  controller.list,
)

columnsRouter.post(
  '/',
  validateRequest(createColumnSchema),
  requireAuth,
  controller.create,
)

columnsRouter.patch(
  '/:columnId',
  validateRequest(updateColumnSchema),
  requireAuth,
  controller.update,
)

columnsRouter.patch(
  '/:columnId/position',
  validateRequest(moveColumnSchema),
  requireAuth,
  controller.move,
)

columnsRouter.delete(
  '/:columnId',
  validateRequest(deleteColumnSchema),
  requireAuth,
  controller.remove,
)
