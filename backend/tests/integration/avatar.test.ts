import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildTestApp } from '../helpers/test-app.js'

const registration = {
  name: 'Pedro',
  username: 'pedro',
  email: 'pedro@example.com',
  password: 'secret-password',
}

// Menor PNG válido (1x1) e um JPEG mínimo para os testes.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64',
)
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46])

let ctx: ReturnType<typeof buildTestApp>

beforeEach(() => {
  ctx = buildTestApp()
})

async function signedIn() {
  await request(ctx.app).post('/api/auth/register').send(registration)
  const agent = request.agent(ctx.app)
  await agent
    .post('/api/auth/confirm-email')
    .send({ token: ctx.mailer.lastToken() })

  return agent
}

describe('Foto de perfil enviada', () => {
  it('exige sessão para enviar e remover a foto', async () => {
    const upload = await request(ctx.app)
      .post('/api/users/me/avatar')
      .attach('file', PNG, { filename: 'foto.png', contentType: 'image/png' })
    const remove = await request(ctx.app).delete('/api/users/me/avatar')

    expect(upload.status).toBe(401)
    expect(remove.status).toBe(401)
    expect(ctx.storage.files.size).toBe(0)
  })

  it('guarda a imagem, atualiza o avatarUrl e serve a foto', async () => {
    const agent = await signedIn()
    const response = await agent
      .post('/api/users/me/avatar')
      .attach('file', PNG, { filename: 'eu.png', contentType: 'image/png' })

    expect(response.status).toBe(200)
    const { avatarUrl } = response.body.user as { avatarUrl: string }
    expect(avatarUrl).toMatch(/^\/api\/users\/avatars\/[0-9a-f-]{36}$/)

    const me = await agent.get('/api/users/me')
    expect(me.body.user.avatarUrl).toBe(avatarUrl)

    // A foto é pública: qualquer um com o endereço consegue ver.
    const photo = await request(ctx.app)
      .get(avatarUrl)
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => done(null, Buffer.concat(chunks)))
      })

    expect(photo.status).toBe(200)
    expect(photo.headers['content-type']).toBe('image/png')
    expect(photo.headers['content-disposition']).toMatch(/^inline/)
    expect(photo.headers['cache-control']).toContain('immutable')
    expect(Buffer.compare(photo.body as Buffer, PNG)).toBe(0)
  })

  it('usa o formato real da imagem, não o tipo informado', async () => {
    const agent = await signedIn()
    const response = await agent
      .post('/api/users/me/avatar')
      .attach('file', JPEG, { filename: 'foto.png', contentType: 'image/png' })

    expect(response.status).toBe(200)
    const photo = await request(ctx.app).get(response.body.user.avatarUrl)
    expect(photo.headers['content-type']).toBe('image/jpeg')
  })

  it('apaga a foto anterior ao enviar outra', async () => {
    const agent = await signedIn()
    const first = await agent
      .post('/api/users/me/avatar')
      .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' })
    const second = await agent
      .post('/api/users/me/avatar')
      .attach('file', JPEG, { filename: 'b.jpg', contentType: 'image/jpeg' })

    expect(second.status).toBe(200)
    expect(ctx.storage.files.size).toBe(1)
    expect((await request(ctx.app).get(first.body.user.avatarUrl)).status).toBe(
      404,
    )
  })

  it('remove a foto e o arquivo', async () => {
    const agent = await signedIn()
    await agent
      .post('/api/users/me/avatar')
      .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' })

    const response = await agent.delete('/api/users/me/avatar')

    expect(response.status).toBe(200)
    expect(response.body.user.avatarUrl).toBeNull()
    expect(ctx.storage.files.size).toBe(0)
  })

  it('trocar a foto por um endereço apaga a foto enviada', async () => {
    const agent = await signedIn()
    await agent
      .post('/api/users/me/avatar')
      .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' })

    const response = await agent
      .patch('/api/users/me')
      .send({ avatarUrl: 'https://example.com/foto.png' })

    expect(response.status).toBe(200)
    expect(ctx.storage.files.size).toBe(0)
  })

  it('recusa arquivo que não é imagem', async () => {
    const agent = await signedIn()
    const response = await agent
      .post('/api/users/me/avatar')
      .attach('file', Buffer.from('<svg onload="alert(1)"/>'), {
        filename: 'foto.svg',
        contentType: 'image/svg+xml',
      })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('INVALID_IMAGE')
    expect(ctx.storage.files.size).toBe(0)
  })

  it('recusa imagem acima de 2 MB', async () => {
    const agent = await signedIn()
    const big = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)])
    const response = await agent
      .post('/api/users/me/avatar')
      .attach('file', big, { filename: 'grande.png', contentType: 'image/png' })

    expect(response.status).toBe(413)
    expect(response.body.error.code).toBe('FILE_TOO_LARGE')
  })

  it('pede o arquivo quando ele não vem', async () => {
    const agent = await signedIn()
    const response = await agent.post('/api/users/me/avatar').send({})

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('FILE_REQUIRED')
  })

  it('responde 404 para foto inexistente e 400 para id inválido', async () => {
    const missing = await request(ctx.app).get(
      '/api/users/avatars/0192f1a0-7c3e-7d4b-9a1e-3f2b1c0d9e8f',
    )
    const invalid = await request(ctx.app).get('/api/users/avatars/x')

    expect(missing.status).toBe(404)
    expect(missing.body.error.code).toBe('AVATAR_NOT_FOUND')
    expect(invalid.status).toBe(400)
  })
})
