import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { isPreviewableImage } from '../../lib/files'
import { FileIcon } from './FileIcon'

interface FileThumbProps {
  fileName: string
  mimeType: string
  // Endereço da imagem; sem ele (ou se não for imagem), mostra o ícone.
  src?: string | null
  height?: number
}

// Imagem do arquivo: a própria imagem ou um ícone grande com a extensão.
export function FileThumb({
  fileName,
  mimeType,
  src,
  height = 112,
}: FileThumbProps) {
  const [broken, setBroken] = useState(false)
  const showImage = Boolean(src) && isPreviewableImage(mimeType) && !broken
  const extension = fileName.includes('.')
    ? fileName.split('.').pop()?.toUpperCase().slice(0, 5)
    : null

  return (
    <Box
      sx={{
        height,
        width: '100%',
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'nexo.primarySoft',
        color: 'primary.main',
        overflow: 'hidden',
      }}
    >
      {showImage ? (
        <Box
          component="img"
          src={src ?? undefined}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <Box sx={{ display: 'grid', justifyItems: 'center', gap: 0.5 }}>
          <FileIcon
            mimeType={mimeType}
            fileName={fileName}
            sx={{ fontSize: Math.round(height * 0.36) }}
          />
          {extension && (
            <Typography
              sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em' }}
            >
              {extension}
            </Typography>
          )}
        </Box>
      )}
    </Box>
  )
}
