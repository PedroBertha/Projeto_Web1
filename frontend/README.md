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
  api/          chamadas à API (fetch) e o erro ApiError
  components/   peças reutilizadas (logo, ícone do Google, troca de tema)
  pages/auth/   login e o molde das telas de autenticação
  theme/        cores da paleta Cobalto (tokens.ts) e o tema do MUI
```

As cores ficam em `src/theme/tokens.ts`. O tema do MUI usa variáveis CSS e guarda a escolha de claro ou escuro no navegador; sem escolha, segue o sistema.

## Telas

- Pronta: login (`/login`), com e-mail ou usuário e senha, login com Google, aviso de e-mail não confirmado com reenvio do link e as mensagens de erro que voltam do Google em `/login?erro=`.
- Em construção: cadastro, esqueci a senha e projetos mostram uma página provisória.
- Depois do login, o app vai para `/`, que por enquanto leva a `/projetos`. A proteção das rotas privadas depende do `GET /api/auth/me`, que ainda retorna 501.
