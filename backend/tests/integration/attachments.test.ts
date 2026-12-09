import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app, signedInAgent } from '../helpers/test-app.js'

const authed = await signedInAgent()

const projectId = '550e8400-e29b-41d4-a716-446655440000'
const taskId = '0192f1a0-7c3e-7d4b-9a1e-3f2b1c0d9e91'
const attachmentId = '0192f1a0-7c3e-7d4b-9a1e-3f2b1c0d9e95'
const basePath = `/api/projects/${projectId}/tasks/${taskId}/attachments`

describe('Contratos dos anexos', () => {
  it.each([
    { method: 'get', path: basePath },
    { method: 'post', path: basePath },
    { method: 'get', path: `${basePath}/${attachmentId}/download` },
    { method: 'patch', path: `${basePath}/${attachmentId}` },
    { method: 'delete', path: `${basePath}/${attachmentId}` },
  ] as const)(
    '$method $path sem sessão retorna 401',
    async ({ method, path }) => {
      const response = await request(app)
        [method](path)
        .send(method === 'patch' ? { description: 'Contrato' } : undefined)

      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('UNAUTHENTICATED')
    },
  )

  it('não lê o arquivo enviado sem sessão', async () => {
    const response = await request(app)
      .post(basePath)
      .attach('file', Buffer.from('conteúdo'), 'notas.txt')

    expect(response.status).toBe(401)
  })

  it.each([
    `/api/projects/x/tasks/${taskId}/attachments`,
    `/api/projects/${projectId}/tasks/x/attachments`,
    `${basePath}/x/download`,
    `${basePath}?extra=1`,
  ])('rejeita parâmetros inválidos em %s', async (path) => {
    const response = await authed.get(path)

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it.each([
    { label: 'descrição longa demais', body: { description: 'a'.repeat(501) } },
    { label: 'sem descrição', body: {} },
    { label: 'campo desconhecido', body: { description: 'x', fileName: 'y' } },
    { label: 'descrição numérica', body: { description: 1 } },
  ])('rejeita PATCH com $label', async ({ body }) => {
    const response = await authed
      .patch(`${basePath}/${attachmentId}`)
      .send(body)

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })
})
