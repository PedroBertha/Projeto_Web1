import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app, signedInAgent } from '../helpers/test-app.js'

const authed = await signedInAgent()

const projectId = '550e8400-e29b-41d4-a716-446655440000'
const memberPath = `/api/projects/${projectId}/members/2`

describe('Membros do projeto', () => {
  it.each([
    ['patch', { role: 'ADMIN' }],
    ['delete', undefined],
  ] as const)('%s exige sessão', async (method, body) => {
    const response = await request(app)[method](memberPath).send(body)
    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHENTICATED')
  })

  it.each([
    { label: 'corpo vazio', body: {} },
    { label: 'papel inválido', body: { role: 'OWNER' } },
    { label: 'permissão inválida', body: { permissions: ['INVITE'] } },
    {
      label: 'permissão repetida',
      body: { permissions: ['CREATE_TASKS', 'CREATE_TASKS'] },
    },
    { label: 'campo desconhecido', body: { role: 'MEMBER', userId: 3 } },
  ])('rejeita $label', async ({ body }) => {
    const response = await authed.patch(memberPath).send(body)
    expect(response.status).toBe(400)
  })

  it.each(['0', 'abc', '-1'])('rejeita userId %s', async (userId) => {
    const response = await authed.delete(
      `/api/projects/${projectId}/members/${userId}`,
    )
    expect(response.status).toBe(400)
  })
})
