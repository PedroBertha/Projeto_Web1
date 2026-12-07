import AttachFileRounded from '@mui/icons-material/AttachFileRounded'
import CloseRounded from '@mui/icons-material/CloseRounded'
import CloudUploadOutlined from '@mui/icons-material/CloudUploadOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'
import { type DragEvent, useRef, useState } from 'react'
import { formatBytes, isPreviewableImage } from '../../lib/files'
import { AttachmentViewer } from './AttachmentViewer'
import { FileThumb } from './FileThumb'
import type { AttachmentItem } from './types'
import { type ChosenFile, type FileToSend, UploadDialog } from './UploadDialog'

export type { AttachmentItem } from './types'

export interface FileAttachmentsProps {
  items: AttachmentItem[]
  // Envia um arquivo com a descrição; se rejeitar, a mensagem aparece.
  onUpload: (file: File, description: string) => Promise<void>
  onDescriptionChange?: (
    item: AttachmentItem,
    description: string,
  ) => Promise<void>
  onRemove?: (item: AttachmentItem) => Promise<void>
  // Quem pode editar a descrição e excluir cada anexo.
  canManage?: (item: AttachmentItem) => boolean
  canUpload?: boolean
  // Limite por arquivo, conferido antes de enviar.
  maxBytes?: number
  descriptionMax?: number
  loading?: boolean
  error?: string | null
  title?: string
  emptyText?: string
}

interface Pending {
  key: string
  name: string
}

interface Failure {
  key: string
  name: string
  message: string
}

const errorText = (caught: unknown) =>
  caught instanceof Error && caught.message
    ? caught.message
    : 'Não foi possível enviar o arquivo.'

// Cartão do anexo: só a imagem do arquivo e a descrição. Clicar abre o
// arquivo com a descrição.
function AttachmentTile({
  item,
  onOpen,
}: {
  item: AttachmentItem
  onOpen: () => void
}) {
  const label = item.description || item.fileName

  return (
    <Box component="li" sx={{ minWidth: 0 }}>
      <ButtonBase
        onClick={onOpen}
        aria-label={`Abrir ${item.fileName}`}
        title={item.fileName}
        sx={{
          width: '100%',
          display: 'block',
          textAlign: 'left',
          borderRadius: 2,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          transition: 'border-color 120ms, box-shadow 120ms',
          '&:hover, &.Mui-focusVisible': {
            borderColor: 'primary.main',
            boxShadow: '0 2px 10px rgba(15, 27, 61, 0.08)',
          },
        }}
      >
        <FileThumb
          fileName={item.fileName}
          mimeType={item.mimeType}
          src={item.href}
          height={104}
        />
        <Typography
          sx={{
            px: 1.25,
            py: 1,
            fontSize: 13,
            lineHeight: 1.4,
            color: item.description ? 'text.primary' : 'text.secondary',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            wordBreak: 'break-word',
            minHeight: 'calc(13px * 1.4 + 16px)',
          }}
        >
          {label}
        </Typography>
      </ButtonBase>
    </Box>
  )
}

// Anexos em cartões (imagem + descrição), com área para soltar arquivos e
// visualizador. Aceita qualquer tipo de arquivo; quem usa decide onde
// guardar (onUpload) e quem pode editar ou excluir (canManage).
export function FileAttachments({
  items,
  onUpload,
  onDescriptionChange,
  onRemove,
  canManage,
  canUpload = true,
  maxBytes,
  descriptionMax = 500,
  loading = false,
  error = null,
  title = 'Anexos',
  emptyText = 'Nenhum arquivo anexado.',
}: FileAttachmentsProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [chosen, setChosen] = useState<ChosenFile[] | null>(null)
  const [pending, setPending] = useState<Pending[]>([])
  const [failures, setFailures] = useState<Failure[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const openItem = items.find((item) => item.id === openId) ?? null

  // As prévias são criadas aqui, no clique, e liberadas quando a janela
  // fecha. Criar e liberar num efeito quebra no StrictMode: a URL é liberada
  // e a imagem some (no Safari, "WebKitBlobResource erro 1").
  function choose(files: File[]) {
    if (!files.length) return

    setChosen(
      files.map((file) => ({
        file,
        preview: isPreviewableImage(file.type)
          ? URL.createObjectURL(file)
          : null,
      })),
    )
  }

  function closeDialog() {
    chosen?.forEach(({ preview }) => {
      if (preview) URL.revokeObjectURL(preview)
    })
    setChosen(null)
  }

  async function send(entries: FileToSend[]) {
    closeDialog()
    setFailures([])
    const batch = entries.map((entry) => ({
      ...entry,
      key: `${entry.file.name}-${entry.file.size}-${Math.random()}`,
    }))
    setPending(batch.map(({ file, key }) => ({ key, name: file.name })))

    // Um de cada vez, na ordem escolhida.
    for (const { file, description, key } of batch) {
      try {
        await onUpload(file, description)
      } catch (caught) {
        setFailures((prev) => [
          ...prev,
          { key, name: file.name, message: errorText(caught) },
        ])
      } finally {
        setPending((prev) => prev.filter((entry) => entry.key !== key))
      }
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)

    if (canUpload) choose(Array.from(event.dataTransfer.files))
  }

  const uploading = pending.length > 0

  return (
    <Box component="section" aria-label={title}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <AttachFileRounded sx={{ fontSize: 18, color: 'text.secondary' }} />
        <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{title}</Typography>
        {items.length > 0 && (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {items.length}
          </Typography>
        )}
      </Box>

      {canUpload && (
        <Box
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          sx={{
            border: '1.5px dashed',
            borderColor: dragging ? 'primary.main' : 'divider',
            bgcolor: dragging ? 'nexo.primarySoft' : 'transparent',
            borderRadius: 2,
            px: 2,
            py: 1.75,
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            transition: 'background-color 120ms, border-color 120ms',
          }}
        >
          <CloudUploadOutlined sx={{ color: 'primary.main' }} />
          <Typography sx={{ fontSize: 13.5, color: 'text.secondary', flex: 1 }}>
            Arraste arquivos para cá
            {maxBytes ? ` (até ${formatBytes(maxBytes)} cada)` : ''}
          </Typography>
          <Button
            size="small"
            variant="outlined"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            Escolher arquivos
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            hidden
            data-testid="attachments-input"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              // Permite escolher o mesmo arquivo de novo depois.
              event.target.value = ''
              choose(files)
            }}
          />
        </Box>
      )}

      {pending.map((entry) => (
        <Box key={entry.key} sx={{ mt: 1.25 }} role="status">
          <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
            Enviando {entry.name}…
          </Typography>
          <LinearProgress sx={{ mt: 0.5, borderRadius: 1 }} />
        </Box>
      ))}

      {failures.map((failure) => (
        <Alert
          key={failure.key}
          severity="error"
          sx={{ mt: 1.25 }}
          action={
            <IconButton
              size="small"
              aria-label="Fechar aviso"
              onClick={() =>
                setFailures((prev) => prev.filter((f) => f.key !== failure.key))
              }
            >
              <CloseRounded fontSize="small" />
            </IconButton>
          }
        >
          <strong>{failure.name}</strong>: {failure.message}
        </Alert>
      ))}

      {error && (
        <Alert severity="error" sx={{ mt: 1.25 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box
          sx={{
            mt: 1.5,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 1.5,
          }}
        >
          <Skeleton variant="rounded" height={150} />
          <Skeleton variant="rounded" height={150} />
        </Box>
      ) : items.length > 0 ? (
        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            mt: 1.5,
            p: 0,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
            gap: 1.5,
          }}
        >
          {items.map((item) => (
            <AttachmentTile
              key={item.id}
              item={item}
              onOpen={() => setOpenId(item.id)}
            />
          ))}
        </Box>
      ) : (
        !uploading && (
          <Typography
            sx={{ mt: 1.25, fontSize: 13.5, color: 'text.secondary' }}
          >
            {emptyText}
          </Typography>
        )
      )}

      <UploadDialog
        files={chosen}
        maxBytes={maxBytes}
        descriptionMax={descriptionMax}
        onCancel={closeDialog}
        onConfirm={(entries) => void send(entries)}
      />

      <AttachmentViewer
        item={openItem}
        canManage={openItem ? Boolean(canManage?.(openItem)) : false}
        descriptionMax={descriptionMax}
        onClose={() => setOpenId(null)}
        onDescriptionChange={onDescriptionChange}
        onRemove={onRemove}
      />
    </Box>
  )
}
