import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing'
import { prisma } from '../../database/prisma.js'
import { AppError } from '../../errors/app-error.js'
import {
  assertCan,
  getMembership,
  touchProject,
} from '../projects/project-access.js'
import type {
  CreateColumnInput,
  DeleteColumnQuery,
  MoveColumnInput,
  UpdateColumnInput,
} from './columns.schemas.js'

const columnSelect = {
  id: true,
  name: true,
  status: true,
  position: true,
} as const

const MANAGE_MESSAGE = 'Você não tem permissão para gerenciar as colunas.'

const columnNotFound = () =>
  new AppError(404, 'COLUMN_NOT_FOUND', 'Coluna não encontrada.')

async function findColumn(projectId: string, columnId: string) {
  const column = await prisma.boardColumn.findUnique({
    where: { projectId_id: { projectId, id: columnId } },
    select: columnSelect,
  })

  if (!column) throw columnNotFound()

  return column
}

export async function listColumns(projectId: string, userId: number) {
  await getMembership(projectId, userId)

  return prisma.boardColumn.findMany({
    where: { projectId },
    orderBy: { position: 'asc' },
    select: columnSelect,
  })
}

export async function createColumn(
  projectId: string,
  userId: number,
  input: CreateColumnInput,
) {
  assertCan(
    await getMembership(projectId, userId),
    'MANAGE_COLUMNS',
    MANAGE_MESSAGE,
  )

  const last = await prisma.boardColumn.findFirst({
    where: { projectId },
    orderBy: { position: 'desc' },
    select: { position: true },
  })
  const column = await prisma.boardColumn.create({
    data: {
      projectId,
      name: input.name,
      status: input.status,
      position: generateKeyBetween(last?.position ?? null, null),
    },
    select: columnSelect,
  })
  await touchProject(projectId)

  return column
}

export async function updateColumn(
  projectId: string,
  columnId: string,
  userId: number,
  input: UpdateColumnInput,
) {
  assertCan(
    await getMembership(projectId, userId),
    'MANAGE_COLUMNS',
    MANAGE_MESSAGE,
  )
  const current = await findColumn(projectId, columnId)

  return prisma.$transaction(async (tx) => {
    const column = await tx.boardColumn.update({
      where: { id: columnId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
      select: columnSelect,
    })

    // Mudar o status da coluna conclui (ou reabre) as tarefas dela.
    if (input.status && input.status !== current.status) {
      await tx.task.updateMany({
        where: { columnId },
        data: { completedAt: input.status === 'DONE' ? new Date() : null },
      })
    }

    return column
  })
}

export async function moveColumn(
  projectId: string,
  columnId: string,
  userId: number,
  input: MoveColumnInput,
) {
  assertCan(
    await getMembership(projectId, userId),
    'MANAGE_COLUMNS',
    MANAGE_MESSAGE,
  )
  await findColumn(projectId, columnId)

  const others = await prisma.boardColumn.findMany({
    where: { projectId, id: { not: columnId } },
    orderBy: { position: 'asc' },
    select: { id: true, position: true },
  })
  let index = 0

  if (input.afterColumnId) {
    index = others.findIndex((c) => c.id === input.afterColumnId) + 1

    if (index === 0) throw columnNotFound()
  }

  const position = generateKeyBetween(
    others[index - 1]?.position ?? null,
    others[index]?.position ?? null,
  )

  return prisma.boardColumn.update({
    where: { id: columnId },
    data: { position },
    select: columnSelect,
  })
}

export async function deleteColumn(
  projectId: string,
  columnId: string,
  userId: number,
  query: DeleteColumnQuery,
) {
  assertCan(
    await getMembership(projectId, userId),
    'MANAGE_COLUMNS',
    MANAGE_MESSAGE,
  )
  await findColumn(projectId, columnId)

  const tasks = await prisma.task.findMany({
    where: { columnId },
    orderBy: { position: 'asc' },
    select: { id: true },
  })

  if (tasks.length > 0 && !query.moveTo) {
    throw new AppError(
      409,
      'COLUMN_NOT_EMPTY',
      'Escolha para qual coluna as tarefas desta coluna vão.',
    )
  }

  await prisma.$transaction(async (tx) => {
    if (tasks.length > 0 && query.moveTo) {
      const target = await tx.boardColumn.findUnique({
        where: { projectId_id: { projectId, id: query.moveTo } },
        select: { status: true },
      })

      if (!target) throw columnNotFound()

      const last = await tx.task.findFirst({
        where: { columnId: query.moveTo },
        orderBy: { position: 'desc' },
        select: { position: true },
      })
      const positions = generateNKeysBetween(
        last?.position ?? null,
        null,
        tasks.length,
      )
      const completedAt = target.status === 'DONE' ? new Date() : null

      for (const [i, task] of tasks.entries()) {
        await tx.task.update({
          where: { id: task.id },
          data: {
            columnId: query.moveTo,
            position: positions[i]!,
            completedAt,
          },
        })
      }
    }

    await tx.boardColumn.delete({ where: { id: columnId } })
  })
  await touchProject(projectId)
}
