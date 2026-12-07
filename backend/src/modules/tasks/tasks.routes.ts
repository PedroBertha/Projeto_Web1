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
  validateRequest(listTasksSchema),
  requireAuth,
  controller.list,
)

tasksRouter.post(
  '/',
  validateRequest(createTaskSchema),
  requireAuth,
  controller.create,
)

tasksRouter.get(
  '/:taskId',
  validateRequest(getTaskSchema),
  requireAuth,
  controller.get,
)

tasksRouter.patch(
  '/:taskId',
  validateRequest(updateTaskSchema),
  requireAuth,
  controller.update,
)

tasksRouter.patch(
  '/:taskId/position',
  validateRequest(moveTaskSchema),
  requireAuth,
  controller.move,
)

tasksRouter.delete(
  '/:taskId',
  validateRequest(deleteTaskSchema),
  requireAuth,
  controller.remove,
)
