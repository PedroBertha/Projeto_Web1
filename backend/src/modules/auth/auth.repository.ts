import type { PrismaClient } from '../../generated/prisma/client.js'
import { Prisma } from '../../generated/prisma/client.js'

export interface AuthUser {
  id: number
  name: string
  username: string
  email: string
  // null em contas criadas pelo Google, que ainda não definiram senha.
  passwordHash: string | null
  googleId: string | null
  avatarUrl: string | null
  emailVerifiedAt: Date | null
  createdAt: Date
}

export interface NewUserData {
  name: string
  username: string
  email: string
  passwordHash: string
}

export interface NewGoogleUserData {
  name: string
  username: string
  email: string
  googleId: string
  avatarUrl: string | null
  emailVerifiedAt: Date
}

export interface NewTokenData {
  tokenHash: string
  expiresAt: Date
}

// E-mail ou username já usado por outra conta (violação de índice único).
export class DuplicateUserError extends Error {
  constructor() {
    super('E-mail ou nome de usuário já cadastrado.')
    this.name = 'DuplicateUserError'
  }
}

export interface AuthRepository {
  findUserById(id: number): Promise<AuthUser | null>
  findUserByEmail(email: string): Promise<AuthUser | null>
  findUserByUsername(username: string): Promise<AuthUser | null>
  findUserByGoogleId(googleId: string): Promise<AuthUser | null>
  // Conta sem senha, com o e-mail já confirmado pelo Google.
  createGoogleUser(user: NewGoogleUserData): Promise<AuthUser>
  // Vincula o Google a uma conta existente com o mesmo e-mail. Se a conta
  // ainda não estava confirmada, confirma o e-mail, apaga a senha e troca o
  // nome pelo do Google: eles podem ter sido definidos por outra pessoa que
  // cadastrou este e-mail antes.
  linkGoogleAccount(params: {
    userId: number
    googleId: string
    googleName: string
    now: Date
  }): Promise<AuthUser>
  // Cria a conta e o token de confirmação de e-mail na mesma transação.
  createUserWithVerificationToken(
    user: NewUserData,
    token: NewTokenData,
  ): Promise<AuthUser>
  // Invalida os tokens de confirmação ainda não usados e cria um novo.
  replaceVerificationToken(userId: number, token: NewTokenData): Promise<void>
  // Consome um token válido (não usado e não expirado) e marca o e-mail como
  // confirmado. Retorna null se o token não puder ser usado.
  consumeVerificationToken(
    tokenHash: string,
    now: Date,
  ): Promise<AuthUser | null>
  recordLogin(userId: number, at: Date): Promise<void>
  // Invalida os links de redefinição de senha ainda não usados e cria um novo.
  replacePasswordResetToken(userId: number, token: NewTokenData): Promise<void>
  // Consome um token de redefinição válido e grava a nova senha. Como o link
  // chegou pelo e-mail, também confirma o e-mail. Retorna null se o token não
  // puder ser usado.
  consumePasswordResetToken(
    tokenHash: string,
    passwordHash: string,
    now: Date,
  ): Promise<AuthUser | null>
  // Atualiza nome, username e foto. Lança DuplicateUserError se o username
  // já for de outra conta.
  updateProfile(userId: number, data: ProfileChanges): Promise<AuthUser>
  updatePassword(userId: number, passwordHash: string, at: Date): Promise<void>
}

export interface ProfileChanges {
  name?: string
  username?: string
  avatarUrl?: string | null
}

const userSelect = {
  id: true,
  name: true,
  username: true,
  email: true,
  passwordHash: true,
  googleId: true,
  avatarUrl: true,
  emailVerifiedAt: true,
  createdAt: true,
} as const

function toDuplicateError(error: unknown): unknown {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    return new DuplicateUserError()
  }

  return error
}

export function createPrismaAuthRepository(
  prisma: PrismaClient,
): AuthRepository {
  return {
    findUserById(id) {
      return prisma.user.findUnique({ where: { id }, select: userSelect })
    },

    findUserByEmail(email) {
      return prisma.user.findUnique({ where: { email }, select: userSelect })
    },

    findUserByUsername(username) {
      return prisma.user.findUnique({
        where: { username },
        select: userSelect,
      })
    },

    findUserByGoogleId(googleId) {
      return prisma.user.findUnique({
        where: { googleId },
        select: userSelect,
      })
    },

    async createGoogleUser(user) {
      try {
        return await prisma.user.create({ data: user, select: userSelect })
      } catch (error) {
        throw toDuplicateError(error)
      }
    },

    linkGoogleAccount({ userId, googleId, googleName, now }) {
      return prisma.$transaction(async (tx) => {
        const current = await tx.user.findUniqueOrThrow({
          where: { id: userId },
          select: { emailVerifiedAt: true },
        })

        if (current.emailVerifiedAt) {
          return tx.user.update({
            where: { id: userId },
            data: { googleId },
            select: userSelect,
          })
        }

        await tx.userToken.updateMany({
          where: { userId, type: 'EMAIL_VERIFICATION', usedAt: null },
          data: { usedAt: now },
        })

        return tx.user.update({
          where: { id: userId },
          data: {
            googleId,
            name: googleName,
            emailVerifiedAt: now,
            passwordHash: null,
          },
          select: userSelect,
        })
      })
    },

    async createUserWithVerificationToken(user, token) {
      try {
        return await prisma.user.create({
          data: {
            ...user,
            tokens: { create: { type: 'EMAIL_VERIFICATION', ...token } },
          },
          select: userSelect,
        })
      } catch (error) {
        throw toDuplicateError(error)
      }
    },

    async replaceVerificationToken(userId, token) {
      await prisma.$transaction([
        prisma.userToken.updateMany({
          where: { userId, type: 'EMAIL_VERIFICATION', usedAt: null },
          data: { usedAt: new Date() },
        }),
        prisma.userToken.create({
          data: { userId, type: 'EMAIL_VERIFICATION', ...token },
        }),
      ])
    },

    consumeVerificationToken(tokenHash, now) {
      return prisma.$transaction(async (tx) => {
        // O updateMany condicional evita que o mesmo token seja usado duas
        // vezes por requisições simultâneas.
        const { count } = await tx.userToken.updateMany({
          where: {
            tokenHash,
            type: 'EMAIL_VERIFICATION',
            usedAt: null,
            expiresAt: { gt: now },
          },
          data: { usedAt: now },
        })

        if (count !== 1) return null

        const token = await tx.userToken.findUniqueOrThrow({
          where: { tokenHash },
          select: { userId: true },
        })

        await tx.userToken.updateMany({
          where: {
            userId: token.userId,
            type: 'EMAIL_VERIFICATION',
            usedAt: null,
          },
          data: { usedAt: now },
        })

        const user = await tx.user.findUniqueOrThrow({
          where: { id: token.userId },
          select: userSelect,
        })

        if (user.emailVerifiedAt) return user

        return tx.user.update({
          where: { id: token.userId },
          data: { emailVerifiedAt: now },
          select: userSelect,
        })
      })
    },

    async recordLogin(userId, at) {
      await prisma.user.update({
        where: { id: userId },
        data: { lastLoginAt: at },
      })
    },

    async replacePasswordResetToken(userId, token) {
      await prisma.$transaction([
        prisma.userToken.updateMany({
          where: { userId, type: 'PASSWORD_RESET', usedAt: null },
          data: { usedAt: new Date() },
        }),
        prisma.userToken.create({
          data: { userId, type: 'PASSWORD_RESET', ...token },
        }),
      ])
    },

    consumePasswordResetToken(tokenHash, passwordHash, now) {
      return prisma.$transaction(async (tx) => {
        // Condicional, como na confirmação: o mesmo link não vale duas vezes.
        const { count } = await tx.userToken.updateMany({
          where: {
            tokenHash,
            type: 'PASSWORD_RESET',
            usedAt: null,
            expiresAt: { gt: now },
          },
          data: { usedAt: now },
        })

        if (count !== 1) return null

        const token = await tx.userToken.findUniqueOrThrow({
          where: { tokenHash },
          select: { userId: true },
        })

        await tx.userToken.updateMany({
          where: { userId: token.userId, type: 'PASSWORD_RESET', usedAt: null },
          data: { usedAt: now },
        })

        const current = await tx.user.findUniqueOrThrow({
          where: { id: token.userId },
          select: { emailVerifiedAt: true },
        })

        return tx.user.update({
          where: { id: token.userId },
          data: {
            passwordHash,
            passwordChangedAt: now,
            emailVerifiedAt: current.emailVerifiedAt ?? now,
          },
          select: userSelect,
        })
      })
    },

    async updateProfile(userId, data) {
      try {
        return await prisma.user.update({
          where: { id: userId },
          data,
          select: userSelect,
        })
      } catch (error) {
        throw toDuplicateError(error)
      }
    },

    async updatePassword(userId, passwordHash, at) {
      await prisma.user.update({
        where: { id: userId },
        data: { passwordHash, passwordChangedAt: at },
      })
    },
  }
}
