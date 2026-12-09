FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install
COPY . .
ENV NITRO_PRESET=node-server
RUN bun run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
COPY --from=build /app/.output ./.output
COPY pg ./pg
COPY scripts/migrate.mjs ./migrate.mjs
COPY scripts/seed.mjs ./seed.mjs
RUN npm install postgres@3 --omit=dev --no-save
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
