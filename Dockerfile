# Multi-stage static production image (Pure Blood v0.0.26 builder -> unprivileged Nginx)
FROM ubuntu:24.04 AS builder
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    clang \
    && rm -rf /var/lib/apt/lists/*

COPY . .
RUN ./ssn bootstrap && ./ssn build

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1
