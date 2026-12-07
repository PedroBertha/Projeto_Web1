import type { Response } from 'express'
import type { StoredFileContent } from './file-storage.js'

const MB = 1024 * 1024

// A Vercel recusa requisições acima de 4,5 MB, então o anexo fica em 4 MB.
export const ATTACHMENT_MAX_BYTES = 4 * MB
export const AVATAR_MAX_BYTES = 2 * MB

// Imagens aceitas como foto de perfil e mostradas como miniatura.
export const INLINE_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const

// Formatos que o navegador pode mostrar direto (inline) sem risco de rodar
// código no domínio do Nexo. Qualquer outro arquivo (HTML, SVG...) é sempre
// baixado.
export const INLINE_TYPES = [
  ...INLINE_IMAGE_TYPES,
  'application/pdf',
  'text/plain',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/webm',
] as const

// Nome do arquivo sem pastas nem caracteres de controle, até 255 caracteres.
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? ''
  // eslint-disable-next-line no-control-regex
  const clean = base.replace(/[\u0000-\u001f\u007f]/g, '').trim()

  return clean.slice(0, 255) || 'arquivo'
}

// Tipo informado pelo navegador; vazio ou fora do formato vira binário.
export function cleanMimeType(type: string | undefined): string {
  const value = (type ?? '').trim().toLowerCase()

  return /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/.test(
    value,
  ) && value.length <= 100
    ? value
    : 'application/octet-stream'
}

// Descobre o formato da imagem pelos primeiros bytes, sem confiar no nome
// nem no tipo enviado pelo navegador.
export function detectImageType(data: Uint8Array): string | null {
  const startsWith = (bytes: number[], offset = 0) =>
    bytes.every((byte, index) => data[offset + index] === byte)

  if (startsWith([0xff, 0xd8, 0xff])) return 'image/jpeg'

  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return 'image/png'

  if (startsWith([0x47, 0x49, 0x46, 0x38])) return 'image/gif'

  if (
    startsWith([0x52, 0x49, 0x46, 0x46]) &&
    startsWith([0x57, 0x45, 0x42, 0x50], 8)
  )
    return 'image/webp'

  return null
}

// Envia o arquivo guardado. Só os formatos de INLINE_TYPES abrem no
// navegador; o resto vai como download, para que HTML ou SVG enviados não
// rodem no domínio.
export function sendStoredFile(
  res: Response,
  file: StoredFileContent,
  options: { fileName: string; cacheControl: string },
) {
  const inline = (INLINE_TYPES as readonly string[]).includes(file.mimeType)

  res.attachment(options.fileName)

  if (inline) {
    res.set(
      'Content-Disposition',
      res.get('Content-Disposition')?.replace(/^attachment/, 'inline'),
    )
  }

  res.set({
    'Content-Type': inline
      ? file.mimeType === 'text/plain'
        ? 'text/plain; charset=utf-8'
        : file.mimeType
      : 'application/octet-stream',
    'Content-Length': String(file.sizeBytes),
    'Cache-Control': options.cacheControl,
  })
  res.status(200).end(Buffer.from(file.data))
}
