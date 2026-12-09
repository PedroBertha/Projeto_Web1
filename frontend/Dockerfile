# Frontend do Nexo: build do React com Vite, servido pelo nginx. O nginx também
# encaminha /api para a API, assim navegador e API ficam na mesma origem (como
# na Vercel) e o cookie de sessão funciona.
FROM node:24-slim AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
