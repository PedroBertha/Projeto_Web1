import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

// As migrações usam a conexão direta quando existe (Neon na Vercel cria
// DATABASE_URL_UNPOOLED); a aplicação usa DATABASE_URL, com pooler.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    url: process.env.DATABASE_URL_UNPOOLED?.trim() || env('DATABASE_URL'),
  },
})
