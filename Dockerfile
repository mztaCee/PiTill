
# Tillora API backend for Fly.io.
FROM node:24-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/

RUN npm ci -w backend --include-workspace-root=false

COPY shared shared
COPY backend backend

RUN npm run build -w backend && npm prune --omit=dev -w backend

FROM node:24-slim

WORKDIR /app

ENV NODE_ENV=production PORT=3000 DATA_FILE=/data/tillora-payments.json

COPY --from=build /app/node_modules node_modules
COPY --from=build /app/backend/package.json backend/
COPY --from=build /app/backend/dist backend/dist

EXPOSE 3000

CMD ["node", "backend/dist/server.js"]
