# ═══════════════════════════════════════════
# ft_transcendence Backend - Multi-Stage Build
# ═══════════════════════════════════════════

# --- Stage 1: Dependencies ---
FROM node:20-alpine AS deps
RUN apk add --no-cache python3 make g++

WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install

# --- Stage 2: Build ---
FROM node:20-alpine AS build
WORKDIR /usr/src/app
COPY --from=deps /usr/src/app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /usr/src/app

ENV NODE_ENV=production
RUN addgroup -g 1001 -S appgroup && \
    adduser -S appuser -u 1001 -G appgroup

COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=build /usr/src/app/dist ./dist

COPY uploads ./uploads
RUN chown -R appuser:appgroup uploads

USER appuser

EXPOSE 3000

CMD ["node", "dist/main.js"]