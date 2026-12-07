export interface AttachmentItem {
  id: string
  fileName: string
  mimeType: string
  sizeBytes: number
  // Endereço para abrir ou baixar o arquivo.
  href: string
  description?: string | null
  createdAt?: string
  uploadedBy?: { name: string } | null
}
