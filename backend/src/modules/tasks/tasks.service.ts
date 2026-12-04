import { generateKeyBetween } from 'fractional-indexing'
import { prisma } from '../../database/prisma.js'
import { AppError } from '../../errors/app-error.js'
import {
  type Membership,
  assertCan,
  can,
  forbidden,
  fromDateOnly,
  getMembership,
  toDateOnly,
  touchProject,
} from '../projects/project-access.js'
import type {
  CreateTaskInput,
  ListTasksQuery,
  MoveTaskInput,
  UpdateTaskInput,
} from './tasks.schemas.js'

const taskSelect = {
  id: true,
  columnId: true,
  title: true,
  description: true,
  priority: true,
  position: true,
  startDate: true,
  dueDate: true,
  completedAt: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  assignee: {
    select: {
      user: {
        select: { id: true, name: true, username: true, avatarUrl: true },
      },
    },
  },
} as const

type TaskRow = Awaited<
  ReturnType<typeof prisma.task.findFirstOrThrow<{ select: typeof taskSelect }>>
>

function toTask({ assignee, ...task }: TaskRow) {
  return {
    ...task,
    startDate: toDateOnly(task.startDate),
    dueDate: toDateOnly(task.dueDate),
    assignee: assignee?.user ?? null,
  }
}

const taskNotFound = () =>
  new AppError(404, 'TASK_NOT_FOUND', 'Tarefa não encontrada.')

const columnNotFound = () =>
  new AppError(404, 'COLUMN_NOT_FOUND', 'Coluna não encontrada.')

async function findTask(projectId: string, taskId: string) {
  const task = await prisma.task.findUnique({
    where: { projectId_id: { projectId, id: taskId } },
    select: taskSelect,
  })

  if (!task) throw taskNotFound()

  return task
}

async function findColumnStatus(projectId: string, columnId: string) {
  const column = await prisma.boardColumn.findUnique({
    where: { projectId_id: { projectId, id: columnId } },
    select: { status: true },
  })

  if (!column) throw columnNotFound()

  return column.status
}

// Responsável precisa ser membro; definir outra pessoa exige ASSIGN_TASKS.
async function checkAssignee(
  projectId: string,
  me: Membership,
  assigneeId: number | null,
) {
  if (assigneeId === null) return

  if (assigneeId !== me.userId) {
    assertCan(
      me,
      'ASSIGN_TASKS',
      'Você não pode definir o responsável por outras pessoas.',
    )
  }

  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: assigneeId } },
    select: { userId: true },
  })

  if (!member) {
    throw new AppError(
      422,
      'ASSIGNEE_NOT_MEMBER',
      'O responsável precisa participar do projeto.',
    )
  }
}

export async function listTasks(
  projectId: string,
  userId: number,
  query: ListTasksQuery,
) {
  await getMembership(projectId, userId)

  const tasks = await prisma.task.findMany({
    where: {
      projectId,
      ...(query.columnId ? { columnId: query.columnId } : {}),
      ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
    },
    orderBy: [{ columnId: 'asc' }, { position: 'asc' }],
    select: taskSelect,
  })

  return tasks.map(toTask)
}

export async function getTask(
  projectId: string,
  taskId: string,
  userId: number,
) {
  await getMembership(projectId, userId)

  return toTask(await findTask(projectId, taskId))
}

export async function createTask(
  projectId: string,
  userId: number,
  input: CreateTaskInput,
) {
  const me = await getMembership(projectId, userId)
  assertCan(me, 'CREATE_TASKS', 'Você não tem permissão para criar tarefas.')
  const status = await findColumnStatus(projectId, input.columnId)
  await checkAssignee(projectId, me, input.assigneeId)

  const last = await prisma.task.findFirst({
    where: { columnId: input.columnId },
    orderBy: { position: 'desc' },
    select: { position: true },
  })
  const task = await prisma.task.create({
    data: {
      projectId,
      columnId: input.columnId,
      title: input.title,
      description: input.description,
      priority: input.priority,
      startDate: fromDateOnly(input.startDate),
      dueDate: fromDateOnly(input.dueDate),
      assigneeId: input.assigneeId,
      createdById: userId,
      position: generateKeyBetween(last?.position ?? null, null),
      completedAt: status === 'DONE' ? new Date() : null,
    },
    select: taskSelect,
  })
  await touchProject(projectId)

  return toTask(task)
}

export async function updateTask(
  projectId: string,
  taskId: string,
  userId: number,
  input: UpdateTaskInput,
) {
  const me = await getMembership(projectId, userId)
  const current = await findTask(projectId, taskId)
  const isOwn =
    current.createdById === userId || current.assignee?.user.id === userId

  if (!isOwn && !can(me, 'EDIT_TASKS')) {
    throw forbidden(
      'Você só pode editar as tarefas que criou ou de que é responsável.',
    )
  }

  if (
    input.assigneeId !== undefined &&
    input.assigneeId !== (current.assignee?.user.id ?? null)
  ) {
    await checkAssignee(projectId, me, input.assigneeId)
  }

  const startDate =
    input.startDate !== undefined
      ? input.startDate
      : toDateOnly(current.startDate)
  const dueDate =
    input.dueDate !== undefined ? input.dueDate : toDateOnly(current.dueDate)

  if (startDate && dueDate && dueDate < startDate) {
    throw new AppError(
      400,
      'INVALID_DATE_RANGE',
      'O prazo não pode ser anterior à data de início.',
    )
  }

  const task = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.startDate !== undefined
        ? { startDate: fromDateOnly(input.startDate) }
        : {}),
      ...(input.dueDate !== undefined
        ? { dueDate: fromDateOnly(input.dueDate) }
        : {}),
      ...(input.assigneeId !== undefined
        ? { assigneeId: input.assigneeId }
        : {}),
    },
    select: taskSelect,
  })
  await touchProject(projectId)

  return toTask(task)
}

export async function moveTask(
  projectId: string,
  taskId: string,
  userId: number,
  input: MoveTaskInput,
) {
  const me = await getMembership(projectId, userId)
  assertCan(me, 'MOVE_TASKS', 'Você não tem permissão para mover tarefas.')
  const current = await findTask(projectId, taskId)
  const status = await findColumnStatus(projectId, input.columnId)

  const siblings = await prisma.task.findMany({
    where: { columnId: input.columnId, id: { not: taskId } },
    orderBy: { position: 'asc' },
    select: { id: true, position: true },
  })
  let index = 0

  if (input.afterTaskId) {
    index = siblings.findIndex((t) => t.id === input.afterTaskId) + 1

    if (index === 0) throw taskNotFound()
  }

  const position = generateKeyBetween(
    siblings[index - 1]?.position ?? null,
    siblings[index]?.position ?? null,
  )
  let completedAt: Date | null = null

  if (status === 'DONE') completedAt = current.completedAt ?? new Date()

  const task = await prisma.task.update({
    where: { id: taskId },
    data: { columnId: input.columnId, position, completedAt },
    select: taskSelect,
  })
  await touchProject(projectId)

  return toTask(task)
}

export async function deleteTask(
  projectId: string,
  taskId: string,
  userId: number,
) {
  const me = await getMembership(projectId, userId)
  assertCan(me, 'DELETE_TASKS', 'Você não tem permissão para excluir tarefas.')
  await findTask(projectId, taskId)
  await prisma.task.delete({ where: { id: taskId } })
  await touchProject(projectId)
}
