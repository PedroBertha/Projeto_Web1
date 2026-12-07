import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildTestApp } from '../helpers/test-app.js'

const registration = {
  name: 'Pedro',
  username: 'pedro',
  email: 'pedro@example.com',
  password: 'secret-password',
}

let ctx: ReturnType<typeof buildTestApp>

beforeEach(() => {
  ctx = buildTestApp()
})

// Cadastra, confirma o e-mail e devolve um agente com a sessão aberta.
async function signedIn(data = registration) {
  await request(ctx.app).post('/api/auth/register').send(data)
  const agent = request.agent(ctx.app)
  await agent
    .post('/api/auth/confirm-email')
    .send({ token: ctx.mailer.lastToken() })

  return agent
}

describe('Perfil do usuario logado', () => {
  it('devolve o proprio perfil sem dados internos', async () => {
    const agent = await signedIn()
    const response = await agent.get('/api/users/me')

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      name: 'Pedro',
      username: 'pedro',
      email: 'pedro@example.com',
      hasPassword: true,
      googleLinked: false,
    })
    expect(response.text).not.toContain('passwordHash')
  })

  it('atualiza nome, username e foto', async () => {
    const agent = await signedIn()
    const response = await agent.patch('/api/users/me').send({
      name: ' Pedro Bertha ',
      username: 'Pedro.B',
      avatarUrl: 'https://example.com/foto.png',
    })

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      name: 'Pedro Bertha',
      username: 'pedro.b',
      avatarUrl: 'https://example.com/foto.png',
    })

    const me = await agent.get('/api/auth/me')
    expect(me.body.user.username).toBe('pedro.b')
  })

  it('recusa username de outra conta', async () => {
    await signedIn({
      ...registration,
      username: 'ana',
      email: 'ana@example.com',
    })
    const agent = await signedIn()
    const response = await agent
      .patch('/api/users/me')
      .send({ username: 'ANA' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('USERNAME_ALREADY_TAKEN')
  })

  it('aceita o proprio e-mail, mas nao troca o e-mail', async () => {
    const agent = await signedIn()

    const same = await agent
      .patch('/api/users/me')
      .send({ email: 'PEDRO@example.com', name: 'Pedro H' })
    expect(same.status).toBe(200)

    const other = await agent
      .patch('/api/users/me')
      .send({ email: 'novo@example.com' })
    expect(other.status).toBe(400)
    expect(other.body.error.code).toBe('EMAIL_CHANGE_NOT_SUPPORTED')
  })
})

describe('Troca de senha', () => {
  it('troca a senha com a senha atual correta', async () => {
    const agent = await signedIn()
    const response = await agent.patch('/api/users/me/password').send({
      currentPassword: registration.password,
      newPassword: 'nova-senha-123',
    })

    expect(response.status).toBe(204)

    const oldLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ login: 'pedro', password: registration.password })
    expect(oldLogin.status).toBe(401)

    const newLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ login: 'pedro', password: 'nova-senha-123' })
    expect(newLogin.status).toBe(200)
  })

  it('recusa a senha atual errada sem derrubar a sessao', async () => {
    const agent = await signedIn()
    const response = await agent.patch('/api/users/me/password').send({
      currentPassword: 'senha-errada',
      newPassword: 'nova-senha-123',
    })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('INVALID_CURRENT_PASSWORD')
    expect((await agent.get('/api/auth/me')).status).toBe(200)
  })

  it('pede o link por e-mail para conta sem senha', async () => {
    const agent = request.agent(ctx.app)
    const state = new URL(
      (await agent.get('/api/auth/google')).headers.location ?? '',
    ).searchParams.get('state')
    await agent.get(`/api/auth/google/callback?code=abc&state=${state}`)

    const response = await agent.patch('/api/users/me/password').send({
      currentPassword: 'qualquer',
      newPassword: 'nova-senha-123',
    })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('PASSWORD_NOT_SET')
  })
})
