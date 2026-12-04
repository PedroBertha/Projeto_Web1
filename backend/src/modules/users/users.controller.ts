import { AppError } from '../../errors/app-error.js'
import { currentUserId } from '../../middlewares/auth.middleware.js'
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

export const getMyProfile: ValidatedHandler<typeof getMyProfileSchema> = () => {
  throw new AppError(
    501,
    'GET_MY_PROFILE_NOT_IMPLEMENTED',
    'A consulta do próprio perfil ainda não foi implementada.',
  )
}

export const updateMyProfile: ValidatedHandler<
  typeof updateMyProfileSchema
> = () => {
  throw new AppError(
    501,
    'UPDATE_MY_PROFILE_NOT_IMPLEMENTED',
    'A atualização do próprio perfil ainda não foi implementada.',
  )
}

export const changeMyPassword: ValidatedHandler<
  typeof changeMyPasswordSchema
> = () => {
  throw new AppError(
    501,
    'CHANGE_PASSWORD_NOT_IMPLEMENTED',
    'A troca de senha ainda não foi implementada.',
  )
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
