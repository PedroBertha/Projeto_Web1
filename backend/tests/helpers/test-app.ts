import request from 'supertest'
import type { MailMessage, Mailer } from '../../src/mail/mailer.js'
import { createApp } from '../../src/app.js'
import { MemoryFileStorage } from '../../src/storage/file-storage.js'
import { createAuthService } from '../../src/modules/auth/auth.service.js'
import type {
  GoogleOAuthClient,
  GoogleProfile,
} from '../../src/modules/auth/google.client.js'
import { InMemoryAuthRepository } from './in-memory-auth-repository.js'

// Simula o Google: o perfil devolvido no callback é definido pelo teste.
export class FakeGoogleClient implements GoogleOAuthClient {
  profile: GoogleProfile = {
    googleId: 'google-sub-1',
    email: 'pedro@gmail.com',
    emailVerified: true,
    name: 'Pedro Google',
    picture: 'https://lh3.googleusercontent.com/a/foto',
  }
  readonly exchanges: { code: string; codeVerifier: string }[] = []
  failWith: Error | null = null

  buildAuthorizationUrl({ state }: { state: string }) {
    return `https://accounts.google.test/auth?state=${state}`
  }

  async fetchProfile(params: { code: string; codeVerifier: string }) {
    this.exchanges.push(params)

    if (this.failWith) throw this.failWith

    return this.profile
  }
}

export class CapturingMailer implements Mailer {
  readonly sent: MailMessage[] = []

  async send(message: MailMessage) {
    this.sent.push(message)
  }

  // Extrai o token do link de confirmação da última mensagem enviada.
  lastToken(): string {
    const text = this.sent.at(-1)?.text ?? ''
    const match = /[?&]token=([A-Za-z0-9_-]{43})/.exec(text)

    if (!match?.[1]) throw new Error('Nenhum link de confirmação enviado.')

    return match[1]
  }
}

export const TEST_APP_URL = 'http://localhost:5173'

export function buildTestApp(
  options: { now?: () => Date; googleEnabled?: boolean } = {},
) {
  const repository = new InMemoryAuthRepository()
  const mailer = new CapturingMailer()
  const google = new FakeGoogleClient()
  const storage = new MemoryFileStorage()
  const app = createApp({
    auth: {
      service: createAuthService({
        repository,
        mailer,
        appUrl: TEST_APP_URL,
        ...(options.now ? { now: options.now } : {}),
      }),
      google: options.googleEnabled === false ? null : google,
      appUrl: TEST_APP_URL,
    },
    invitations: {
      mailer,
      appUrl: TEST_APP_URL,
      logLinksOnMailFailure: false,
    },
    // Sem store: sessões em memória.
    session: { secret: 'test-secret', secureCookie: false },
    storage,
  })

  return { app, repository, mailer, google, storage }
}

const shared = buildTestApp()

export const { app } = shared

// Agente com sessão aberta no app compartilhado. Os testes de validação das
// rotas protegidas usam ele: sem login a resposta é 401 antes de validar.
export async function signedInAgent(
  context: ReturnType<typeof buildTestApp> = shared,
) {
  const agent = request.agent(context.app)
  const suffix = Math.random().toString(36).slice(2, 10)

  await request(context.app)
    .post('/api/auth/register')
    .send({
      name: 'Pessoa Teste',
      username: `teste_${suffix}`,
      email: `teste_${suffix}@example.com`,
      password: 'senha-segura-123',
    })
    .expect(201)

  await agent
    .post('/api/auth/confirm-email')
    .send({ token: context.mailer.lastToken() })
    .expect(200)

  return agent
}
