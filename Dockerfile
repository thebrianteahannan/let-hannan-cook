FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS=--experimental-sqlite
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS=--experimental-sqlite
ENV PORT=8080
ENV HOSTNAME=0.0.0.0
ENV HOST_PIN=23
ENV DATABASE_PATH=/app/data/app.db
ENV MIGRATIONS_DIR=/app/pack/migrations
ENV SEED_DIR=/app/pack/seed
ENV OLLAMA_HOST=http://host.docker.internal:11434
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs
COPY --from=builder /app/public ./public
COPY --from=builder /app/data/migrations ./pack/migrations
COPY --from=builder /app/data/seed ./pack/seed
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
RUN mkdir -p /app/data && chown -R nextjs:nextjs /app /app/data
USER nextjs
EXPOSE 8080
CMD ["node", "server.js"]
