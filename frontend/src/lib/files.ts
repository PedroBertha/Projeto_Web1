const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

// Tamanho legível: "820 B", "1,5 KB", "3 MB".
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`

  if (bytes < 1024 * 1024) return `${number.format(bytes / 1024)} KB`

  return `${number.format(bytes / 1024 / 1024)} MB`
}

// Imagens que o navegador mostra com segurança (mesma lista do backend).
export const PREVIEWABLE_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]

export const isPreviewableImage = (mimeType: string) =>
  PREVIEWABLE_IMAGE_TYPES.includes(mimeType)

export type FileKind =
  | 'image'
  | 'pdf'
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'archive'
  | 'audio'
  | 'video'
  | 'code'
  | 'other'

const EXTENSIONS: Record<string, FileKind> = {
  pdf: 'pdf',
  doc: 'document',
  docx: 'document',
  odt: 'document',
  rtf: 'document',
  txt: 'document',
  md: 'document',
  xls: 'spreadsheet',
  xlsx: 'spreadsheet',
  ods: 'spreadsheet',
  csv: 'spreadsheet',
  ppt: 'presentation',
  pptx: 'presentation',
  odp: 'presentation',
  zip: 'archive',
  rar: 'archive',
  '7z': 'archive',
  tar: 'archive',
  gz: 'archive',
  js: 'code',
  ts: 'code',
  tsx: 'code',
  json: 'code',
  html: 'code',
  css: 'code',
  py: 'code',
  java: 'code',
  sql: 'code',
}

// Tipo do arquivo para escolher o ícone: pelo MIME e, se não der, pela
// extensão do nome.
export function fileKind(mimeType: string, fileName: string): FileKind {
  if (mimeType.startsWith('image/')) return 'image'

  if (mimeType.startsWith('audio/')) return 'audio'

  if (mimeType.startsWith('video/')) return 'video'

  if (mimeType === 'application/pdf') return 'pdf'

  const extension = fileName.includes('.')
    ? (fileName.split('.').pop()?.toLowerCase() ?? '')
    : ''

  return EXTENSIONS[extension] ?? 'other'
}

export type PreviewKind = 'image' | 'pdf' | 'video' | 'audio' | 'text'

// Como mostrar o arquivo dentro do Nexo. Mesma lista que o backend serve
// inline (INLINE_TYPES); os demais só podem ser baixados.
export function previewKind(mimeType: string): PreviewKind | null {
  if (isPreviewableImage(mimeType)) return 'image'

  if (mimeType === 'application/pdf') return 'pdf'

  if (mimeType === 'text/plain') return 'text'

  if (['video/mp4', 'video/webm'].includes(mimeType)) return 'video'

  if (['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm'].includes(mimeType))
    return 'audio'

  return null
}
