import { ENDPOINTS_BACKEND as API } from '../paths'
import { apiRequest } from './client'

export type ProjectRole = 'ADMIN' | 'MEMBER'
export type ProjectPermission =
  | 'MANAGE_COLUMNS'
  | 'CREATE_TASKS'
  | 'EDIT_TASKS'
  | 'MOVE_TASKS'
  | 'DELETE_TASKS'
  | 'ASSIGN_TASKS'
  | 'UPLOAD_ATTACHMENTS'
export type ColumnStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export interface PersonSummary {
  id: number
  name: string
  avatarUrl: string | null
}

export interface ProjectSummary {
  id: string
  name: string
  description: string
  dueDate: string | null
  updatedAt: string
  myRole: ProjectRole
  memberCount: number
  taskCount: number
  doneCount: number
  members: PersonSummary[]
}

export interface ProjectMember extends PersonSummary {
  username: string
  role: ProjectRole
  permissions: ProjectPermission[]
  joinedAt: string
}

export interface ProjectDetail {
  id: string
  name: string
  description: string
  startDate: string | null
  dueDate: string | null
  createdById: number | null
  createdAt: string
  updatedAt: string
  myRole: ProjectRole
  myPermissions: ProjectPermission[]
  members: ProjectMember[]
}

export interface BoardColumn {
  id: string
  name: string
  status: ColumnStatus
  position: string
}

export interface Task {
  id: string
  columnId: string
  title: string
  description: string
  priority: TaskPriority
  position: string
  startDate: string | null
  dueDate: string | null
  completedAt: string | null
  createdById: number | null
  createdAt: string
  updatedAt: string
  assignee: (PersonSummary & { username: string }) | null
}

export interface TaskFields {
  title: string
  description: string
  priority: TaskPriority
  startDate: string | null
  dueDate: string | null
  assigneeId: number | null
}

export const listProjects = () =>
  apiRequest<{ projects: ProjectSummary[] }>(API.projects.list())

export const createProject = (input: { name: string; description: string }) =>
  apiRequest<{ project: ProjectDetail }>(API.projects.create(), {
    method: 'POST',
    body: input,
  })

export const getProject = (projectId: string) =>
  apiRequest<{ project: ProjectDetail }>(API.projects.byId(projectId))

// Só o criador do projeto pode excluir; leva colunas, tarefas, membros,
// convites e anexos junto.
export const deleteProject = (projectId: string) =>
  apiRequest<void>(API.projects.byId(projectId), { method: 'DELETE' })

export const listColumns = (projectId: string) =>
  apiRequest<{ columns: BoardColumn[] }>(API.columns.list(projectId))

export const createColumn = (
  projectId: string,
  input: { name: string; status: ColumnStatus },
) =>
  apiRequest<{ column: BoardColumn }>(API.columns.create(projectId), {
    method: 'POST',
    body: input,
  })

export const updateColumn = (
  projectId: string,
  columnId: string,
  input: Partial<{ name: string; status: ColumnStatus }>,
) =>
  apiRequest<{ column: BoardColumn }>(API.columns.byId(projectId, columnId), {
    method: 'PATCH',
    body: input,
  })

export const moveColumn = (
  projectId: string,
  columnId: string,
  afterColumnId: string | null,
) =>
  apiRequest<{ column: BoardColumn }>(
    API.columns.position(projectId, columnId),
    { method: 'PATCH', body: { afterColumnId } },
  )

export const deleteColumn = (
  projectId: string,
  columnId: string,
  moveTo?: string,
) =>
  apiRequest<void>(API.columns.remove(projectId, columnId, moveTo), {
    method: 'DELETE',
  })

export const listTasks = (projectId: string) =>
  apiRequest<{ tasks: Task[] }>(API.tasks.list(projectId))

export const createTask = (
  projectId: string,
  input: Partial<TaskFields> & { columnId: string; title: string },
) =>
  apiRequest<{ task: Task }>(API.tasks.create(projectId), {
    method: 'POST',
    body: input,
  })

export const updateTask = (
  projectId: string,
  taskId: string,
  input: Partial<TaskFields>,
) =>
  apiRequest<{ task: Task }>(API.tasks.byId(projectId, taskId), {
    method: 'PATCH',
    body: input,
  })

export const moveTask = (
  projectId: string,
  taskId: string,
  columnId: string,
  afterTaskId: string | null,
) =>
  apiRequest<{ task: Task }>(API.tasks.position(projectId, taskId), {
    method: 'PATCH',
    body: { columnId, afterTaskId },
  })

export const deleteTask = (projectId: string, taskId: string) =>
  apiRequest<void>(API.tasks.byId(projectId, taskId), { method: 'DELETE' })

export interface Invitation {
  id: string
  email: string
  role: ProjectRole
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'REVOKED'
  expiresAt: string
  createdAt: string
}

// Envia o convite por e-mail. O convidado vira MEMBRO com as permissões padrão.
export const createInvitation = (projectId: string, email: string) =>
  apiRequest<{ invitation: Invitation }>(API.invitations.create(projectId), {
    method: 'POST',
    body: { email },
  })

export interface PublicInvitation {
  email: string
  role: ProjectRole
  status: Invitation['status']
  expiresAt: string
  project: { id: string; name: string }
  invitedBy: { name: string } | null
}

export const getInvitation = (token: string) =>
  apiRequest<{ invitation: PublicInvitation }>(API.invitations.byToken(token))

export const acceptInvitation = (token: string) =>
  apiRequest<{ projectId: string }>(API.invitations.accept(token), {
    method: 'POST',
  })

export const declineInvitation = (token: string) =>
  apiRequest<void>(API.invitations.decline(token), { method: 'POST' })

export interface ProjectInvitation extends Invitation {
  invitedBy: { id: number; name: string } | null
}

export const listInvitations = (projectId: string) =>
  apiRequest<{ invitations: ProjectInvitation[] }>(
    API.invitations.list(projectId),
  )

export const revokeInvitation = (projectId: string, invitationId: string) =>
  apiRequest<void>(API.invitations.revoke(projectId, invitationId), {
    method: 'DELETE',
  })

export const updateMember = (
  projectId: string,
  userId: number,
  input: { role?: ProjectRole; permissions?: ProjectPermission[] },
) =>
  apiRequest<void>(API.members.byId(projectId, userId), {
    method: 'PATCH',
    body: input,
  })

// Remove alguém do projeto; com o próprio id, sai do projeto.
export const removeMember = (projectId: string, userId: number) =>
  apiRequest<void>(API.members.byId(projectId, userId), {
    method: 'DELETE',
  })

export interface MyInvitation {
  id: string
  role: ProjectRole
  expiresAt: string
  createdAt: string
  project: { id: string; name: string }
  invitedBy: { name: string } | null
}

// Convites pendentes enviados para o e-mail do usuário logado.
export const listMyInvitations = () =>
  apiRequest<{ invitations: MyInvitation[] }>(API.users.myInvitations())

export const respondMyInvitation = (
  invitationId: string,
  action: 'accept' | 'decline',
) =>
  apiRequest<{ projectId: string }>(
    action === 'accept'
      ? API.users.acceptMyInvitation(invitationId)
      : API.users.declineMyInvitation(invitationId),
    { method: 'POST' },
  )
