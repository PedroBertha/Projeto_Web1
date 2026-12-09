import type { Request, RequestHandler } from 'express'
import { z } from 'zod'
import { AppError } from '../errors/app-error.js'
import { describeValidationErrors } from './validation-messages.js'

export type ValidatedLocals<Schema extends z.ZodType> = {
  validated: z.output<Schema>
}

export type ValidatedHandler<Schema extends z.ZodType> = RequestHandler<
  Request['params'],
  unknown,
  unknown,
  Request['query'],
  ValidatedLocals<Schema>
>

export const validateRequest = <Schema extends z.ZodType>(
  schema: Schema,
): ValidatedHandler<Schema> => {
  return (req, res, next) => {
    const input = { body: req.body, params: req.params, query: req.query }
    const result = schema.safeParse(input)

    if (!result.success) {
      // Diz qual campo falhou e por quê, sem repetir os valores recebidos
      // (podem incluir senhas).
      const { message, details } = describeValidationErrors(result.error, input)
      next(new AppError(400, 'VALIDATION_ERROR', message, details))
      return
    }

    res.locals.validated = result.data
    next()
  }
}
