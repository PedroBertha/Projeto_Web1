import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { validateRequest } from '../../middlewares/validation.middleware.js'
import { createInvitationsController } from './invitations.controller.js'
import {
  acceptInvitationSchema,
  createInvitationSchema,
  declineInvitationSchema,
  getInvitationByTokenSchema,
  listProjectInvitationsSchema,
  revokeInvitationSchema,
} from './invitations.schemas.js'
import {
  createInvitationsService,
  type InvitationsDependencies,
} from './invitations.service.js'

// Montado em /api/projects/:projectId/invitations. mergeParams expõe o
// projectId. Só quem pode convidar (ADMIN) usa estas rotas.
export function createInvitationRouters(deps: InvitationsDependencies) {
  const controller = createInvitationsController(createInvitationsService(deps))
  const projectInvitationsRouter = Router({ mergeParams: true })

  projectInvitationsRouter.get(
    '/',
    requireAuth,
    validateRequest(listProjectInvitationsSchema),
    controller.listByProject,
  )

  projectInvitationsRouter.post(
    '/',
    requireAuth,
    validateRequest(createInvitationSchema),
    controller.create,
  )

  projectInvitationsRouter.delete(
    '/:invitationId',
    requireAuth,
    validateRequest(revokeInvitationSchema),
    controller.revoke,
  )

  // Montado em /api/invitations. Rotas dos links Aceitar e Recusar do e-mail,
  // identificadas pelo token. Os convites recebidos pelo usuário logado são
  // listados em GET /api/users/me/invitations.
  const invitationsRouter = Router()

  invitationsRouter.get(
    '/:token',
    validateRequest(getInvitationByTokenSchema),
    controller.getByToken,
  )

  invitationsRouter.post(
    '/:token/accept',
    requireAuth,
    validateRequest(acceptInvitationSchema),
    controller.accept,
  )

  invitationsRouter.post(
    '/:token/decline',
    validateRequest(declineInvitationSchema),
    controller.decline,
  )

  return { projectInvitationsRouter, invitationsRouter }
}
