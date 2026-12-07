import type { Express } from 'express'
import { createRuntime } from './runtime.js'

// Ponto de entrada da Vercel: a Vercel transforma o app exportado em uma
// função. O frontend é servido pela própria Vercel e as rotas /api/* chegam
// aqui com o caminho completo (ver vercel.json na raiz).
const app: Express = createRuntime().app

export default app
