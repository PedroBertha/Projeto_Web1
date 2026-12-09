# API do Nexo (Express + Prisma). Usada pelo docker-compose.yml da raiz.
FROM node:24-slim

WORKDIR /app

COPY package.json package-lock.json ./
# Inclui as dependências de desenvolvimento: o tsx roda o script de dados de
# exemplo (scripts/seed-demo.ts).
RUN npm ci

COPY . .

# O prisma generate só lê o schema; a URL abaixo não é usada para conectar.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npx prisma generate \
  && npm run build

ENV NODE_ENV=production
EXPOSE 3000

# Ao iniciar: aplica as migrações (cria as tabelas), carrega os dados de exemplo
# se SEED_DEMO=true e sobe a API.
CMD ["sh", "-c", "npx prisma migrate deploy && if [ \"$SEED_DEMO\" = \"true\" ]; then npm run db:seed-demo; fi && node dist/server.js"]
