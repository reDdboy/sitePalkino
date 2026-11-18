# Сайт (Next.js) для локального Docker.
# Для локальной разработки используется target `dev` с hot reload.
FROM node:22-alpine AS deps

RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS dev

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=development

COPY . .

EXPOSE 3000

# -H 0.0.0.0 нужен, чтобы dev-сервер был доступен с хоста
CMD ["npm", "run", "dev:web", "--", "-H", "0.0.0.0"]
