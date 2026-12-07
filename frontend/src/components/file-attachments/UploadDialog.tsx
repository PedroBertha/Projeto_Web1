import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type FormEvent, useState } from 'react'
import { formatBytes } from '../../lib/files'
import { FileThumb } from './FileThumb'

export interface FileToSend {
  file: File
  description: string
}

// Arquivo escolhido e a prévia local (blob:) das imagens. Quem abre a janela
// cria e libera as prévias.
export interface ChosenFile {
  file: File
  preview: string | null
}

interface UploadDialogProps {
  // Arquivos escolhidos; null fecha a janela.
  files: ChosenFile[] | null
  maxBytes?: number
  descriptionMax: number
  onCancel: () => void
  onConfirm: (files: FileToSend[]) => void
}

function Entry({
  file,
  preview,
  index,
  description,
  tooBig,
  descriptionMax,
  onChange,
}: {
  file: File
  preview: string | null
  index: number
  description: string
  tooBig: boolean
  descriptionMax: number
  onChange: (value: string) => void
}) {
  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
      <Box
        sx={{
          width: 96,
          flexShrink: 0,
          borderRadius: 2,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
        }}
      >
        <FileThumb
          fileName={file.name}
          mimeType={file.type}
          src={preview}
          height={80}
        />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          noWrap
          title={file.name}
          sx={{ fontWeight: 600, fontSize: 14 }}
        >
          {file.name}
        </Typography>
        <Typography
          sx={{
            fontSize: 12.5,
            color: tooBig ? 'error.main' : 'text.secondary',
            mb: 1,
          }}
        >
          {formatBytes(file.size)}
          {tooBig ? ' · passa do limite e não será enviado' : ''}
        </Typography>
        <TextField
          id={`attachment-description-${index}`}
          label="Descrição"
          placeholder="Para que serve este arquivo na tarefa?"
          value={description}
          disabled={tooBig}
          onChange={(event) => onChange(event.target.value)}
          multiline
          minRows={2}
          fullWidth
          size="small"
          autoFocus={index === 0}
          slotProps={{ htmlInput: { maxLength: descriptionMax } }}
          helperText={`${description.length}/${descriptionMax}`}
        />
      </Box>
    </Box>
  )
}

// Janela aberta ao escolher arquivos: cada um recebe uma descrição antes de
// ser anexado.
export function UploadDialog({
  files,
  maxBytes,
  descriptionMax,
  onCancel,
  onConfirm,
}: UploadDialogProps) {
  const [descriptions, setDescriptions] = useState<string[]>([])
  const list = files ?? []
  const isTooBig = (file: File) => Boolean(maxBytes && file.size > maxBytes)
  const sendable = list.filter(({ file }) => !isTooBig(file))

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // A janela fica num portal, mas o envio subiria pela árvore do React até
    // um formulário em volta (como o da tarefa).
    event.stopPropagation()
    onConfirm(
      list
        .map(({ file }, index) => ({
          file,
          description: (descriptions[index] ?? '').trim(),
        }))
        .filter(({ file }) => !isTooBig(file)),
    )
  }

  return (
    <Dialog
      open={files !== null}
      onClose={onCancel}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          component: 'form',
          onSubmit: handleSubmit,
          noValidate: true,
        } as object,
        transition: { onEnter: () => setDescriptions([]) },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        {list.length > 1 ? `Anexar ${list.length} arquivos` : 'Anexar arquivo'}
      </DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2.5, pt: '8px !important' }}>
        {list.map(({ file, preview }, index) => (
          <Entry
            key={`${file.name}-${index}`}
            file={file}
            preview={preview}
            index={index}
            description={descriptions[index] ?? ''}
            tooBig={isTooBig(file)}
            descriptionMax={descriptionMax}
            onChange={(value) =>
              setDescriptions((prev) => {
                const next = [...prev]
                next[index] = value
                return next
              })
            }
          />
        ))}
        {maxBytes && list.length > sendable.length && (
          <Alert severity="warning">
            Cada arquivo pode ter até {formatBytes(maxBytes)}.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={!sendable.length}>
          Anexar
        </Button>
      </DialogActions>
    </Dialog>
  )
}
