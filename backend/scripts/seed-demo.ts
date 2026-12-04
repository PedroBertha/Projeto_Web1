// Cria contas e projetos de demonstração no banco local, para ver o quadro
// com dados sem precisar cadastrar ninguém. Rode com: npm run db:seed-demo
// Pode rodar de novo: apaga e recria apenas os dados de demonstração.
//
// Contas (todas com a senha abaixo; os e-mails .test não recebem mensagens):
//   demo@nexo.test (usuário "demo"), ana@nexo.test, bruno@nexo.test
import argon2 from 'argon2'
import { generateNKeysBetween } from 'fractional-indexing'
import { disconnectDatabase, prisma } from '../src/database/prisma.js'
import type { TaskPriority } from '../src/generated/prisma/enums.js'
import { ALL_PERMISSIONS } from '../src/modules/projects/project-access.js'

const PASSWORD = 'nexo-demo-123'
const USERS = [
  { name: 'Demo Nexo', username: 'demo', email: 'demo@nexo.test' },
  { name: 'Ana Souza', username: 'ana', email: 'ana@nexo.test' },
  { name: 'Bruno Lima', username: 'bruno', email: 'bruno@nexo.test' },
]

type SeedTask = [
  title: string,
  priority: TaskPriority,
  due: string | null,
  assignee: number | null,
]

const PROJECTS: {
  name: string
  description: string
  owner: number
  columns: {
    name: string
    status: 'TODO' | 'IN_PROGRESS' | 'DONE'
    tasks: SeedTask[]
  }[]
}[] = [
  {
    name: 'Trabalho final de Web 1',
    description: 'Sistema de gestão de projetos com quadro Kanban.',
    owner: 0,
    columns: [
      {
        name: 'A fazer',
        status: 'TODO',
        tasks: [
          ['Tela de membros e permissões', 'HIGH', '2026-12-12', 0],
          ['Página de aceitar convite', 'MEDIUM', '2026-12-15', 1],
          ['Escrever o README de instalação', 'LOW', null, null],
        ],
      },
      {
        name: 'Em andamento',
        status: 'IN_PROGRESS',
        tasks: [
          ['Quadro Kanban com arrastar e soltar', 'URGENT', '2026-12-06', 0],
          ['Rotas de tarefas no backend', 'HIGH', '2026-12-05', 2],
        ],
      },
      {
        name: 'Revisão',
        status: 'IN_PROGRESS',
        tasks: [['Tela de login e cadastro', 'MEDIUM', '2026-12-01', 1]],
      },
      {
        name: 'Concluído',
        status: 'DONE',
        tasks: [
          ['Modelagem do banco de dados', 'HIGH', '2026-11-26', 0],
          ['PostgreSQL no Docker', 'MEDIUM', null, 2],
        ],
      },
    ],
  },
  {
    name: 'Apresentação do semestre',
    description: 'Slides e roteiro da apresentação para a banca.',
    owner: 1,
    columns: [
      {
        name: 'A fazer',
        status: 'TODO',
        tasks: [
          ['Roteiro da demonstração', 'HIGH', '2026-12-18', 0],
          ['Slides de arquitetura', 'MEDIUM', '2026-12-17', 1],
        ],
      },
      { name: 'Em andamento', status: 'IN_PROGRESS', tasks: [] },
      {
        name: 'Concluído',
        status: 'DONE',
        tasks: [['Escolher a data', 'LOW', null, 1]],
      },
    ],
  },
  {
    name: 'Estudos para a prova',
    description: '',
    owner: 0,
    columns: [
      { name: 'A fazer', status: 'TODO', tasks: [] },
      { name: 'Em andamento', status: 'IN_PROGRESS', tasks: [] },
      { name: 'Concluído', status: 'DONE', tasks: [] },
    ],
  },
]

const emails = USERS.map((u) => u.email)
const old = await prisma.user.findMany({
  where: { email: { in: emails } },
  select: { id: true },
})
const oldIds = old.map((u) => u.id)
await prisma.project.deleteMany({ where: { createdById: { in: oldIds } } })
await prisma.user.deleteMany({ where: { id: { in: oldIds } } })

const passwordHash = await argon2.hash(PASSWORD, { type: argon2.argon2id })
const users = []

for (const user of USERS) {
  users.push(
    await prisma.user.create({
      data: { ...user, passwordHash, emailVerifiedAt: new Date() },
    }),
  )
}

for (const seed of PROJECTS) {
  const owner = users[seed.owner]!
  const columnKeys = generateNKeysBetween(null, null, seed.columns.length)
  const project = await prisma.project.create({
    data: {
      name: seed.name,
      description: seed.description,
      createdById: owner.id,
      members: {
        create: users.map((u) => ({
          userId: u.id,
          role: u.id === owner.id ? 'ADMIN' : 'MEMBER',
          ...(u.id === owner.id ? { permissions: ALL_PERMISSIONS } : {}),
        })),
      },
    },
  })

  for (const [ci, column] of seed.columns.entries()) {
    const created = await prisma.boardColumn.create({
      data: {
        projectId: project.id,
        name: column.name,
        status: column.status,
        position: columnKeys[ci]!,
      },
    })
    const taskKeys = generateNKeysBetween(null, null, column.tasks.length)

    for (const [
      ti,
      [title, priority, due, assignee],
    ] of column.tasks.entries()) {
      await prisma.task.create({
        data: {
          projectId: project.id,
          columnId: created.id,
          title,
          priority,
          position: taskKeys[ti]!,
          dueDate: due ? new Date(`${due}T00:00:00.000Z`) : null,
          assigneeId: assignee === null ? null : users[assignee]!.id,
          createdById: owner.id,
          completedAt: column.status === 'DONE' ? new Date() : null,
        },
      })
    }
  }
}

console.info(
  `Dados de demonstração criados. Entre com demo@nexo.test / ${PASSWORD}`,
)
await disconnectDatabase()
