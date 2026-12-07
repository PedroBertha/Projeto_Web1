import { randomUUID } from 'node:crypto'
import { prisma } from '../../database/prisma.js'
import { AppError } from '../../errors/app-error.js'
import type { FileStorage } from '../../storage/file-storage.js'
import { cleanFileName, cleanMimeType } from '../../storage/uploads.js'
import {
  assertCan,
  forbidden,
  getMembership,
  touchProject,
} from '../projects/project-access.js'

export interface UploadedFile {
  originalname: string
  mimetype: string
  size: number
  buffer: Uint8Array
}

const attachmentSelect = {
  id: true,
  taskId: true,
  url: true,
  storageKey: true,
  fileName: true,
  description: true,
  mimeType: true,
  sizeBytes: true,
  createdAt: true,
  uploadedBy: {
    select: { id: true, name: true, username: true, avatarUrl: true },
  },
} as const

type AttachmentRow = Awaited<
  ReturnType<
    typeof prisma.attachment.findFirstOrThrow<{
      select: typeof attachmentSelect
    }>
  >
>

// O storageKey é interno: o frontend baixa pelo url.
function toAttachment(row: AttachmentRow) {
  const attachment: Partial<AttachmentRow> = { ...row }
  delete attachment.storageKey

  return attachment as Omit<AttachmentRow, 'storageKey'>
}

const taskNotFound = () =>
  new AppError(404, 'TASK_NOT_FOUND', 'Tarefa não encontrada.')

const attachmentNotFound = () =>
  new AppError(404, 'ATTACHMENT_NOT_FOUND', 'Anexo não encontrado.')

// Endereço de download do anexo (mesmo formato de ENDPOINTS_BACKEND no
// frontend).
export const attachmentDownloadUrl = (
  projectId: string,
  taskId: string,
  attachmentId: string,
) =>
  `/api/projects/${projectId}/tasks/${taskId}/attachments/${attachmentId}/download`

async function assertTaskExists(projectId: string, taskId: string) {
  const task = await prisma.task.findUnique({
    where: { projectId_id: { projectId, id: taskId } },
    select: { id: true },
  })

  if (!task) throw taskNotFound()
}

async function findAttachment(
  projectId: string,
  taskId: string,
  attachmentId: string,
) {
  const attachment = await prisma.attachment.findFirst({
    where: { id: attachmentId, projectId, taskId },
    select: attachmentSelect,
  })

  if (!attachment) throw attachmentNotFound()

  return attachment
}

function assertOwnerOrAdmin(role: string, isOwner: boolean, message: string) {
  if (role !== 'ADMIN' && !isOwner) throw forbidden(message)
}

export function createAttachmentsService(storage: FileStorage) {
  return {
    // Qualquer membro do projeto vê os anexos das tarefas.
    async list(projectId: string, taskId: string, userId: number) {
      await getMembership(projectId, userId)
      await assertTaskExists(projectId, taskId)

      const attachments = await prisma.attachment.findMany({
        where: { projectId, taskId },
        select: attachmentSelect,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      })

      return attachments.map(toAttachment)
    },

    // Aceita qualquer tipo de arquivo; exige UPLOAD_ATTACHMENTS.
    async upload(
      projectId: string,
      taskId: string,
      userId: number,
      file: UploadedFile,
      description: string | null,
    ) {
      const me = await getMembership(projectId, userId)
      assertCan(
        me,
        'UPLOAD_ATTACHMENTS',
        'Você não tem permissão para enviar anexos.',
      )
      await assertTaskExists(projectId, taskId)

      if (file.size === 0) {
        throw new AppError(400, 'EMPTY_FILE', 'O arquivo está vazio.')
      }

      const id = randomUUID()
      const storageKey = `attachments/${projectId}/${id}`
      const mimeType = cleanMimeType(file.mimetype)

      await storage.save(storageKey, {
        data: file.buffer,
        mimeType,
        sizeBytes: file.size,
      })

      try {
        const attachment = await prisma.attachment.create({
          data: {
            id,
            projectId,
            taskId,
            url: attachmentDownloadUrl(projectId, taskId, id),
            storageKey,
            fileName: cleanFileName(file.originalname),
            description,
            mimeType,
            sizeBytes: file.size,
            uploadedById: userId,
          },
          select: attachmentSelect,
        })
        await touchProject(projectId)

        return toAttachment(attachment)
      } catch (error) {
        await storage.remove(storageKey)
        throw error
      }
    },

    async download(
      projectId: string,
      taskId: string,
      attachmentId: string,
      userId: number,
    ) {
      await getMembership(projectId, userId)
      const attachment = await findAttachment(projectId, taskId, attachmentId)
      const file = await storage.read(attachment.storageKey)

      if (!file) throw attachmentNotFound()

      return { fileName: attachment.fileName, file }
    },

    // Quem enviou o anexo ou um ADMIN do projeto pode mudar a descrição.
    async updateDescription(
      projectId: string,
      taskId: string,
      attachmentId: string,
      userId: number,
      description: string | null,
    ) {
      const me = await getMembership(projectId, userId)
      const attachment = await findAttachment(projectId, taskId, attachmentId)
      assertOwnerOrAdmin(
        me.role,
        attachment.uploadedBy?.id === userId,
        'Só quem enviou o anexo ou um administrador pode editá-lo.',
      )

      const updated = await prisma.attachment.update({
        where: { id: attachmentId },
        data: { description },
        select: attachmentSelect,
      })
      await touchProject(projectId)

      return toAttachment(updated)
    },

    // Quem enviou o anexo ou um ADMIN do projeto pode excluí-lo.
    async remove(
      projectId: string,
      taskId: string,
      attachmentId: string,
      userId: number,
    ) {
      const me = await getMembership(projectId, userId)
      const attachment = await findAttachment(projectId, taskId, attachmentId)

      if (me.role !== 'ADMIN' && attachment.uploadedBy?.id !== userId) {
        throw forbidden(
          'Só quem enviou o anexo ou um administrador pode excluí-lo.',
        )
      }

      // O gatilho do banco também apaga o arquivo; remover aqui cobre outros
      // storages.
      await prisma.attachment.delete({ where: { id: attachmentId } })
      await storage.remove(attachment.storageKey)
      await touchProject(projectId)
    },
  }
}

export type AttachmentsService = ReturnType<typeof createAttachmentsService>
