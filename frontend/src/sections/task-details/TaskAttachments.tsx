import {
  ATTACHMENT_DESCRIPTION_MAX,
  ATTACHMENT_MAX_BYTES,
} from '../../api/attachments'
import { FileAttachments } from '../../components/file-attachments/FileAttachments'
import { ENDPOINTS_BACKEND } from '../../paths'
import { useTaskAttachments } from './useTaskAttachments'

interface TaskAttachmentsProps {
  projectId: string
  taskId: string
  myUserId: number
  // UPLOAD_ATTACHMENTS no projeto.
  canUpload: boolean
  // ADMIN edita e exclui qualquer anexo; os demais, só os que enviaram.
  isAdmin: boolean
}

export function TaskAttachments({
  projectId,
  taskId,
  myUserId,
  canUpload,
  isAdmin,
}: TaskAttachmentsProps) {
  const { attachments, loading, error, upload, updateDescription, remove } =
    useTaskAttachments(projectId, taskId)
  const uploaderOf = new Map(
    attachments.map((a) => [a.id, a.uploadedBy?.id ?? null]),
  )

  return (
    <FileAttachments
      items={attachments.map((attachment) => ({
        ...attachment,
        href: ENDPOINTS_BACKEND.attachments.download(
          projectId,
          taskId,
          attachment.id,
        ),
      }))}
      loading={loading}
      error={error}
      canUpload={canUpload}
      maxBytes={ATTACHMENT_MAX_BYTES}
      descriptionMax={ATTACHMENT_DESCRIPTION_MAX}
      onUpload={upload}
      onDescriptionChange={(item, description) =>
        updateDescription(item.id, description)
      }
      onRemove={(item) => remove(item.id)}
      canManage={(item) => isAdmin || uploaderOf.get(item.id) === myUserId}
      emptyText={
        canUpload
          ? 'Nenhum arquivo anexado ainda.'
          : 'Nenhum arquivo anexado. Você não tem permissão para enviar anexos.'
      }
    />
  )
}
