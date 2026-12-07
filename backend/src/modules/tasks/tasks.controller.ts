import { currentUserId } from '../../middlewares/auth.middleware.js'
import type { ValidatedHandler } from '../../middlewares/validation.middleware.js'
import type {
  createTaskSchema,
  deleteTaskSchema,
  getTaskSchema,
  listTasksSchema,
  moveTaskSchema,
  updateTaskSchema,
} from './tasks.schemas.js'
import * as service from './tasks.service.js'

export const list: ValidatedHandler<typeof listTasksSchema> = async (
  req,
  res,
) => {
  const { params, query } = res.locals.validated
  const tasks = await service.listTasks(
    params.projectId,
    currentUserId(req),
    query,
  )
  res.status(200).json({ tasks })
}

export const create: ValidatedHandler<typeof createTaskSchema> = async (
  req,
  res,
) => {
  const { params, body } = res.locals.validated
  const task = await service.createTask(
    params.projectId,
    currentUserId(req),
    body,
  )
  res.status(201).json({ task })
}

export const get: ValidatedHandler<typeof getTaskSchema> = async (req, res) => {
  const { params } = res.locals.validated
  const task = await service.getTask(
    params.projectId,
    params.taskId,
    currentUserId(req),
  )
  res.status(200).json({ task })
}

export const update: ValidatedHandler<typeof updateTaskSchema> = async (
  req,
  res,
) => {
  const { params, body } = res.locals.validated
  const task = await service.updateTask(
    params.projectId,
    params.taskId,
    currentUserId(req),
    body,
  )
  res.status(200).json({ task })
}

export const move: ValidatedHandler<typeof moveTaskSchema> = async (
  req,
  res,
) => {
  const { params, body } = res.locals.validated
  const task = await service.moveTask(
    params.projectId,
    params.taskId,
    currentUserId(req),
    body,
  )
  res.status(200).json({ task })
}

export const remove: ValidatedHandler<typeof deleteTaskSchema> = async (
  req,
  res,
) => {
  const { params } = res.locals.validated
  await service.deleteTask(params.projectId, params.taskId, currentUserId(req))
  res.status(204).end()
}
