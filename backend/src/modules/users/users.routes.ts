import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { validateRequest } from '../../middlewares/validation.middleware.js'
import type { AuthService } from '../auth/auth.service.js'
import * as controller from './users.controller.js'
import {
  changeMyPasswordSchema,
  deleteMyAccountSchema,
  getMyProfileSchema,
  getUserByIdSchema,
  getUserByUsernameSchema,
  listMyInvitationsSchema,
  respondMyInvitationSchema,
  updateMyProfileSchema,
} from './users.schemas.js'

// Montado em /api/users. Cadastro, login e logout ficam no módulo auth, e a
// lista dos meus projetos é GET /api/projects.
export function createUsersRouter(service: AuthService): Router {
  const usersRouter = Router()
  const profile = controller.createProfileController(service)

  // Conta do próprio usuário. Registradas antes de /:userId.
  usersRouter.get(
    '/me',
    validateRequest(getMyProfileSchema),
    requireAuth,
    profile.getMyProfile,
  )

  usersRouter.patch(
    '/me',
    validateRequest(updateMyProfileSchema),
    requireAuth,
    profile.updateMyProfile,
  )

  usersRouter.patch(
    '/me/password',
    validateRequest(changeMyPasswordSchema),
    requireAuth,
    profile.changeMyPassword,
  )

  usersRouter.delete(
    '/me',
    validateRequest(deleteMyAccountSchema),
    controller.deleteMyAccount,
  )

  usersRouter.get(
    '/me/invitations',
    validateRequest(listMyInvitationsSchema),
    requireAuth,
    controller.listMyInvitations,
  )

  usersRouter.post(
    '/me/invitations/:invitationId/accept',
    validateRequest(respondMyInvitationSchema),
    requireAuth,
    controller.acceptMyInvitation,
  )

  usersRouter.post(
    '/me/invitations/:invitationId/decline',
    validateRequest(respondMyInvitationSchema),
    requireAuth,
    controller.declineMyInvitation,
  )

  // Perfil público de outros usuários.
  usersRouter.get(
    '/username/:username',
    validateRequest(getUserByUsernameSchema),
    controller.getByUsername,
  )

  usersRouter.get(
    '/:userId',
    validateRequest(getUserByIdSchema),
    controller.getById,
  )

  return usersRouter
}
