import { ENDPOINTS_BACKEND } from '../paths'
import { apiRequest } from './client'
import type { PersonSummary } from './projects'

export interface Attachment {
  id: string
  taskId: string
  fileName: string
  // Explica para os colaboradores o papel do arquivo na tarefa.
  description: string | null
  mimeType: string
  sizeBytes: number
  createdAt: string
  uploadedBy: PersonSummary | null
}

// Limite do backend (a hospedagem na Vercel aceita até 4,5 MB por envio).
export const ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024

export const listAttachments = (projectId: string, taskId: string) =>
  apiRequest<{ attachments: Attachment[] }>(
    ENDPOINTS_BACKEND.attachments.list(projectId, taskId),
  )

export const ATTACHMENT_DESCRIPTION_MAX = 500

// Arquivo e descrição vão juntos no mesmo envio (multipart).
export function uploadAttachment(
  projectId: string,
  taskId: string,
  file: File,
  description: string,
) {
  const body = new FormData()
  body.append('description', description)
  body.append('file', file)

  return apiRequest<{ attachment: Attachment }>(
    ENDPOINTS_BACKEND.attachments.upload(projectId, taskId),
    { method: 'POST', body },
  )
}

export const deleteAttachment = (
  projectId: string,
  taskId: string,
  attachmentId: string,
) =>
  apiRequest<void>(
    ENDPOINTS_BACKEND.attachments.remove(projectId, taskId, attachmentId),
    { method: 'DELETE' },
  )

export const updateAttachment = (
  projectId: string,
  taskId: string,
  attachmentId: string,
  description: string | null,
) =>
  apiRequest<{ attachment: Attachment }>(
    ENDPOINTS_BACKEND.attachments.update(projectId, taskId, attachmentId),
    { method: 'PATCH', body: { description } },
  )
