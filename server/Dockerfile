# API + собранная админ-панель.
FROM node:22-alpine AS api-deps

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine AS admin-builder

WORKDIR /admin
COPY admin-panel/package.json admin-panel/package-lock.json ./
RUN npm ci
ENV NODE_ENV=production
COPY admin-panel/ ./
RUN npm run build

FROM node:22-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
ENV UPLOAD_DIR=/app/uploads

COPY --from=api-deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY --from=admin-builder /admin/dist ./admin-panel/dist
COPY uploads ./uploads

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint.sh \
    && mkdir -p /app/uploads \
    && chown -R node:node /app

USER node
EXPOSE 3001

HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
    CMD node -e "fetch('http://127.0.0.1:3001/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
