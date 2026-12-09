import { Router } from 'express'
import {
  currentUserId,
  requireAuth,
} from '../../middlewares/auth.middleware.js'
import {
  type ValidatedHandler,
  validateRequest,
} from '../../middlewares/validation.middleware.js'
import { removeMemberSchema, updateMemberSchema } from './members.schemas.js'
import { removeMember, updateMember } from './members.service.js'

const update: ValidatedHandler<typeof updateMemberSchema> = async (
  req,
  res,
) => {
  const { params, body } = res.locals.validated
  await updateMember(params.projectId, params.userId, currentUserId(req), body)
  res.status(204).end()
}

const remove: ValidatedHandler<typeof removeMemberSchema> = async (
  req,
  res,
) => {
  const { params } = res.locals.validated
  await removeMember(params.projectId, params.userId, currentUserId(req))
  res.status(204).end()
}

// Montado em /api/projects/:projectId/members.
export const membersRouter = Router({ mergeParams: true })

membersRouter.patch(
  '/:userId',
  requireAuth,
  validateRequest(updateMemberSchema),
  update,
)

membersRouter.delete(
  '/:userId',
  requireAuth,
  validateRequest(removeMemberSchema),
  remove,
)
