import { AppError } from '../../errors/app-error.js'
import {
  currentUserId,
  unauthenticated,
} from '../../middlewares/auth.middleware.js'
import type { FileStorage } from '../../storage/file-storage.js'
import type { AuthService } from '../auth/auth.service.js'
import {
  listMyInvitations as listMyInvitationsFor,
  respondToMyInvitation,
} from '../invitations/my-invitations.js'
import type { ValidatedHandler } from '../../middlewares/validation.middleware.js'
import type {
  changeMyPasswordSchema,
  deleteMyAccountSchema,
  getMyProfileSchema,
  getUserByIdSchema,
  getUserByUsernameSchema,
  listMyInvitationsSchema,
  respondMyInvitationSchema,
  updateMyProfileSchema,
} from './users.schemas.js'

// Perfil e senha do próprio usuário. Usam o serviço de autenticação, que já
// cuida das contas, das senhas e do formato devolvido ao frontend.
export function createProfileController(
  service: AuthService,
  storage: FileStorage,
  storedAvatarKey: (avatarUrl: string | null) => string | null,
) {
  const getMyProfile: ValidatedHandler<typeof getMyProfileSchema> = async (
    req,
    res,
  ) => {
    const user = await service.getCurrentUser(currentUserId(req))

    if (!user) throw unauthenticated()

    res.status(200).json({ user })
  }

  const updateMyProfile: ValidatedHandler<
    typeof updateMyProfileSchema
  > = async (req, res) => {
    const userId = currentUserId(req)
    const { body } = res.locals.validated
    // Trocar a foto por um endereço (ou remover) apaga a foto enviada antes.
    const previous =
      body.avatarUrl === undefined
        ? null
        : storedAvatarKey(
            (await service.getCurrentUser(userId))?.avatarUrl ?? null,
          )
    const user = await service.updateProfile(userId, body)

    if (previous) await storage.remove(previous)

    res.status(200).json({ user })
  }

  const changeMyPassword: ValidatedHandler<
    typeof changeMyPasswordSchema
  > = async (req, res) => {
    await service.changePassword(currentUserId(req), res.locals.validated.body)
    res.status(204).end()
  }

  return { getMyProfile, updateMyProfile, changeMyPassword }
}

export const deleteMyAccount: ValidatedHandler<
  typeof deleteMyAccountSchema
> = () => {
  throw new AppError(
    501,
    'DELETE_ACCOUNT_NOT_IMPLEMENTED',
    'A exclusão da conta ainda não foi implementada.',
  )
}

export const listMyInvitations: ValidatedHandler<
  typeof listMyInvitationsSchema
> = async (req, res) => {
  const invitations = await listMyInvitationsFor(currentUserId(req))
  res.status(200).json({ invitations })
}

const respond =
  (accept: boolean): ValidatedHandler<typeof respondMyInvitationSchema> =>
  async (req, res) => {
    const result = await respondToMyInvitation(
      currentUserId(req),
      res.locals.validated.params.invitationId,
      accept,
    )
    res.status(200).json(result)
  }

export const acceptMyInvitation = respond(true)
export const declineMyInvitation = respond(false)

export const getById: ValidatedHandler<typeof getUserByIdSchema> = () => {
  throw new AppError(
    501,
    'GET_USER_NOT_IMPLEMENTED',
    'A consulta de perfil de usuário ainda não foi implementada.',
  )
}

export const getByUsername: ValidatedHandler<
  typeof getUserByUsernameSchema
> = () => {
  throw new AppError(
    501,
    'GET_USER_NOT_IMPLEMENTED',
    'A consulta de perfil de usuário ainda não foi implementada.',
  )
}
