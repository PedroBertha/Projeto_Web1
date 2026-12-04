# Nexo: frontend

Interface do Nexo em React, TypeScript, Vite e MUI, com a paleta Cobalto nos temas claro e escuro.

## Como rodar

Com a API rodando em `http://localhost:3000` (veja o README da raiz):

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173/login`. O Vite encaminha as chamadas a `/api` para a API, então o cookie de sessão funciona sem configurar CORS. A porta 5173 é o `APP_URL` padrão do backend, usado nos links de e-mail e na volta do login com Google.

## Scripts

| Comando          | O que faz                                            |
| ---------------- | ---------------------------------------------------- |
| `npm run dev`    | Servidor de desenvolvimento                          |
| `npm run build`  | Verifica os tipos e gera `dist/`                     |
| `npm test`       | Testes com Vitest e Testing Library                  |
| `npm run lint`   | Lint com oxlint                                      |
| `npm run format` | Formata com Prettier (mesma configuração do backend) |

## Organização

```
src/
  paths/        ENDPOINTS_BACKEND: todas as rotas do backend como funções
  api/          chamadas à API (fetch) usando ENDPOINTS_BACKEND, e o ApiError
  sections/     um módulo por área, com seus componentes:
    auth/         peças comuns das telas de autenticação (moldes, ícones)
    login/  register/  confirm-email/  check-email/
    projects/     lista de projetos, novo projeto e convites recebidos
    board/        quadro Kanban (colunas, cartões, arrastar e soltar)
    task-details/ painel de detalhes da tarefa
    members/      painel de membros, convites e permissões
    invitation/   página aberta pelo link do convite
  components/   peças usadas por várias seções (logo, avatar, campo de e-mails)
  layout/       moldura das telas internas (barra lateral)
  session/      sessão do usuário logado e proteção das rotas
  theme/        cores da paleta Cobalto (tokens.ts) e o tema do MUI
```

As cores ficam em `src/theme/tokens.ts`. O tema do MUI usa variáveis CSS e guarda a escolha de claro ou escuro no navegador; sem escolha, segue o sistema.

## Telas

- Login (`/login`): e-mail ou usuário e senha, login com Google, aviso de e-mail não confirmado com reenvio do link e as mensagens de erro que voltam do Google em `/login?erro=`.
- Cadastro (`/cadastro`): nome, usuário, e-mail e senha com as mesmas regras do backend, medidor de senha e erros de e-mail ou usuário já usados no próprio campo.
- Confira seu e-mail (`/verifique-seu-email`): aberta depois do cadastro, com reenvio do link a cada minuto.
- Confirmação (`/confirmar-email?token=`): o link do e-mail abre esta tela, que confirma a conta e já deixa a pessoa logada. Se o link venceu, pede o e-mail para mandar outro.
- Em construção: esqueci a senha e projetos mostram uma página provisória.
- Depois do login, o app vai para `/`, que por enquanto leva a `/projetos`. A proteção das rotas privadas depende do `GET /api/auth/me`, que ainda retorna 501.
