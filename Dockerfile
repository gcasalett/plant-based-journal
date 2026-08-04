# ==========================================
# Stage 1: Build the Vite + React Frontend
# ==========================================
FROM node:20-alpine AS frontend-builder
WORKDIR /usr/src/app

# Copy monorepo configurations and workspace package files
COPY package*.json ./
COPY apps/web/package*.json ./apps/web/

# Install frontend dependencies (using npm workspaces)
RUN npm ci --workspace=apps/web --include=dev

# Copy frontend source code
COPY apps/web/ ./apps/web/

# Build the static frontend assets
RUN npm run build --workspace=apps/web

# ==========================================
# Stage 2: Build the Express TypeScript Backend
# ==========================================
FROM node:20-alpine AS backend-builder
WORKDIR /usr/src/app

# Copy monorepo configurations and workspace package files
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/

# Install backend dependencies
RUN npm ci --workspace=apps/api --include=dev

# Copy backend source code
COPY apps/api/ ./apps/api/

# Build backend (compile TypeScript)
RUN npm run build --workspace=apps/api

# ==========================================
# Stage 3: Production runner image
# ==========================================
FROM node:20-alpine AS runner
WORKDIR /usr/src/app

# Install lightweight init system and SQLite runtime support if needed
RUN apk add --no-cache dumb-init

# Set production environment variables
ENV NODE_ENV=production
ENV PORT=5000
ENV DATABASE_URL=/data/db.sqlite
ENV STORAGE_PATH=/data/storage

# Copy monorepo configuration
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/

# Install ONLY production dependencies for backend
RUN npm ci --workspace=apps/api --omit=dev

# Copy compiled backend code and database migrations
COPY --from=backend-builder /usr/src/app/apps/api/dist ./apps/api/dist
COPY --from=backend-builder /usr/src/app/apps/api/src/db/migrations ./apps/api/dist/db/migrations

# Copy static frontend assets into backend's serve folder
COPY --from=frontend-builder /usr/src/app/apps/web/dist ./apps/api/public

# Ensure local data directory exists in container for volume mapping
RUN mkdir -p /data/storage

# Expose port
EXPOSE 5000

# Use dumb-init for proper signal handling (PID 1)
ENTRYPOINT ["/usr/bin/dumb-init", "--"]

# Start the unified Express application
CMD ["node", "apps/api/dist/index.js"]
