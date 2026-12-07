import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { hashToken } from '../../src/modules/auth/auth.tokens.js'
import { buildTestApp, TEST_APP_URL } from '../helpers/test-app.js'

const registration = {
  name: 'Pedro',
  username: 'pedro',
  email: 'pedro@example.com',
  password: 'secret-password',
}

let ctx: ReturnType<typeof buildTestApp>
let clock: Date

beforeEach(() => {
  clock = new Date('2026-12-07T12:00:00Z')
  ctx = buildTestApp({ now: () => clock })
})

const forgot = (email: string) =>
  request(ctx.app).post('/api/auth/forgot-password').send({ email })

const reset = (token: string, password = 'nova-senha-123') =>
  request(ctx.app).post('/api/auth/reset-password').send({ token, password })

const login = (password: string) =>
  request(ctx.app)
    .post('/api/auth/login')
    .send({ login: registration.email, password })

async function registerAndConfirm() {
  await request(ctx.app).post('/api/auth/register').send(registration)
  await request(ctx.app)
    .post('/api/auth/confirm-email')
    .send({ token: ctx.mailer.lastToken() })
}

describe('Esqueci a senha', () => {
  it('envia o link de nova senha, valido por 1 hora', async () => {
    await registerAndConfirm()
    const response = await forgot(' PEDRO@example.com ')

    expect(response.status).toBe(202)
    expect(ctx.mailer.sent).toHaveLength(2)
    expect(ctx.mailer.sent[1]?.to).toBe('pedro@example.com')
    expect(ctx.mailer.sent[1]?.text).toContain(
      `${TEST_APP_URL}/nova-senha?token=`,
    )

    const token = ctx.mailer.lastToken()
    const stored = ctx.repository.tokens.find(
      (t) => t.tokenHash === hashToken(token),
    )
    expect(stored?.expiresAt.toISOString()).toBe('2026-12-07T13:00:00.000Z')
  })

  it('responde igual quando o e-mail nao tem conta', async () => {
    const response = await forgot('ninguem@example.com')

    expect(response.status).toBe(202)
    expect(response.body.message).toMatch(/se houver uma conta/i)
    expect(ctx.mailer.sent).toHaveLength(0)
  })

  it('rejeita e-mail invalido', async () => {
    const response = await forgot('pedro')
    expect(response.status).toBe(400)
  })
})

describe('Nova senha pelo link', () => {
  it('grava a nova senha e abre a sessao', async () => {
    await registerAndConfirm()
    await forgot(registration.email)
    const response = await reset(ctx.mailer.lastToken())

    expect(response.status).toBe(200)
    expect(response.body.user.email).toBe('pedro@example.com')
    expect(response.headers['set-cookie']?.[0]).toMatch(/^sid=/)
    expect(response.text).not.toContain('nova-senha-123')

    expect((await login(registration.password)).status).toBe(401)
    expect((await login('nova-senha-123')).status).toBe(200)
  })

  it('so vale uma vez', async () => {
    await registerAndConfirm()
    await forgot(registration.email)
    const token = ctx.mailer.lastToken()

    expect((await reset(token)).status).toBe(200)

    const again = await reset(token, 'outra-senha-456')
    expect(again.status).toBe(400)
    expect(again.body.error.code).toBe('INVALID_OR_EXPIRED_TOKEN')
  })

  it('recusa o link vencido', async () => {
    await registerAndConfirm()
    await forgot(registration.email)
    const token = ctx.mailer.lastToken()
    clock = new Date('2026-12-07T13:00:01Z')

    const response = await reset(token)
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('INVALID_OR_EXPIRED_TOKEN')
  })

  it('invalida o link anterior quando outro e pedido', async () => {
    await registerAndConfirm()
    await forgot(registration.email)
    const first = ctx.mailer.lastToken()
    await forgot(registration.email)

    expect((await reset(first)).status).toBe(400)
    expect((await reset(ctx.mailer.lastToken())).status).toBe(200)
  })

  it('nao aceita o link de confirmacao de e-mail como link de senha', async () => {
    await request(ctx.app).post('/api/auth/register').send(registration)
    const response = await reset(ctx.mailer.lastToken())

    expect(response.status).toBe(400)
  })

  it('confirma o e-mail de conta ainda nao confirmada', async () => {
    await request(ctx.app).post('/api/auth/register').send(registration)
    await forgot(registration.email)
    const response = await reset(ctx.mailer.lastToken())

    expect(response.status).toBe(200)
    expect(response.body.user.emailVerifiedAt).toBe('2026-12-07T12:00:00.000Z')
  })

  it.each([
    { token: 'curto', password: 'nova-senha-123' },
    { token: 'a'.repeat(43), password: '1234567' },
    { token: 'a'.repeat(43) },
  ])('rejeita dados invalidos %o', async (body) => {
    const response = await request(ctx.app)
      .post('/api/auth/reset-password')
      .send(body)
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })
})
