import { PrismaPg } from '@prisma/adapter-pg'
import { env, isVercel } from '../config/env.js'
import { PrismaClient } from '../generated/prisma/client.js'

// Instância única do Prisma para todo o backend. Importe `prisma` nos repositories.
// A conexão é aberta sob demanda na primeira consulta.
// Na Vercel cada instância da função abre poucas conexões; use a URL com pooler
// (Neon: DATABASE_URL já vem com "-pooler").
const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
  ...(isVercel ? { max: 3 } : {}),
})

export const prisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
})

// Executa uma consulta mínima para confirmar que o banco está acessível.
export async function checkDatabaseConnection(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect()
}
