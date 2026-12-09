import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { validateRequest } from '../../middlewares/validation.middleware.js'
import * as controller from './tasks.controller.js'
import {
  createTaskSchema,
  deleteTaskSchema,
  getTaskSchema,
  listTasksSchema,
  moveTaskSchema,
  updateTaskSchema,
} from './tasks.schemas.js'

// Montado em /api/projects/:projectId/tasks. mergeParams expõe o projectId.
export const tasksRouter = Router({ mergeParams: true })

tasksRouter.get(
  '/',
  requireAuth,
  validateRequest(listTasksSchema),
  controller.list,
)

tasksRouter.post(
  '/',
  requireAuth,
  validateRequest(createTaskSchema),
  controller.create,
)

tasksRouter.get(
  '/:taskId',
  requireAuth,
  validateRequest(getTaskSchema),
  controller.get,
)

tasksRouter.patch(
  '/:taskId',
  requireAuth,
  validateRequest(updateTaskSchema),
  controller.update,
)

tasksRouter.patch(
  '/:taskId/position',
  requireAuth,
  validateRequest(moveTaskSchema),
  controller.move,
)

tasksRouter.delete(
  '/:taskId',
  requireAuth,
  validateRequest(deleteTaskSchema),
  controller.remove,
)
