# ---------- Build stage ----------
FROM oven/bun:latest AS build
WORKDIR /app

# Install dependencies first (better layer caching)
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Copy source and build
COPY . .

# Vite inlines VITE_* variables at build time, so the backend URL must be
# provided as a build argument, e.g.:
#   docker build --build-arg VITE_API_BASE_URL=https://api.example.com -t riyder-web .
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN bun run --bun build

# ---------- Runtime stage ----------
FROM oven/bun:latest AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=build /app/dist ./dist
COPY server.js ./

USER bun
EXPOSE 3000

CMD ["bun", "server.js"]
