import { generateNKeysBetween } from 'fractional-indexing'
import { prisma } from '../../database/prisma.js'
import { AppError } from '../../errors/app-error.js'
import {
  ALL_PERMISSIONS,
  assertAdmin,
  canDeleteProject,
  forbidden,
  getMembership,
  toDateOnly,
} from './project-access.js'
import type {
  CreateProjectInput,
  UpdateProjectInput,
} from './projects.schemas.js'

// Colunas com que todo projeto novo começa. Podem ser renomeadas e apagadas.
const DEFAULT_COLUMNS = [
  { name: 'A fazer', status: 'TODO' },
  { name: 'Em andamento', status: 'IN_PROGRESS' },
  { name: 'Concluído', status: 'DONE' },
] as const

const MEMBER_PREVIEW = 5

export async function listProjects(userId: number) {
  const memberships = await prisma.projectMember.findMany({
    where: { userId },
    orderBy: { project: { updatedAt: 'desc' } },
    select: {
      role: true,
      project: {
        select: {
          id: true,
          name: true,
          description: true,
          dueDate: true,
          updatedAt: true,
          _count: { select: { members: true, tasks: true } },
          members: {
            take: MEMBER_PREVIEW,
            orderBy: { joinedAt: 'asc' },
            select: {
              user: { select: { id: true, name: true, avatarUrl: true } },
            },
          },
        },
      },
    },
  })

  const ids = memberships.map((m) => m.project.id)
  const done = await prisma.task.groupBy({
    by: ['projectId'],
    where: { projectId: { in: ids }, completedAt: { not: null } },
    _count: { _all: true },
  })
  const doneByProject = new Map(done.map((d) => [d.projectId, d._count._all]))

  return memberships.map(({ role, project }) => ({
    id: project.id,
    name: project.name,
    description: project.description,
    dueDate: toDateOnly(project.dueDate),
    updatedAt: project.updatedAt,
    myRole: role,
    memberCount: project._count.members,
    taskCount: project._count.tasks,
    doneCount: doneByProject.get(project.id) ?? 0,
    members: project.members.map((m) => m.user),
  }))
}

export async function createProject(userId: number, input: CreateProjectInput) {
  if (input.collaborators.length > 0) {
    throw new AppError(
      422,
      'USE_INVITATIONS',
      'Adicione participantes pelos convites, depois de criar o projeto.',
    )
  }

  const positions = generateNKeysBetween(null, null, DEFAULT_COLUMNS.length)
  const project = await prisma.project.create({
    data: {
      name: input.name,
      description: input.description ?? '',
      createdById: userId,
      members: {
        create: { userId, role: 'ADMIN', permissions: ALL_PERMISSIONS },
      },
      columns: {
        create: DEFAULT_COLUMNS.map((column, index) => ({
          ...column,
          position: positions[index]!,
        })),
      },
    },
    select: { id: true },
  })

  return getProject(project.id, userId)
}

export async function getProject(projectId: string, userId: number) {
  const me = await getMembership(projectId, userId)
  const project = await prisma.project.findUniqueOrThrow({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      description: true,
      startDate: true,
      dueDate: true,
      createdById: true,
      createdAt: true,
      updatedAt: true,
      members: {
        orderBy: { joinedAt: 'asc' },
        select: {
          role: true,
          permissions: true,
          joinedAt: true,
          user: {
            select: { id: true, name: true, username: true, avatarUrl: true },
          },
        },
      },
    },
  })

  return {
    ...project,
    startDate: toDateOnly(project.startDate),
    dueDate: toDateOnly(project.dueDate),
    myRole: me.role,
    myPermissions: me.permissions,
    members: project.members.map((m) => ({
      ...m.user,
      role: m.role,
      permissions: m.role === 'ADMIN' ? ALL_PERMISSIONS : m.permissions,
      joinedAt: m.joinedAt,
    })),
  }
}

export async function updateProject(
  projectId: string,
  userId: number,
  input: UpdateProjectInput,
) {
  const me = await getMembership(projectId, userId)
  assertAdmin(me, 'Só administradores podem editar o projeto.')

  await prisma.project.update({
    where: { id: projectId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
    },
  })

  return getProject(projectId, userId)
}

export async function deleteProject(projectId: string, userId: number) {
  const me = await getMembership(projectId, userId)
  const project = await prisma.project.findUniqueOrThrow({
    where: { id: projectId },
    select: { createdById: true },
  })
  if (!canDeleteProject(me, project.createdById)) {
    throw forbidden('Só o criador do projeto pode excluí-lo.')
  }

  // Colunas, tarefas, membros, convites e anexos saem juntos (onDelete: Cascade).
  await prisma.project.delete({ where: { id: projectId } })
}
