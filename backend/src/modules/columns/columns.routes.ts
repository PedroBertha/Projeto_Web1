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
  requireAuth,
  validateRequest(listColumnsSchema),
  controller.list,
)

columnsRouter.post(
  '/',
  requireAuth,
  validateRequest(createColumnSchema),
  controller.create,
)

columnsRouter.patch(
  '/:columnId',
  requireAuth,
  validateRequest(updateColumnSchema),
  controller.update,
)

columnsRouter.patch(
  '/:columnId/position',
  requireAuth,
  validateRequest(moveColumnSchema),
  controller.move,
)

columnsRouter.delete(
  '/:columnId',
  requireAuth,
  validateRequest(deleteColumnSchema),
  controller.remove,
)
