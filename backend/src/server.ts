import { env } from './config/env.js'
import { checkDatabaseConnection } from './database/prisma.js'
import { createRuntime } from './runtime.js'

// Servidor local (npm run dev / npm start). Na Vercel o ponto de entrada é
// src/index.ts.
try {
  await checkDatabaseConnection()
} catch (error) {
  console.error(
    'Não foi possível conectar ao PostgreSQL. Verifique DATABASE_URL e se o banco está em execução (docker compose up -d).',
  )
  console.error(error)
  process.exit(1)
}

const runtime = createRuntime()

const server = runtime.app.listen(env.PORT, () => {
  console.info(`API disponível em http://localhost:${env.PORT}`)
})

const shutdown = () => {
  server.close(() => {
    void runtime.close().finally(() => process.exit(0))
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
