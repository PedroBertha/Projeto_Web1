import { randomUUID } from 'node:crypto'
import { AppError } from '../../errors/app-error.js'
import {
  currentUserId,
  unauthenticated,
} from '../../middlewares/auth.middleware.js'
import type { ValidatedHandler } from '../../middlewares/validation.middleware.js'
import type { FileStorage } from '../../storage/file-storage.js'
import { detectImageType, sendStoredFile } from '../../storage/uploads.js'
import type { AuthService } from '../auth/auth.service.js'
import type {
  getAvatarSchema,
  removeMyAvatarSchema,
  uploadMyAvatarSchema,
} from './users.schemas.js'

// Foto enviada pelo usuário: o avatarUrl aponta para GET /api/users/avatars/:id
// e o arquivo fica no storage com a chave avatars/:id.
const AVATAR_PATH = '/api/users/avatars/'

export const avatarUrlFor = (fileId: string) => `${AVATAR_PATH}${fileId}`

const storageKeyFor = (fileId: string) => `avatars/${fileId}`

// Chave da foto guardada no storage, se o avatarUrl for de uma foto enviada
// (e não um endereço externo, como a foto do Google).
function storedAvatarKey(avatarUrl: string | null): string | null {
  if (!avatarUrl?.startsWith(AVATAR_PATH)) return null

  return storageKeyFor(avatarUrl.slice(AVATAR_PATH.length))
}

export function createAvatarController(
  service: AuthService,
  storage: FileStorage,
) {
  async function currentAvatarKey(userId: number) {
    const user = await service.getCurrentUser(userId)

    if (!user) throw unauthenticated()

    return storedAvatarKey(user.avatarUrl)
  }

  // Troca o avatarUrl e apaga a foto anterior, se ela era um arquivo enviado.
  async function replaceAvatar(userId: number, avatarUrl: string | null) {
    const previousKey = await currentAvatarKey(userId)
    const user = await service.updateProfile(userId, { avatarUrl })

    if (previousKey && previousKey !== storedAvatarKey(avatarUrl)) {
      await storage.remove(previousKey)
    }

    return user
  }

  const uploadMyAvatar: ValidatedHandler<typeof uploadMyAvatarSchema> = async (
    req,
    res,
  ) => {
    const userId = currentUserId(req)
    const file = req.file

    if (!file) {
      throw new AppError(
        400,
        'FILE_REQUIRED',
        'Envie um arquivo no campo "file".',
      )
    }

    const mimeType = detectImageType(file.buffer)

    if (!mimeType) {
      throw new AppError(
        400,
        'INVALID_IMAGE',
        'Envie uma imagem JPG, PNG, WebP ou GIF.',
      )
    }

    const fileId = randomUUID()
    const key = storageKeyFor(fileId)

    await storage.save(key, {
      data: file.buffer,
      mimeType,
      sizeBytes: file.size,
    })

    try {
      const user = await replaceAvatar(userId, avatarUrlFor(fileId))
      res.status(200).json({ user })
    } catch (error) {
      await storage.remove(key)
      throw error
    }
  }

  const removeMyAvatar: ValidatedHandler<typeof removeMyAvatarSchema> = async (
    req,
    res,
  ) => {
    const user = await replaceAvatar(currentUserId(req), null)
    res.status(200).json({ user })
  }

  // Pública: o id é aleatório e a foto aparece para os outros membros. Cada
  // envio gera um id novo, então o navegador pode guardar a imagem.
  const getAvatar: ValidatedHandler<typeof getAvatarSchema> = async (
    _req,
    res,
  ) => {
    const { fileId } = res.locals.validated.params
    const file = await storage.read(storageKeyFor(fileId))

    if (!file) {
      throw new AppError(404, 'AVATAR_NOT_FOUND', 'Foto não encontrada.')
    }

    sendStoredFile(res, file, {
      fileName: `foto-${fileId}`,
      cacheControl: 'public, max-age=31536000, immutable',
    })
  }

  return { uploadMyAvatar, removeMyAvatar, getAvatar, storedAvatarKey }
}
