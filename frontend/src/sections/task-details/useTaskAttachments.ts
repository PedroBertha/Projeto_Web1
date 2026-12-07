import { useCallback, useEffect, useState } from 'react'
import {
  type Attachment,
  deleteAttachment,
  listAttachments,
  updateAttachment,
  uploadAttachment,
} from '../../api/attachments'
import { ApiError } from '../../api/client'

const message = (caught: unknown) =>
  caught instanceof ApiError ? caught.message : 'Ocorreu um erro inesperado.'

// Anexos da tarefa aberta: carrega ao abrir, envia e exclui. O painel monta
// um formulário novo para cada tarefa, então projectId e taskId não mudam.
export function useTaskAttachments(projectId: string, taskId: string) {
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    listAttachments(projectId, taskId)
      .then(({ attachments: list }) => {
        if (active) setAttachments(list)
      })
      .catch((caught: unknown) => {
        if (active) setError(message(caught))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [projectId, taskId])

  // Rejeita com a mensagem da API: o componente mostra ao lado do arquivo.
  const upload = useCallback(
    async (file: File, description: string) => {
      try {
        const { attachment } = await uploadAttachment(
          projectId,
          taskId,
          file,
          description,
        )
        setAttachments((prev) => [...prev, attachment])
      } catch (caught) {
        throw new Error(message(caught))
      }
    },
    [projectId, taskId],
  )

  // As duas rejeitam em caso de erro (o visualizador continua aberto) e
  // mostram a mensagem embaixo dos anexos.
  const updateDescription = useCallback(
    async (attachmentId: string, description: string) => {
      setError(null)

      try {
        const { attachment } = await updateAttachment(
          projectId,
          taskId,
          attachmentId,
          description || null,
        )
        setAttachments((prev) =>
          prev.map((a) => (a.id === attachmentId ? attachment : a)),
        )
      } catch (caught) {
        setError(message(caught))
        throw caught
      }
    },
    [projectId, taskId],
  )

  const remove = useCallback(
    async (attachmentId: string) => {
      setError(null)

      try {
        await deleteAttachment(projectId, taskId, attachmentId)
        setAttachments((prev) => prev.filter((a) => a.id !== attachmentId))
      } catch (caught) {
        setError(message(caught))
        throw caught
      }
    },
    [projectId, taskId],
  )

  return { attachments, loading, error, upload, updateDescription, remove }
}
