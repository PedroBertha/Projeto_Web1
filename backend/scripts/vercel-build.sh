#!/bin/sh
# Build do backend na Vercel: gera o cliente do Prisma e, só no deploy de
# produção, aplica as migrações pendentes no banco.
set -e

npx prisma generate

if [ "$VERCEL_ENV" = "production" ]; then
  npx prisma migrate deploy
else
  echo "Deploy de preview: as migrações só rodam no deploy de produção."
fi
