import CloseRounded from '@mui/icons-material/CloseRounded'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import DownloadRounded from '@mui/icons-material/DownloadRounded'
import EditOutlined from '@mui/icons-material/EditOutlined'
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { formatBytes, previewKind } from '../../lib/files'
import { timeAgo } from '../../lib/format'
import { FileIcon } from './FileIcon'
import type { AttachmentItem } from './types'

interface AttachmentViewerProps {
  item: AttachmentItem | null
  canManage: boolean
  descriptionMax: number
  onClose: () => void
  // Sem a função, a descrição não pode ser editada.
  onDescriptionChange?: (
    item: AttachmentItem,
    description: string,
  ) => Promise<void>
  onRemove?: (item: AttachmentItem) => Promise<void>
}

function Preview({ item }: { item: AttachmentItem }) {
  const kind = previewKind(item.mimeType)
  const frame = {
    width: '100%',
    border: 0,
    display: 'block',
    bgcolor: 'background.default',
  }

  switch (kind) {
    case 'image':
      return (
        <Box
          component="img"
          src={item.href}
          alt={item.description || item.fileName}
          sx={{
            display: 'block',
            maxWidth: '100%',
            maxHeight: '62vh',
            mx: 'auto',
            objectFit: 'contain',
          }}
        />
      )
    case 'pdf':
    case 'text':
      return (
        <Box
          component="iframe"
          src={item.href}
          title={item.fileName}
          sx={{ ...frame, height: '62vh' }}
        />
      )
    case 'video':
      return (
        <Box
          component="video"
          src={item.href}
          controls
          sx={{ ...frame, maxHeight: '62vh' }}
        />
      )
    case 'audio':
      return (
        <Box sx={{ p: 4, display: 'grid', placeItems: 'center', gap: 2 }}>
          <FileIcon
            mimeType={item.mimeType}
            fileName={item.fileName}
            sx={{ fontSize: 64, color: 'primary.main' }}
          />
          <Box
            component="audio"
            src={item.href}
            controls
            sx={{ width: '100%' }}
          />
        </Box>
      )
    default:
      return (
        <Box
          sx={{
            py: 6,
            px: 3,
            display: 'grid',
            placeItems: 'center',
            gap: 1.5,
            textAlign: 'center',
          }}
        >
          <FileIcon
            mimeType={item.mimeType}
            fileName={item.fileName}
            sx={{ fontSize: 72, color: 'primary.main' }}
          />
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
            Este tipo de arquivo não abre aqui. Baixe para ver o conteúdo.
          </Typography>
        </Box>
      )
  }
}

function ViewerBody(props: AttachmentViewerProps & { item: AttachmentItem }) {
  const { item } = props
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(item.description ?? '')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const details = [
    formatBytes(item.sizeBytes),
    item.uploadedBy?.name ? `enviado por ${item.uploadedBy.name}` : null,
    item.createdAt ? timeAgo(item.createdAt) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  async function save() {
    if (!props.onDescriptionChange) return

    setSaving(true)

    try {
      await props.onDescriptionChange(item, draft.trim())
      setEditing(false)
    } catch {
      // Quem usa o componente mostra o erro.
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!props.onRemove) return

    setSaving(true)

    try {
      await props.onRemove(item)
      props.onClose()
    } catch {
      setSaving(false)
    }
  }

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          pl: 3,
          pr: 1.5,
          py: 1.25,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Typography
          id="attachment-viewer-title"
          noWrap
          title={item.fileName}
          sx={{ fontWeight: 700, flex: 1, minWidth: 0 }}
        >
          {item.fileName}
        </Typography>
        <IconButton
          component="a"
          href={item.href}
          target="_blank"
          rel="noopener"
          aria-label="Abrir em nova aba"
          size="small"
        >
          <OpenInNewRounded fontSize="small" />
        </IconButton>
        <IconButton
          component="a"
          href={item.href}
          download={item.fileName}
          aria-label="Baixar"
          size="small"
        >
          <DownloadRounded fontSize="small" />
        </IconButton>
        <IconButton aria-label="Fechar" onClick={props.onClose} size="small">
          <CloseRounded fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ bgcolor: 'nexo.boardColumn' }}>
        <Preview item={item} />
      </Box>

      <Box sx={{ px: 3, pt: 2, pb: 2.5 }}>
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 700,
            color: 'text.secondary',
            mb: 0.5,
          }}
        >
          DESCRIÇÃO
        </Typography>
        {editing ? (
          <Box sx={{ display: 'grid', gap: 1 }}>
            <TextField
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              multiline
              minRows={2}
              autoFocus
              disabled={saving}
              slotProps={{
                htmlInput: {
                  maxLength: props.descriptionMax,
                  'aria-label': 'Descrição do anexo',
                },
              }}
              helperText={`${draft.length}/${props.descriptionMax}`}
            />
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
              <Button
                color="inherit"
                size="small"
                disabled={saving}
                onClick={() => {
                  setDraft(item.description ?? '')
                  setEditing(false)
                }}
              >
                Cancelar
              </Button>
              <Button
                variant="contained"
                size="small"
                disabled={saving}
                onClick={() => void save()}
              >
                {saving ? 'Salvando…' : 'Salvar'}
              </Button>
            </Box>
          </Box>
        ) : (
          <Typography
            data-testid="attachment-viewer-description"
            sx={{
              whiteSpace: 'pre-wrap',
              fontSize: 15,
              color: item.description ? 'text.primary' : 'text.secondary',
              fontStyle: item.description ? 'normal' : 'italic',
            }}
          >
            {item.description || 'Sem descrição.'}
          </Typography>
        )}

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mt: 2,
            flexWrap: 'wrap',
          }}
        >
          <Typography
            sx={{ fontSize: 12.5, color: 'text.secondary', mr: 'auto' }}
          >
            {details}
          </Typography>
          {props.canManage && !editing && props.onDescriptionChange && (
            <Button
              size="small"
              color="inherit"
              startIcon={<EditOutlined />}
              onClick={() => setEditing(true)}
            >
              Editar descrição
            </Button>
          )}
          {props.canManage &&
            props.onRemove &&
            (confirmDelete ? (
              <>
                <Typography sx={{ fontSize: 14 }}>Excluir mesmo?</Typography>
                <Button
                  size="small"
                  color="error"
                  variant="contained"
                  disabled={saving}
                  onClick={() => void remove()}
                >
                  Excluir
                </Button>
                <Button
                  size="small"
                  color="inherit"
                  disabled={saving}
                  onClick={() => setConfirmDelete(false)}
                >
                  Não
                </Button>
              </>
            ) : (
              <Button
                size="small"
                color="error"
                startIcon={<DeleteOutlineRounded />}
                onClick={() => setConfirmDelete(true)}
              >
                Excluir
              </Button>
            ))}
        </Box>
      </Box>
    </>
  )
}

// Abre o anexo dentro do Nexo (imagem, PDF, vídeo, áudio ou texto) com a
// descrição embaixo. Outros tipos mostram o ícone e o botão de baixar.
export function AttachmentViewer(props: AttachmentViewerProps) {
  return (
    <Dialog
      open={props.item !== null}
      onClose={props.onClose}
      fullWidth
      maxWidth="md"
      aria-labelledby="attachment-viewer-title"
    >
      {props.item && (
        <ViewerBody key={props.item.id} {...props} item={props.item} />
      )}
    </Dialog>
  )
}
