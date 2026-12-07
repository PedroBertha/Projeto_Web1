import type { RequestHandler } from 'express'
import multer from 'multer'
import { AppError } from '../errors/app-error.js'

// Recebe um único arquivo no campo "file" (multipart/form-data) e guarda em
// memória, em req.file. Acima do limite responde 413 FILE_TOO_LARGE.
// textFields: quantos campos de texto curtos (até 4 KB) podem vir junto, em
// req.body.
export function uploadSingleFile(
  maxBytes: number,
  textFields = 0,
): RequestHandler {
  const parse = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxBytes,
      files: 1,
      fields: textFields,
      fieldSize: 4 * 1024,
      parts: 1 + textFields,
    },
    // Nomes com acento chegam em UTF-8.
    defParamCharset: 'utf8',
  }).single('file')

  const megabytes = Math.round((maxBytes / 1024 / 1024) * 10) / 10

  return (req, res, next) => {
    parse(req, res, (error: unknown) => {
      if (!error) {
        if (!req.file) {
          next(
            new AppError(
              400,
              'FILE_REQUIRED',
              'Envie um arquivo no campo "file".',
            ),
          )
          return
        }

        next()
        return
      }

      if (error instanceof multer.MulterError) {
        next(
          error.code === 'LIMIT_FILE_SIZE'
            ? new AppError(
                413,
                'FILE_TOO_LARGE',
                `O arquivo passa do limite de ${String(megabytes).replace('.', ',')} MB.`,
              )
            : new AppError(
                400,
                'INVALID_UPLOAD',
                'Envie um único arquivo no campo "file".',
              ),
        )
        return
      }

      // Corpo multipart malformado (erro do busboy).
      next(
        new AppError(
          400,
          'INVALID_UPLOAD',
          'Envie um único arquivo no campo "file".',
        ),
      )
    })
  }
}
