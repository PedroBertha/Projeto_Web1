import { prisma } from '../../database/prisma.js'
import { AppError } from '../../errors/app-error.js'
import {
  ALL_PERMISSIONS,
  assertAdmin,
  forbidden,
  getMembership,
  touchProject,
} from '../projects/project-access.js'
import type { UpdateMemberInput } from './members.schemas.js'

const memberNotFound = () =>
  new AppError(404, 'MEMBER_NOT_FOUND', 'Essa pessoa não participa do projeto.')

async function findTarget(projectId: string, userId: number) {
  const [member, project] = await Promise.all([
    prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      select: { role: true },
    }),
    prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      select: { createdById: true },
    }),
  ])

  if (!member) throw memberNotFound()

  return { ...member, isCreator: project.createdById === userId }
}

async function assertNotLastAdmin(projectId: string) {
  const admins = await prisma.projectMember.count({
    where: { projectId, role: 'ADMIN' },
  })

  if (admins <= 1) {
    throw new AppError(
      409,
      'LAST_ADMIN',
      'O projeto precisa de pelo menos um administrador.',
    )
  }
}

export async function updateMember(
  projectId: string,
  targetId: number,
  userId: number,
  input: UpdateMemberInput,
) {
  const me = await getMembership(projectId, userId)
  assertAdmin(me, 'Só administradores mudam papéis e permissões.')
  const target = await findTarget(projectId, targetId)

  // O criador tem controle total do projeto: ninguém tira isso dele.
  if (target.isCreator && targetId !== userId) {
    throw forbidden('O criador do projeto não pode ter o papel alterado.')
  }

  const role = input.role ?? target.role

  if (target.role === 'ADMIN' && role === 'MEMBER') {
    await assertNotLastAdmin(projectId)
  }

  await prisma.projectMember.update({
    where: { projectId_userId: { projectId, userId: targetId } },
    data: {
      role,
      ...(role === 'ADMIN'
        ? { permissions: ALL_PERMISSIONS }
        : input.permissions !== undefined
          ? { permissions: input.permissions }
          : {}),
    },
  })
  await touchProject(projectId)
}

export async function removeMember(
  projectId: string,
  targetId: number,
  userId: number,
) {
  const me = await getMembership(projectId, userId)
  const leaving = targetId === userId

  if (!leaving) assertAdmin(me, 'Só administradores removem pessoas.')

  const target = await findTarget(projectId, targetId)

  if (target.isCreator && !leaving) {
    throw forbidden('O criador do projeto não pode ser removido.')
  }

  if (target.role === 'ADMIN') await assertNotLastAdmin(projectId)

  // As tarefas da pessoa ficam sem responsável (a FK composta exige isso).
  await prisma.$transaction([
    prisma.task.updateMany({
      where: { projectId, assigneeId: targetId },
      data: { assigneeId: null },
    }),
    prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId: targetId } },
    }),
  ])
  await touchProject(projectId)
}
