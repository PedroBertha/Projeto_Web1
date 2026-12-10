import { prisma } from '../../database/prisma.js'
import { AppError } from '../../errors/app-error.js'
import {
  ProjectPermission,
  type ProjectRole,
} from '../../generated/prisma/enums.js'

export const ALL_PERMISSIONS = Object.values(ProjectPermission)

export interface Membership {
  userId: number
  role: ProjectRole
  // Para ADMIN, todas as permissões (a lista salva é ignorada).
  permissions: ProjectPermission[]
}

export const projectNotFound = () =>
  new AppError(404, 'PROJECT_NOT_FOUND', 'Projeto não encontrado.')

// Quem não participa do projeto recebe 404, sem saber se ele existe.
export async function getMembership(
  projectId: string,
  userId: number,
): Promise<Membership> {
  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { role: true, permissions: true },
  })

  if (!member) throw projectNotFound()

  return {
    userId,
    role: member.role,
    permissions: member.role === 'ADMIN' ? ALL_PERMISSIONS : member.permissions,
  }
}

export function can(member: Membership, permission: ProjectPermission) {
  return member.permissions.includes(permission)
}

export function forbidden(message: string) {
  return new AppError(403, 'FORBIDDEN', message)
}

export function assertCan(
  member: Membership,
  permission: ProjectPermission,
  message: string,
) {
  if (!can(member, permission)) throw forbidden(message)
}

export function assertAdmin(member: Membership, message: string) {
  if (member.role !== 'ADMIN') throw forbidden(message)
}

// Excluir o projeto é exclusivo de quem o criou. Se a conta do criador foi
// apagada (createdById nulo), qualquer ADMIN pode excluir, para o projeto
// não ficar sem dono.
export function canDeleteProject(
  member: Membership,
  createdById: number | null,
) {
  if (createdById === null) return member.role === 'ADMIN'
  return createdById === member.userId
}

// Datas sem horário (coluna DATE) saem no formato AAAA-MM-DD.
export function toDateOnly(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null
}

export function fromDateOnly(date: string | null): Date | null {
  return date ? new Date(`${date}T00:00:00.000Z`) : null
}

// Mantém a lista de projetos ordenada pela última atividade.
export async function touchProject(projectId: string) {
  await prisma.project.update({
    where: { id: projectId },
    data: { updatedAt: new Date() },
  })
}
