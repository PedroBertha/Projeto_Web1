import connectPgSimple from 'connect-pg-simple'
import type { Express } from 'express'
import session from 'express-session'
import pg from 'pg'
import { createApp } from './app.js'
import { env, isVercel } from './config/env.js'
import { generateDevelopmentSecret } from './config/session.js'
import { disconnectDatabase, prisma } from './database/prisma.js'
import { ConsoleMailer, type Mailer } from './mail/mailer.js'
import { SmtpMailer } from './mail/smtp-mailer.js'
import { createPrismaAuthRepository } from './modules/auth/auth.repository.js'
import { createAuthService } from './modules/auth/auth.service.js'
import { createGoogleOAuthClient } from './modules/auth/google.client.js'
import { createDatabaseFileStorage } from './storage/database-file-storage.js'

export interface Runtime {
  app: Express
  close(): Promise<void>
}

// Monta a API com as dependências reais (PostgreSQL, e-mail, Google). Usado
// pelo servidor local (server.ts) e pela função da Vercel (index.ts).
export function createRuntime(): Runtime {
  let sessionSecret = env.SESSION_SECRET

  if (!sessionSecret) {
    sessionSecret = generateDevelopmentSecret()
    console.warn(
      'SESSION_SECRET não definido: usando um segredo temporário. As sessões serão perdidas ao reiniciar o servidor.',
    )
  }

  // Sessões gravadas na tabela "sessions", criada pela migração do Prisma.
  // Na Vercel cada instância da função abre poucas conexões.
  const sessionPool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    ...(isVercel ? { max: 2 } : {}),
  })
  const PgStore = connectPgSimple(session)
  const sessionStore = new PgStore({
    pool: sessionPool,
    tableName: 'sessions',
    createTableIfMissing: false,
    // A limpeza de sessões vencidas usa um timer, que não combina com funções
    // serverless; lá as sessões vencidas são ignoradas na leitura.
    pruneSessionInterval: isVercel ? false : 60 * 15,
  })

  let mailer: Mailer

  if (env.SMTP_HOST && env.MAIL_FROM) {
    const smtp = new SmtpMailer({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE
        ? env.SMTP_SECURE === 'true'
        : env.SMTP_PORT === 465,
      user: env.SMTP_USER ?? '',
      pass: env.SMTP_PASS ?? '',
      from: env.MAIL_FROM,
    })

    if (!isVercel) {
      // Só avisa: o servidor sobe mesmo com o SMTP fora do ar.
      smtp
        .verify()
        .then(() =>
          console.info(`E-mails enviados por SMTP (${env.SMTP_HOST}).`),
        )
        .catch((error: unknown) => {
          console.error('Não foi possível conectar ao SMTP. Verifique SMTP_*.')
          console.error(error)
        })
    }

    mailer = smtp
  } else {
    // Transporte de desenvolvimento: os e-mails aparecem no log do servidor.
    mailer = new ConsoleMailer()
    console.warn(
      'SMTP_HOST não definido: os e-mails serão escritos no log, sem envio real.',
    )
  }

  const google =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? createGoogleOAuthClient({
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          redirectUri: env.GOOGLE_REDIRECT_URI,
        })
      : null

  if (!google) {
    console.warn(
      'GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET não definidos: login com Google desativado.',
    )
  }

  const app = createApp({
    auth: {
      service: createAuthService({
        repository: createPrismaAuthRepository(prisma),
        mailer,
        appUrl: env.APP_URL,
      }),
      google,
      appUrl: env.APP_URL,
    },
    invitations: {
      mailer,
      appUrl: env.APP_URL,
      logLinksOnMailFailure: env.NODE_ENV !== 'production',
    },
    session: {
      store: sessionStore,
      secret: sessionSecret,
      secureCookie: env.COOKIE_SECURE
        ? env.COOKIE_SECURE === 'true'
        : env.NODE_ENV === 'production',
    },
    storage: createDatabaseFileStorage(prisma),
  })

  return {
    app,
    async close() {
      await Promise.allSettled([disconnectDatabase(), sessionPool.end()])
    },
  }
}
