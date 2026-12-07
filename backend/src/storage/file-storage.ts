// Onde ficam os bytes dos arquivos enviados (anexos e fotos de perfil). O
// servidor usa o PostgreSQL (database-file-storage.ts); os testes usam a
// versão em memória.
export interface StoredFileContent {
  data: Uint8Array
  mimeType: string
  sizeBytes: number
}

export interface FileStorage {
  save(key: string, content: StoredFileContent): Promise<void>
  read(key: string): Promise<StoredFileContent | null>
  // Ignora chaves que não existem.
  remove(key: string): Promise<void>
}

export class MemoryFileStorage implements FileStorage {
  readonly files = new Map<string, StoredFileContent>()

  async save(key: string, content: StoredFileContent) {
    this.files.set(key, content)
  }

  async read(key: string) {
    return this.files.get(key) ?? null
  }

  async remove(key: string) {
    this.files.delete(key)
  }
}
