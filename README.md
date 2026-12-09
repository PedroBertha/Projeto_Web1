# Nexo

Gerenciador de projetos e tarefas com quadro Kanban, feito para a disciplina **Desenvolvimento Web 1** (avaliação A2).

Cada pessoa tem a própria conta, cria projetos ou entra em projetos de outras pessoas por convite. Quem cria o projeto é ADMIN e define o papel e as permissões de cada participante. Dentro do projeto há colunas personalizáveis e tarefas com prioridade, prazo, responsável e anexos.

**Aplicação no ar (HTTPS):** https://nexo-ashen-delta.vercel.app

## Sumário

- [Tecnologias](#tecnologias)
- [Como rodar](#como-rodar)
- [Arquitetura](#arquitetura)
- [API REST](#api-rest)
- [Códigos de status](#códigos-de-status)
- [Autenticação e segurança](#autenticação-e-segurança)
- [Banco de dados](#banco-de-dados)
- [Testes](#testes)
- [Deploy](#deploy)
- [Decisões do projeto](#decisões-do-projeto)

## Tecnologias

| Camada       | Tecnologias                                                                         |
| ------------ | ----------------------------------------------------------------------------------- |
| Frontend     | React 19, TypeScript, Vite, Material UI, React Router, `fetch`                      |
| Backend      | Node.js 24, Express 5, TypeScript, Zod (validação), express-session                 |
| Banco        | PostgreSQL 17, Prisma 7 (migrações SQL versionadas)                                 |
| Autenticação | Sessão com cookie (`sid`), senhas com Argon2id, login com Google (OAuth 2.0 + PKCE) |
| Infra        | Docker Compose (local), Vercel + Neon (produção, HTTPS)                             |
| Qualidade    | Vitest, Supertest, Testing Library, ESLint/oxlint, Prettier                         |

## Como rodar

### Opção 1: tudo com Docker (um comando)

Pré-requisito: Docker com Docker Compose.

```bash
docker compose up --build
```

Abra **http://localhost:8080**. O Compose sobe três contêineres:

| Serviço | O que faz                                                                                       |
| ------- | ----------------------------------------------------------------------------------------------- |
| `db`    | PostgreSQL 17, dados no volume `postgres-data`                                                  |
| `api`   | API Express. Ao iniciar, aplica as migrações (cria as tabelas) e carrega os dados de exemplo    |
| `web`   | nginx com o frontend já compilado; encaminha `/api` para a API (mesma origem, como em produção) |

Contas de exemplo (senha `nexo-demo-123`): `demo@nexo.test`, `ana@nexo.test` e `bruno@nexo.test`.

Sem SMTP configurado, os e-mails (confirmação de cadastro, convites, nova senha) aparecem no log da API: `docker compose logs -f api`. Para parar: `docker compose down` (com `-v` apaga também os dados).

### Opção 2: desenvolvimento com Node.js

Pré-requisitos: Node.js 24 (`.nvmrc`) e Docker só para o banco (ou um PostgreSQL próprio).

```bash
docker compose up -d db               # só o PostgreSQL

cd backend
npm ci
cp .env.example .env
npm run prisma:generate               # gera o cliente Prisma
npm run db:deploy                     # cria as tabelas (migrações)
npm run db:seed-demo                  # dados de exemplo
npm run dev                           # API em http://localhost:3000
```

Em outro terminal:

```bash
cd frontend
npm ci
npm run dev                           # http://localhost:5173
```

O Vite encaminha `/api` para `localhost:3000`, então o navegador fala com uma única origem.

### Variáveis de ambiente do backend

Todas estão comentadas em [`backend/.env.example`](backend/.env.example) e são validadas com Zod ao iniciar ([`backend/src/config/env.ts`](backend/src/config/env.ts)).

| Variável                                   | Uso                                                              |
| ------------------------------------------ | ---------------------------------------------------------------- |
| `DATABASE_URL`                             | Conexão PostgreSQL (obrigatória)                                 |
| `SESSION_SECRET`                           | Assina o cookie de sessão; 32+ caracteres em produção            |
| `APP_URL`                                  | Endereço do frontend, usado nos links dos e-mails                |
| `COOKIE_SECURE`                            | Força o atributo `Secure` do cookie (padrão: ligado em produção) |
| `SMTP_*`, `MAIL_FROM`                      | Envio real de e-mail (opcional)                                  |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login com Google (opcional)                                      |

## Arquitetura

```
Navegador (React)  ──fetch /api/...──▶  Express (rotas → validação → controller → service)  ──Prisma──▶  PostgreSQL
       ▲                                                   │
       └──────────────── JSON + status HTTP ◀──────────────┘
```

Frontend e API ficam na mesma origem (Vercel em produção, nginx no Docker, proxy do Vite em desenvolvimento). Por isso o cookie de sessão é enviado automaticamente e não há CORS.

### Caminho de uma ação: criar uma tarefa

1. **Clique** em "Adicionar tarefa" no quadro: [`frontend/src/sections/board/BoardPage.tsx`](frontend/src/sections/board/BoardPage.tsx).
2. **fetch**: `createTask` em [`frontend/src/api/projects.ts`](frontend/src/api/projects.ts) chama `apiRequest` em [`frontend/src/api/client.ts`](frontend/src/api/client.ts), que faz `POST /api/projects/:projectId/tasks` com corpo JSON e o cookie da sessão.
3. **Rota**: [`backend/src/modules/tasks/tasks.routes.ts`](backend/src/modules/tasks/tasks.routes.ts) passa por `requireAuth` (sem sessão: **401**) e por `validateRequest`.
4. **Validação**: o schema Zod em [`tasks.schemas.ts`](backend/src/modules/tasks/tasks.schemas.ts) confere título, prioridade, datas e IDs. Dados inválidos viram **400** com o campo que falhou ([`validation.middleware.ts`](backend/src/middlewares/validation.middleware.ts)).
5. **Regra de negócio**: [`tasks.service.ts`](backend/src/modules/tasks/tasks.service.ts) confere se a pessoa é membro com permissão (**403**), se o projeto e a coluna existem (**404**) e se o responsável é membro (**409**).
6. **Banco**: o Prisma grava em `tasks` ([`backend/prisma/schema.prisma`](backend/prisma/schema.prisma)).
7. **Resposta**: **201** com `{ task }`. Qualquer erro sai no formato `{ "error": { "code", "message" } }` pelo [`error-handler.middleware.ts`](backend/src/middlewares/error-handler.middleware.ts); erro inesperado vira **500**.
8. **DOM**: o React atualiza o quadro com a tarefa nova. Se a resposta for erro, `apiRequest` lança `ApiError` e a tela mostra a `message` da API em um alerta.

### Organização do código

```
backend/
  prisma/schema.prisma, prisma/migrations/   modelo e SQL de criação das tabelas
  scripts/seed-demo.ts                       dados de exemplo
  src/app.ts                                 monta o Express (middlewares e rotas)
  src/modules/<módulo>/                      routes, schemas (Zod), controller, service
  src/middlewares/                           auth (401), validação (400), erros, upload
  tests/                                     testes unitários e de integração
frontend/
  src/api/                                   chamadas fetch para a API
  src/sections/                              telas (login, cadastro, projetos, quadro...)
  src/components/                            componentes reutilizáveis
```

## API REST

Base: `/api`. Corpo e respostas em JSON. "Sessão" indica que a rota exige login (sem cookie válido: **401**).

### Autenticação (`/api/auth`)

| Método | Rota                                    | Sessão | Sucesso | Descrição                                                            |
| ------ | --------------------------------------- | ------ | ------- | -------------------------------------------------------------------- |
| POST   | `/auth/register`                        |        | 201     | Cadastro (nome, usuário, e-mail, senha); envia e-mail de confirmação |
| POST   | `/auth/confirm-email`                   |        | 200     | Confirma o e-mail com o token e abre a sessão                        |
| POST   | `/auth/resend-confirmation`             |        | 202     | Reenvia o e-mail de confirmação                                      |
| POST   | `/auth/login`                           |        | 200     | Login com e-mail ou usuário + senha; cria o cookie `sid`             |
| POST   | `/auth/logout`                          |        | 204     | Encerra a sessão e apaga o cookie                                    |
| GET    | `/auth/me`                              | sim    | 200     | Usuário logado                                                       |
| POST   | `/auth/forgot-password`                 |        | 202     | Envia link para nova senha                                           |
| POST   | `/auth/reset-password`                  |        | 200     | Define nova senha com o token                                        |
| GET    | `/auth/google`, `/auth/google/callback` |        | 302     | Login com Google                                                     |

### Projetos, colunas e tarefas

| Método | Rota                                              | Sessão | Sucesso | Descrição                                       |
| ------ | ------------------------------------------------- | ------ | ------- | ----------------------------------------------- |
| GET    | `/projects`                                       | sim    | 200     | Projetos de que participo                       |
| POST   | `/projects`                                       | sim    | 201     | Cria projeto (quem cria vira ADMIN)             |
| GET    | `/projects/:projectId`                            | sim    | 200     | Detalhe com membros                             |
| PATCH  | `/projects/:projectId`                            | sim    | 200     | Edita nome/descrição                            |
| DELETE | `/projects/:projectId`                            | sim    | 204     | Exclui o projeto                                |
| GET    | `/projects/:projectId/columns`                    | sim    | 200     | Colunas do quadro                               |
| POST   | `/projects/:projectId/columns`                    | sim    | 201     | Cria coluna                                     |
| PATCH  | `/projects/:projectId/columns/:columnId`          | sim    | 200     | Renomeia / muda status                          |
| PATCH  | `/projects/:projectId/columns/:columnId/position` | sim    | 200     | Reordena                                        |
| DELETE | `/projects/:projectId/columns/:columnId`          | sim    | 204     | Exclui (ou move as tarefas com `?moveTo=`)      |
| GET    | `/projects/:projectId/tasks`                      | sim    | 200     | Tarefas (filtros `columnId`, `assigneeId`)      |
| POST   | `/projects/:projectId/tasks`                      | sim    | 201     | Cria tarefa                                     |
| GET    | `/projects/:projectId/tasks/:taskId`              | sim    | 200     | Detalhe                                         |
| PATCH  | `/projects/:projectId/tasks/:taskId`              | sim    | 200     | Edita título, prioridade, prazo, responsável... |
| PATCH  | `/projects/:projectId/tasks/:taskId/position`     | sim    | 200     | Move entre colunas (arrastar e soltar)          |
| DELETE | `/projects/:projectId/tasks/:taskId`              | sim    | 204     | Exclui                                          |

### Anexos, membros e convites

| Método         | Rota                                             | Sessão | Sucesso   | Descrição                                            |
| -------------- | ------------------------------------------------ | ------ | --------- | ---------------------------------------------------- |
| GET / POST     | `/projects/:p/tasks/:t/attachments`              | sim    | 200 / 201 | Lista / envia anexo (multipart, até 4 MB)            |
| GET            | `/projects/:p/tasks/:t/attachments/:id/download` | sim    | 200       | Baixa o arquivo                                      |
| PATCH / DELETE | `/projects/:p/tasks/:t/attachments/:id`          | sim    | 200 / 204 | Edita descrição / exclui                             |
| PATCH / DELETE | `/projects/:p/members/:userId`                   | sim    | 204       | Muda papel e permissões / remove membro              |
| GET / POST     | `/projects/:p/invitations`                       | sim    | 200 / 201 | Lista / envia convite por e-mail (só ADMIN)          |
| DELETE         | `/projects/:p/invitations/:invitationId`         | sim    | 204       | Cancela convite                                      |
| GET            | `/invitations/:token`                            |        | 200       | Dados do convite do link                             |
| POST           | `/invitations/:token/accept`                     | sim    | 200       | Aceita (precisa estar logado com o e-mail convidado) |
| POST           | `/invitations/:token/decline`                    |        | 204       | Recusa                                               |

### Perfil (`/api/users`)

| Método        | Rota                                            | Sessão | Sucesso | Descrição                        |
| ------------- | ----------------------------------------------- | ------ | ------- | -------------------------------- |
| GET / PATCH   | `/users/me`                                     | sim    | 200     | Meu perfil / edita nome, usuário |
| PATCH         | `/users/me/password`                            | sim    | 204     | Troca a senha                    |
| POST / DELETE | `/users/me/avatar`                              | sim    | 200     | Envia / remove foto de perfil    |
| GET           | `/users/me/invitations`                         | sim    | 200     | Convites recebidos               |
| POST          | `/users/me/invitations/:id/accept` e `/decline` | sim    | 200     | Responde convite pelo app        |
| GET           | `/users/avatars/:fileId`                        |        | 200     | Imagem da foto de perfil         |

### Exemplos com curl

```bash
# Sem sessão: 401
curl -i https://nexo-ashen-delta.vercel.app/api/projects

# Login: 200 e cabeçalho Set-Cookie: sid=...; HttpOnly; Secure; SameSite=Lax
curl -i -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"login":"demo@nexo.test","password":"nexo-demo-123"}' \
  http://localhost:8080/api/auth/login

# Dado inválido: 400 dizendo o campo
curl -i -b cookies.txt -H 'Content-Type: application/json' -d '{"name":""}' \
  http://localhost:8080/api/projects
# {"error":{"code":"VALIDATION_ERROR","message":"O campo \"nome\" não pode ficar vazio.",
#   "details":[{"field":"name","message":"O campo \"nome\" não pode ficar vazio."}]}}
```

## Códigos de status

| Código                    | Quando                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 200 OK                    | Leitura ou edição bem-sucedida, login                                                                               |
| 201 Created               | Cadastro, projeto, coluna, tarefa, anexo ou convite criado                                                          |
| 202 Accepted              | Pedidos que enviam e-mail (reenviar confirmação, esqueci a senha)                                                   |
| 204 No Content            | Exclusões e logout                                                                                                  |
| 400 Bad Request           | Validação (Zod) com `details` por campo, JSON malformado, senha atual errada                                        |
| 401 Unauthorized          | Rota protegida sem sessão; login ou senha incorretos                                                                |
| 403 Forbidden             | Logado, mas sem permissão no projeto; e-mail ainda não confirmado                                                   |
| 404 Not Found             | Projeto, coluna, tarefa, convite ou rota inexistente (ou de projeto de que não participo)                           |
| 409 Conflict              | E-mail ou usuário já cadastrado, pessoa já é membro, coluna com tarefas, responsável que não é membro, último ADMIN |
| 413 Payload Too Large     | Arquivo ou corpo acima do limite                                                                                    |
| 500 Internal Server Error | Erro inesperado (o detalhe vai só para o log do servidor)                                                           |

Todos os erros seguem `{ "error": { "code": "CODIGO", "message": "texto para a pessoa" } }`. O frontend mostra a `message`.

## Autenticação e segurança

- **Mecanismo:** sessão no servidor com cookie. No login o servidor cria uma sessão na tabela `sessions` (connect-pg-simple) e devolve `Set-Cookie: sid=...`. O navegador envia o cookie a cada requisição; o middleware [`requireAuth`](backend/src/middlewares/auth.middleware.ts) responde **401** quando não há sessão.
- **Cookie:** `HttpOnly` (JavaScript não lê), `SameSite=Lax` (não vai em POST de outros sites) e `Secure` em produção (só trafega por HTTPS). Validade de 7 dias, renovada a cada uso ([`backend/src/config/session.ts`](backend/src/config/session.ts)).
- **Senhas:** hash **Argon2id** com sal aleatório; o banco guarda só `password_hash`. Login errado responde a mesma mensagem para e-mail inexistente e senha errada.
- **Confirmação de e-mail e tokens:** tokens aleatórios de 32 bytes; o banco guarda só o SHA-256, com validade e uso único.
- **Google:** OAuth 2.0 com `state` e PKCE, sem biblioteca externa ([`google.client.ts`](backend/src/modules/auth/google.client.ts)).
- **HTTPS:** em produção a Vercel termina o TLS com certificado válido; a API confia no `X-Forwarded-Proto` (`trust proxy`) para marcar o cookie como `Secure`. No Docker local a aplicação roda em `http://localhost`, por isso `COOKIE_SECURE=false` lá.
- **Outros:** `helmet` (cabeçalhos de segurança), limite de 100 KB no JSON, mensagens de validação que nunca repetem o valor recebido (podia ser uma senha), permissões verificadas no servidor.

## Banco de dados

PostgreSQL com Prisma. As tabelas são criadas pelas migrações SQL versionadas em [`backend/prisma/migrations`](backend/prisma/migrations) (`npm run db:deploy`; no Docker isso roda sozinho).

| Tabela                        | Conteúdo                                                                |
| ----------------------------- | ----------------------------------------------------------------------- |
| `users`                       | Contas (e-mail e usuário únicos, hash da senha, Google ID, foto)        |
| `sessions`                    | Sessões de login                                                        |
| `user_tokens`                 | Tokens de confirmação de e-mail e nova senha (hash)                     |
| `projects`                    | Projetos                                                                |
| `project_members`             | Participação: papel (ADMIN/MEMBER) e permissões individuais por projeto |
| `invitations`                 | Convites por e-mail (token em hash, status, papel oferecido)            |
| `board_columns`               | Colunas do Kanban com ordem                                             |
| `tasks`                       | Tarefas: prioridade, datas, responsável, posição na coluna              |
| `attachments`, `stored_files` | Anexos e fotos de perfil (bytes no PostgreSQL)                          |

**Dados de exemplo:** [`backend/scripts/seed-demo.ts`](backend/scripts/seed-demo.ts) (`npm run db:seed-demo`) cria três contas já confirmadas, projetos com membros e permissões diferentes, colunas e tarefas. Pode rodar de novo: recria apenas os dados de demonstração.

## Testes

```bash
cd backend && npm test      # 476 testes: validação, status de cada rota, autenticação, convites, anexos
cd frontend && npm test     # 62 testes de telas e componentes
```

Os testes do backend usam o app real com repositórios em memória (Supertest), sem precisar de banco. Também rodam `npm run lint`, `npm run typecheck` e `npm run format:check` em cada pasta.

## Deploy

Produção na **Vercel** com Vercel Services ([`vercel.json`](vercel.json)): o serviço `web` serve o build do Vite e o serviço `api` roda o Express como função ([`backend/src/index.ts`](backend/src/index.ts)). O banco é **Neon** (PostgreSQL gerenciado, região São Paulo); as migrações rodam no build de produção ([`backend/scripts/vercel-build.sh`](backend/scripts/vercel-build.sh)). E-mails saem pelo Gmail (SMTP com senha de app). Segredos ficam nas variáveis de ambiente da Vercel, nunca no repositório.

## Decisões do projeto

- **Sessão com cookie em vez de JWT:** logout invalida a sessão no servidor na hora, e o cookie `HttpOnly` não fica exposto ao JavaScript.
- **Frontend e API na mesma origem:** sem CORS e com `SameSite=Lax` funcionando igual em desenvolvimento, Docker e produção.
- **Zod no servidor:** o mesmo schema valida e tipa o dado. O frontend pode conferir campos para ajudar a pessoa, mas quem garante a regra é o servidor.
- **401 antes de 400:** nas rotas protegidas o `requireAuth` vem antes da validação, para quem não está logado não descobrir nada sobre o formato da API.
- **Argon2id:** algoritmo recomendado pela OWASP para senhas.
- **Permissões por projeto:** a conta não tem papel global; o papel e as permissões ficam em `project_members`, então a mesma pessoa pode ser ADMIN em um projeto e MEMBER com permissões limitadas em outro.
- **Confirmação de e-mail obrigatória:** só entra quem confirmou o e-mail (ou entrou pelo Google, que já confirma).
- **Posição das tarefas com fractional indexing:** mover uma tarefa altera só a linha dela, sem renumerar a coluna.
- **Arquivos no PostgreSQL:** a API roda serverless na Vercel, sem disco persistente.
- **Organização por módulo** (routes → schemas → controller → service): cada camada tem uma responsabilidade e o `createApp` recebe as dependências, o que permite testar com repositórios em memória.
