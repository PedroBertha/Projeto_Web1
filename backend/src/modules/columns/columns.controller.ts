import { currentUserId } from '../../middlewares/auth.middleware.js'
import type { ValidatedHandler } from '../../middlewares/validation.middleware.js'
import type {
  createColumnSchema,
  deleteColumnSchema,
  listColumnsSchema,
  moveColumnSchema,
  updateColumnSchema,
} from './columns.schemas.js'
import * as service from './columns.service.js'

export const list: ValidatedHandler<typeof listColumnsSchema> = async (
  req,
  res,
) => {
  const { projectId } = res.locals.validated.params
  const columns = await service.listColumns(projectId, currentUserId(req))
  res.status(200).json({ columns })
}

export const create: ValidatedHandler<typeof createColumnSchema> = async (
  req,
  res,
) => {
  const { params, body } = res.locals.validated
  const column = await service.createColumn(
    params.projectId,
    currentUserId(req),
    body,
  )
  res.status(201).json({ column })
}

export const update: ValidatedHandler<typeof updateColumnSchema> = async (
  req,
  res,
) => {
  const { params, body } = res.locals.validated
  const column = await service.updateColumn(
    params.projectId,
    params.columnId,
    currentUserId(req),
    body,
  )
  res.status(200).json({ column })
}

export const move: ValidatedHandler<typeof moveColumnSchema> = async (
  req,
  res,
) => {
  const { params, body } = res.locals.validated
  const column = await service.moveColumn(
    params.projectId,
    params.columnId,
    currentUserId(req),
    body,
  )
  res.status(200).json({ column })
}

export const remove: ValidatedHandler<typeof deleteColumnSchema> = async (
  req,
  res,
) => {
  const { params, query } = res.locals.validated
  await service.deleteColumn(
    params.projectId,
    params.columnId,
    currentUserId(req),
    query,
  )
  res.status(204).end()
}
