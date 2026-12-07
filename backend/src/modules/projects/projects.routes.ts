import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { validateRequest } from '../../middlewares/validation.middleware.js'
import * as controller from './projects.controller.js'
import {
  createProjectSchema,
  projectIdSchema,
  updateProjectSchema,
} from './projects.schemas.js'

export const projectsRouter = Router()

projectsRouter.get('/', requireAuth, controller.list)

projectsRouter.post(
  '/',
  validateRequest(createProjectSchema),
  requireAuth,
  controller.create,
)

projectsRouter.get(
  '/:projectId',
  validateRequest(projectIdSchema),
  requireAuth,
  controller.getById,
)

projectsRouter.patch(
  '/:projectId',
  validateRequest(updateProjectSchema),
  requireAuth,
  controller.update,
)

projectsRouter.delete(
  '/:projectId',
  validateRequest(projectIdSchema),
  requireAuth,
  controller.remove,
)
