import { prisma } from '../../database/prisma.js'
import { AppError } from '../../errors/app-error.js'
import type { Mailer } from '../../mail/mailer.js'
import { generateToken, hashToken } from '../auth/auth.tokens.js'
import {
  ALL_PERMISSIONS,
  assertAdmin,
  forbidden,
  getMembership,
} from '../projects/project-access.js'
import { buildInvitationEmail } from './invitations.emails.js'
import type {
  CreateInvitationInput,
  ListProjectInvitationsQuery,
} from './invitations.schemas.js'

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export interface InvitationsDependencies {
  mailer: Mailer
  // Endereço do frontend, base do link enviado no e-mail.
  appUrl: string
  // Em desenvolvimento, escreve o link no terminal se o e-mail falhar.
  logLinksOnMailFailure: boolean
  now?: () => Date
}

const invitationNotFound = () =>
  new AppError(404, 'INVITATION_NOT_FOUND', 'Convite não encontrado.')

const listSelect = {
  id: true,
  email: true,
  role: true,
  permissions: true,
  status: true,
  expiresAt: true,
  createdAt: true,
  invitedBy: { select: { id: true, name: true } },
} as const

export function createInvitationsService(deps: InvitationsDependencies) {
  const now = deps.now ?? (() => new Date())

  // Pendente com prazo vencido conta como expirado, sem precisar de job.
  const effectiveStatus = (inv: { status: string; expiresAt: Date }) =>
    inv.status === 'PENDING' && inv.expiresAt <= now() ? 'EXPIRED' : inv.status

  async function findByToken(token: string) {
    const invitation = await prisma.invitation.findUnique({
      where: { tokenHash: hashToken(token) },
      select: {
        id: true,
        email: true,
        role: true,
        permissions: true,
        status: true,
        expiresAt: true,
        projectId: true,
        project: { select: { id: true, name: true } },
        invitedBy: { select: { name: true } },
      },
    })

    if (!invitation) throw invitationNotFound()

    return invitation
  }

  function assertPending(invitation: { status: string; expiresAt: Date }) {
    const status = effectiveStatus(invitation)

    if (status === 'PENDING') return

    const messages: Record<string, string> = {
      ACCEPTED: 'Este convite já foi aceito.',
      DECLINED: 'Este convite foi recusado.',
      REVOKED: 'Este convite foi cancelado por quem convidou.',
      EXPIRED: 'Este convite expirou. Peça um novo a quem convidou.',
    }
    throw new AppError(
      409,
      `INVITATION_${status}`,
      messages[status] ?? 'Convite indisponível.',
    )
  }

  return {
    async listByProject(
      projectId: string,
      userId: number,
      query: ListProjectInvitationsQuery,
    ) {
      assertAdmin(
        await getMembership(projectId, userId),
        'Só administradores veem os convites.',
      )
      const at = now()
      const rows = await prisma.invitation.findMany({
        where: {
          projectId,
          ...(query.status === 'EXPIRED'
            ? {
                OR: [
                  { status: 'EXPIRED' },
                  { status: 'PENDING', expiresAt: { lte: at } },
                ],
              }
            : query.status === 'PENDING'
              ? { status: 'PENDING', expiresAt: { gt: at } }
              : { status: query.status }),
        },
        orderBy: { createdAt: 'desc' },
        select: listSelect,
      })

      return rows.map((row) => ({ ...row, status: effectiveStatus(row) }))
    },

    // Envia (ou reenvia) o convite. Reenviar troca o link e renova o prazo.
    async create(
      projectId: string,
      userId: number,
      input: CreateInvitationInput,
    ) {
      assertAdmin(
        await getMembership(projectId, userId),
        'Só administradores podem convidar pessoas.',
      )

      const invitee = await prisma.user.findUnique({
        where: { email: input.email },
        select: { id: true },
      })

      if (invitee) {
        const member = await prisma.projectMember.findUnique({
          where: { projectId_userId: { projectId, userId: invitee.id } },
          select: { userId: true },
        })

        if (member) {
          throw new AppError(
            409,
            'ALREADY_MEMBER',
            `${input.email} já participa do projeto.`,
          )
        }
      }

      const token = generateToken()
      const data = {
        role: input.role,
        permissions: input.permissions,
        tokenHash: hashToken(token),
        expiresAt: new Date(now().getTime() + INVITATION_TTL_MS),
        invitedById: userId,
        inviteeId: invitee?.id ?? null,
      }

      const invitation = await prisma.$transaction(async (tx) => {
        // Pendente vencido deixa de bloquear o índice de um pendente por e-mail.
        await tx.invitation.updateMany({
          where: {
            projectId,
            email: input.email,
            status: 'PENDING',
            expiresAt: { lte: now() },
          },
          data: { status: 'EXPIRED' },
        })
        const pending = await tx.invitation.findFirst({
          where: { projectId, email: input.email, status: 'PENDING' },
          select: { id: true },
        })

        return pending
          ? tx.invitation.update({
              where: { id: pending.id },
              data,
              select: listSelect,
            })
          : tx.invitation.create({
              data: { ...data, projectId, email: input.email },
              select: listSelect,
            })
      })

      const [project, inviter] = await Promise.all([
        prisma.project.findUniqueOrThrow({
          where: { id: projectId },
          select: { name: true },
        }),
        prisma.user.findUniqueOrThrow({
          where: { id: userId },
          select: { name: true },
        }),
      ])
      const inviteUrl = new URL(`/convites/${token}`, deps.appUrl).toString()

      try {
        await deps.mailer.send(
          buildInvitationEmail({
            to: input.email,
            inviterName: inviter.name,
            projectName: project.name,
            inviteUrl,
          }),
        )
      } catch (error) {
        // O convite continua válido; o ADMIN pode reenviar.
        console.error(`Falha ao enviar o convite para ${input.email}.`, error)

        if (deps.logLinksOnMailFailure) {
          console.info(`Link do convite para ${input.email}: ${inviteUrl}`)
        }
      }

      return { ...invitation, status: effectiveStatus(invitation) }
    },

    async revoke(projectId: string, invitationId: string, userId: number) {
      assertAdmin(
        await getMembership(projectId, userId),
        'Só administradores podem cancelar convites.',
      )
      const { count } = await prisma.invitation.updateMany({
        where: { id: invitationId, projectId, status: 'PENDING' },
        data: { status: 'REVOKED', respondedAt: now() },
      })

      if (count === 0) throw invitationNotFound()
    },

    // Dados públicos do convite para a página aberta pelo link do e-mail.
    async getByToken(token: string) {
      const invitation = await findByToken(token)

      return {
        email: invitation.email,
        role: invitation.role,
        status: effectiveStatus(invitation),
        expiresAt: invitation.expiresAt,
        project: invitation.project,
        invitedBy: invitation.invitedBy,
      }
    },

    async accept(token: string, userId: number) {
      const invitation = await findByToken(token)
      assertPending(invitation)
      const user = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { email: true },
      })

      if (user.email !== invitation.email) {
        throw forbidden(
          `Este convite foi enviado para ${invitation.email}. Entre com essa conta para aceitar.`,
        )
      }

      await prisma.$transaction(async (tx) => {
        await tx.projectMember.upsert({
          where: {
            projectId_userId: { projectId: invitation.projectId, userId },
          },
          update: {},
          create: {
            projectId: invitation.projectId,
            userId,
            role: invitation.role,
            permissions:
              invitation.role === 'ADMIN'
                ? ALL_PERMISSIONS
                : invitation.permissions,
          },
        })
        await tx.invitation.update({
          where: { id: invitation.id },
          data: { status: 'ACCEPTED', respondedAt: now(), inviteeId: userId },
        })
      })

      return { projectId: invitation.projectId }
    },

    async decline(token: string) {
      const invitation = await findByToken(token)
      assertPending(invitation)
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: 'DECLINED', respondedAt: now() },
      })
    },
  }
}

export type InvitationsService = ReturnType<typeof createInvitationsService>
