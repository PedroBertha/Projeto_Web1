import type { Request, RequestHandler } from 'express'
import { AppError } from '../errors/app-error.js'

export const unauthenticated = () =>
  new AppError(401, 'UNAUTHENTICATED', 'Entre na sua conta para continuar.')

// Bloqueia a rota para quem não tem sessão. Fica depois do validateRequest
// nas rotas, para que dados inválidos respondam 400 antes de olhar a sessão.
export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.session.userId) {
    next(unauthenticated())
    return
  }

  next()
}

// Id do usuário logado, para handlers que rodam depois do requireAuth.
export function currentUserId(req: Request): number {
  const userId = req.session.userId

  if (!userId) throw unauthenticated()

  return userId
}
