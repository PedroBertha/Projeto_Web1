import { currentUserId } from '../../middlewares/auth.middleware.js'
import type { ValidatedHandler } from '../../middlewares/validation.middleware.js'
import type {
  acceptInvitationSchema,
  createInvitationSchema,
  declineInvitationSchema,
  getInvitationByTokenSchema,
  listProjectInvitationsSchema,
  revokeInvitationSchema,
} from './invitations.schemas.js'
import type { InvitationsService } from './invitations.service.js'

export function createInvitationsController(service: InvitationsService) {
  const listByProject: ValidatedHandler<
    typeof listProjectInvitationsSchema
  > = async (req, res) => {
    const { params, query } = res.locals.validated
    const invitations = await service.listByProject(
      params.projectId,
      currentUserId(req),
      query,
    )
    res.status(200).json({ invitations })
  }

  const create: ValidatedHandler<typeof createInvitationSchema> = async (
    req,
    res,
  ) => {
    const { params, body } = res.locals.validated
    const invitation = await service.create(
      params.projectId,
      currentUserId(req),
      body,
    )
    res.status(201).json({ invitation })
  }

  const revoke: ValidatedHandler<typeof revokeInvitationSchema> = async (
    req,
    res,
  ) => {
    const { params } = res.locals.validated
    await service.revoke(
      params.projectId,
      params.invitationId,
      currentUserId(req),
    )
    res.status(204).end()
  }

  const getByToken: ValidatedHandler<
    typeof getInvitationByTokenSchema
  > = async (_req, res) => {
    const invitation = await service.getByToken(
      res.locals.validated.params.token,
    )
    res.status(200).json({ invitation })
  }

  const accept: ValidatedHandler<typeof acceptInvitationSchema> = async (
    req,
    res,
  ) => {
    const result = await service.accept(
      res.locals.validated.params.token,
      currentUserId(req),
    )
    res.status(200).json(result)
  }

  const decline: ValidatedHandler<typeof declineInvitationSchema> = async (
    _req,
    res,
  ) => {
    await service.decline(res.locals.validated.params.token)
    res.status(204).end()
  }

  return { listByProject, create, revoke, getByToken, accept, decline }
}
