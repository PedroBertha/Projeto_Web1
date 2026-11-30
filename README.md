Para rodar:

docker compose up -d, depois cd backend && cp .env.example .env && npm run prisma:generate && npm run db:deploy && npm run dev

Frontend (em outro terminal): cd frontend && npm install && npm run dev, e abra http://localhost:5173/login
