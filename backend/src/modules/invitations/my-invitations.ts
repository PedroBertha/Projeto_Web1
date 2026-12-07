import { prisma } from '../../database/prisma.js'
import { AppError } from '../../errors/app-error.js'
import type {
  ProjectPermission,
  ProjectRole,
} from '../../generated/prisma/enums.js'
import { ALL_PERMISSIONS } from '../projects/project-access.js'

interface PendingInvitation {
  id: string
  projectId: string
  role: ProjectRole
  permissions: ProjectPermission[]
}

// Coloca o usuário no projeto e marca o convite como aceito. Usado pelo link
// do e-mail e pela lista de convites da tela de projetos.
export async function joinFromInvitation(
  invitation: PendingInvitation,
  userId: number,
  at: Date,
) {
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
      data: { status: 'ACCEPTED', respondedAt: at, inviteeId: userId },
    })
  })
}

async function emailOf(userId: number) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { email: true },
  })

  return user.email
}

// Convites pendentes enviados para o e-mail do usuário logado. É assim que
// quem criou a conta depois de ser convidado encontra o convite.
export async function listMyInvitations(userId: number) {
  return prisma.invitation.findMany({
    where: {
      email: await emailOf(userId),
      status: 'PENDING',
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      role: true,
      expiresAt: true,
      createdAt: true,
      project: { select: { id: true, name: true } },
      invitedBy: { select: { name: true } },
    },
  })
}

export async function respondToMyInvitation(
  userId: number,
  invitationId: string,
  accept: boolean,
) {
  const at = new Date()
  const invitation = await prisma.invitation.findFirst({
    where: {
      id: invitationId,
      email: await emailOf(userId),
      status: 'PENDING',
      expiresAt: { gt: at },
    },
    select: { id: true, projectId: true, role: true, permissions: true },
  })

  if (!invitation) {
    throw new AppError(
      404,
      'INVITATION_NOT_FOUND',
      'Convite não encontrado ou já respondido.',
    )
  }

  if (accept) {
    await joinFromInvitation(invitation, userId, at)
  } else {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: 'DECLINED', respondedAt: at, inviteeId: userId },
    })
  }

  return { projectId: invitation.projectId }
}
