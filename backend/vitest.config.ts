import { defineConfig } from 'vitest/config'

// Os testes usam repositórios em memória e não conectam ao banco, mas o
// src/config/env.ts exige DATABASE_URL. Assim `npm test` roda sem criar .env.
export default defineConfig({
  test: {
    env: {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    },
  },
})
