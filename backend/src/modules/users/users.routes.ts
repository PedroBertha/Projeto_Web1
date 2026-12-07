import { Router } from 'express'
import { requireAuth } from '../../middlewares/auth.middleware.js'
import { uploadSingleFile } from '../../middlewares/upload.middleware.js'
import { validateRequest } from '../../middlewares/validation.middleware.js'
import type { FileStorage } from '../../storage/file-storage.js'
import { AVATAR_MAX_BYTES } from '../../storage/uploads.js'
import type { AuthService } from '../auth/auth.service.js'
import { createAvatarController } from './users.avatar.js'
import * as controller from './users.controller.js'
import {
  changeMyPasswordSchema,
  deleteMyAccountSchema,
  getAvatarSchema,
  getMyProfileSchema,
  getUserByIdSchema,
  getUserByUsernameSchema,
  listMyInvitationsSchema,
  removeMyAvatarSchema,
  respondMyInvitationSchema,
  updateMyProfileSchema,
  uploadMyAvatarSchema,
} from './users.schemas.js'

// Montado em /api/users. Cadastro, login e logout ficam no módulo auth, e a
// lista dos meus projetos é GET /api/projects.
export function createUsersRouter(
  service: AuthService,
  storage: FileStorage,
): Router {
  const usersRouter = Router()
  const avatar = createAvatarController(service, storage)
  const profile = controller.createProfileController(
    service,
    storage,
    avatar.storedAvatarKey,
  )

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

  usersRouter.post(
    '/me/avatar',
    validateRequest(uploadMyAvatarSchema),
    requireAuth,
    uploadSingleFile(AVATAR_MAX_BYTES),
    avatar.uploadMyAvatar,
  )

  usersRouter.delete(
    '/me/avatar',
    validateRequest(removeMyAvatarSchema),
    requireAuth,
    avatar.removeMyAvatar,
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

  // Fotos enviadas pelos usuários. Registrada antes de /:userId.
  usersRouter.get(
    '/avatars/:fileId',
    validateRequest(getAvatarSchema),
    avatar.getAvatar,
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
