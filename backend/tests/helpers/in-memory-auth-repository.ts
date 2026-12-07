import {
  type AuthRepository,
  type AuthUser,
  DuplicateUserError,
  type NewGoogleUserData,
  type NewTokenData,
  type ProfileChanges,
} from '../../src/modules/auth/auth.repository.js'

interface StoredToken extends NewTokenData {
  type?: 'PASSWORD_RESET'
  userId: number
  usedAt: Date | null
}

// Substitui o Prisma nos testes, com as mesmas regras de unicidade.
export class InMemoryAuthRepository implements AuthRepository {
  readonly users: AuthUser[] = []
  readonly tokens: StoredToken[] = []
  readonly logins: { userId: number; at: Date }[] = []
  private nextId = 1

  async findUserByEmail(email: string) {
    return this.users.find((user) => user.email === email) ?? null
  }

  async findUserById(id: number) {
    return this.users.find((user) => user.id === id) ?? null
  }

  async findUserByUsername(username: string) {
    return this.users.find((user) => user.username === username) ?? null
  }

  async findUserByGoogleId(googleId: string) {
    return this.users.find((user) => user.googleId === googleId) ?? null
  }

  async createGoogleUser(data: NewGoogleUserData) {
    const duplicate = this.users.some(
      (user) =>
        user.email === data.email ||
        user.username === data.username ||
        user.googleId === data.googleId,
    )

    if (duplicate) throw new DuplicateUserError()

    const user: AuthUser = {
      id: this.nextId++,
      ...data,
      passwordHash: null,
      createdAt: new Date(),
    }
    this.users.push(user)

    return user
  }

  async linkGoogleAccount({
    userId,
    googleId,
    googleName,
    now,
  }: Parameters<AuthRepository['linkGoogleAccount']>[0]) {
    const user = this.users.find((candidate) => candidate.id === userId)

    if (!user) throw new Error('Usuário inexistente.')

    user.googleId = googleId

    if (!user.emailVerifiedAt) {
      user.emailVerifiedAt = now
      user.passwordHash = null
      user.name = googleName

      for (const stored of this.tokens) {
        if (stored.userId === userId && !stored.usedAt) stored.usedAt = now
      }
    }

    return user
  }

  async createUserWithVerificationToken(
    data: Parameters<AuthRepository['createUserWithVerificationToken']>[0],
    token: NewTokenData,
  ) {
    const duplicate = this.users.some(
      (user) => user.email === data.email || user.username === data.username,
    )

    if (duplicate) throw new DuplicateUserError()

    const user: AuthUser = {
      id: this.nextId++,
      ...data,
      googleId: null,
      avatarUrl: null,
      emailVerifiedAt: null,
      createdAt: new Date(),
    }
    this.users.push(user)
    this.tokens.push({ ...token, userId: user.id, usedAt: null })

    return user
  }

  async replaceVerificationToken(userId: number, token: NewTokenData) {
    for (const stored of this.tokens) {
      if (stored.userId === userId && !stored.usedAt && !stored.type)
        stored.usedAt = new Date()
    }

    this.tokens.push({ ...token, userId, usedAt: null })
  }

  async consumeVerificationToken(tokenHash: string, now: Date) {
    const token = this.tokens.find(
      (stored) =>
        stored.tokenHash === tokenHash &&
        !stored.type &&
        !stored.usedAt &&
        stored.expiresAt > now,
    )

    if (!token) return null

    for (const stored of this.tokens) {
      if (stored.userId === token.userId && !stored.usedAt && !stored.type)
        stored.usedAt = now
    }

    const user = this.users.find((candidate) => candidate.id === token.userId)

    if (!user) return null

    user.emailVerifiedAt ??= now

    return user
  }

  async recordLogin(userId: number, at: Date) {
    this.logins.push({ userId, at })
  }

  async replacePasswordResetToken(userId: number, token: NewTokenData) {
    for (const stored of this.tokens) {
      if (
        stored.userId === userId &&
        !stored.usedAt &&
        stored.type === 'PASSWORD_RESET'
      )
        stored.usedAt = new Date()
    }

    this.tokens.push({
      ...token,
      type: 'PASSWORD_RESET',
      userId,
      usedAt: null,
    })
  }

  async consumePasswordResetToken(
    tokenHash: string,
    passwordHash: string,
    now: Date,
  ) {
    const token = this.tokens.find(
      (stored) =>
        stored.tokenHash === tokenHash &&
        stored.type === 'PASSWORD_RESET' &&
        !stored.usedAt &&
        stored.expiresAt > now,
    )

    if (!token) return null

    for (const stored of this.tokens) {
      if (
        stored.userId === token.userId &&
        !stored.usedAt &&
        stored.type === 'PASSWORD_RESET'
      )
        stored.usedAt = now
    }

    const user = this.users.find((candidate) => candidate.id === token.userId)

    if (!user) return null

    user.passwordHash = passwordHash
    user.emailVerifiedAt ??= now

    return user
  }

  async updateProfile(userId: number, data: ProfileChanges) {
    const user = this.users.find((candidate) => candidate.id === userId)

    if (!user) throw new Error('Usuário inexistente.')

    if (
      data.username !== undefined &&
      this.users.some(
        (other) => other.id !== userId && other.username === data.username,
      )
    )
      throw new DuplicateUserError()

    Object.assign(user, data)

    return user
  }

  async updatePassword(userId: number, passwordHash: string) {
    const user = this.users.find((candidate) => candidate.id === userId)

    if (user) user.passwordHash = passwordHash
  }
}
