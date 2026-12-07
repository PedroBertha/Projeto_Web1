// Todas as rotas do backend em um só lugar. Cada rota é uma função que monta
// a URL com os parâmetros, assim nenhum outro arquivo escreve "/api/..." à mão.
// Os caminhos são relativos: no desenvolvimento o Vite encaminha /api para o
// backend e no deploy o mesmo domínio atende as duas camadas.

const API = '/api'

const seg = (value: string | number) => encodeURIComponent(String(value))

const project = (projectId: string) => `${API}/projects/${seg(projectId)}`

export const ENDPOINTS_BACKEND = {
  health: () => `${API}/health`,

  auth: {
    register: () => `${API}/auth/register`,
    confirmEmail: () => `${API}/auth/confirm-email`,
    resendConfirmation: () => `${API}/auth/resend-confirmation`,
    forgotPassword: () => `${API}/auth/forgot-password`,
    resetPassword: () => `${API}/auth/reset-password`,
    login: () => `${API}/auth/login`,
    logout: () => `${API}/auth/logout`,
    me: () => `${API}/auth/me`,
    // Link aberto pelo navegador (não é chamada fetch).
    google: () => `${API}/auth/google`,
  },

  users: {
    me: () => `${API}/users/me`,
    myPassword: () => `${API}/users/me/password`,
    // Envio (POST, multipart) e remoção (DELETE) da foto de perfil.
    myAvatar: () => `${API}/users/me/avatar`,
    myInvitations: () => `${API}/users/me/invitations`,
    acceptMyInvitation: (invitationId: string) =>
      `${API}/users/me/invitations/${seg(invitationId)}/accept`,
    declineMyInvitation: (invitationId: string) =>
      `${API}/users/me/invitations/${seg(invitationId)}/decline`,
    byId: (userId: number) => `${API}/users/${seg(userId)}`,
    byUsername: (username: string) => `${API}/users/username/${seg(username)}`,
  },

  projects: {
    list: () => `${API}/projects`,
    create: () => `${API}/projects`,
    byId: (projectId: string) => project(projectId),
  },

  columns: {
    list: (projectId: string) => `${project(projectId)}/columns`,
    create: (projectId: string) => `${project(projectId)}/columns`,
    byId: (projectId: string, columnId: string) =>
      `${project(projectId)}/columns/${seg(columnId)}`,
    position: (projectId: string, columnId: string) =>
      `${project(projectId)}/columns/${seg(columnId)}/position`,
    // Excluir coluna com tarefas exige o destino delas (?moveTo=).
    remove: (projectId: string, columnId: string, moveTo?: string) =>
      `${project(projectId)}/columns/${seg(columnId)}${
        moveTo ? `?moveTo=${seg(moveTo)}` : ''
      }`,
  },

  tasks: {
    list: (projectId: string) => `${project(projectId)}/tasks`,
    create: (projectId: string) => `${project(projectId)}/tasks`,
    byId: (projectId: string, taskId: string) =>
      `${project(projectId)}/tasks/${seg(taskId)}`,
    position: (projectId: string, taskId: string) =>
      `${project(projectId)}/tasks/${seg(taskId)}/position`,
  },

  attachments: {
    list: (projectId: string, taskId: string) =>
      `${project(projectId)}/tasks/${seg(taskId)}/attachments`,
    // POST multipart com o arquivo no campo "file".
    upload: (projectId: string, taskId: string) =>
      `${project(projectId)}/tasks/${seg(taskId)}/attachments`,
    // Link aberto pelo navegador (download ou visualização de imagem).
    download: (projectId: string, taskId: string, attachmentId: string) =>
      `${project(projectId)}/tasks/${seg(taskId)}/attachments/${seg(attachmentId)}/download`,
    // PATCH com { description }.
    update: (projectId: string, taskId: string, attachmentId: string) =>
      `${project(projectId)}/tasks/${seg(taskId)}/attachments/${seg(attachmentId)}`,
    remove: (projectId: string, taskId: string, attachmentId: string) =>
      `${project(projectId)}/tasks/${seg(taskId)}/attachments/${seg(attachmentId)}`,
  },

  members: {
    byId: (projectId: string, userId: number) =>
      `${project(projectId)}/members/${seg(userId)}`,
  },

  invitations: {
    // Gestão pelo administrador do projeto.
    list: (projectId: string) => `${project(projectId)}/invitations`,
    create: (projectId: string) => `${project(projectId)}/invitations`,
    revoke: (projectId: string, invitationId: string) =>
      `${project(projectId)}/invitations/${seg(invitationId)}`,
    // Resposta pelo link do e-mail.
    byToken: (token: string) => `${API}/invitations/${seg(token)}`,
    accept: (token: string) => `${API}/invitations/${seg(token)}/accept`,
    decline: (token: string) => `${API}/invitations/${seg(token)}/decline`,
  },
} as const
