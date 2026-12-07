import type { PrismaClient } from '../generated/prisma/client.js'
import type { FileStorage } from './file-storage.js'

// Guarda os arquivos na tabela stored_files. A API roda como função
// serverless na Vercel, sem disco permanente, então o banco é o lugar que
// sobrevive entre as instâncias.
export function createDatabaseFileStorage(prisma: PrismaClient): FileStorage {
  return {
    async save(key, { data, mimeType, sizeBytes }) {
      await prisma.storedFile.create({
        data: { key, data: Uint8Array.from(data), mimeType, sizeBytes },
      })
    },

    async read(key) {
      return prisma.storedFile.findUnique({
        where: { key },
        select: { data: true, mimeType: true, sizeBytes: true },
      })
    },

    async remove(key) {
      await prisma.storedFile.deleteMany({ where: { key } })
    },
  }
}
