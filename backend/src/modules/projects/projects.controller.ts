import type { RequestHandler } from 'express'
import { currentUserId } from '../../middlewares/auth.middleware.js'
import type { ValidatedHandler } from '../../middlewares/validation.middleware.js'
import type {
  createProjectSchema,
  projectIdSchema,
  updateProjectSchema,
} from './projects.schemas.js'
import * as service from './projects.service.js'

export const list: RequestHandler = async (req, res) => {
  const projects = await service.listProjects(currentUserId(req))
  res.status(200).json({ projects })
}

export const create: ValidatedHandler<typeof createProjectSchema> = async (
  req,
  res,
) => {
  const project = await service.createProject(
    currentUserId(req),
    res.locals.validated.body,
  )
  res.status(201).json({ project })
}

export const getById: ValidatedHandler<typeof projectIdSchema> = async (
  req,
  res,
) => {
  const { projectId } = res.locals.validated.params
  const project = await service.getProject(projectId, currentUserId(req))
  res.status(200).json({ project })
}

export const update: ValidatedHandler<typeof updateProjectSchema> = async (
  req,
  res,
) => {
  const { params, body } = res.locals.validated
  const project = await service.updateProject(
    params.projectId,
    currentUserId(req),
    body,
  )
  res.status(200).json({ project })
}

export const remove: ValidatedHandler<typeof projectIdSchema> = async (
  req,
  res,
) => {
  const { projectId } = res.locals.validated.params
  await service.deleteProject(projectId, currentUserId(req))
  res.status(204).end()
}
