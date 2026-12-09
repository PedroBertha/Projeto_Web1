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
  requireAuth,
  validateRequest(createProjectSchema),
  controller.create,
)

projectsRouter.get(
  '/:projectId',
  requireAuth,
  validateRequest(projectIdSchema),
  controller.getById,
)

projectsRouter.patch(
  '/:projectId',
  requireAuth,
  validateRequest(updateProjectSchema),
  controller.update,
)

projectsRouter.delete(
  '/:projectId',
  requireAuth,
  validateRequest(projectIdSchema),
  controller.remove,
)
