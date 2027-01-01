# Multi-stage 100% Pure-Blood v0.0.28 production image (zero Nginx, zero shell runtime)
FROM ubuntu:24.04 AS builder
WORKDIR /app

ENV BLOOD_VERSION=0.0.28
ENV BLOOD_SHA256=6722f48ec0407017595c0539682077132385607710f1657e3766884a6483365b

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    git \
    clang \
    lld \
    && rm -rf /var/lib/apt/lists/* \
    && curl -fsSL "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-linux-x86_64.tar.gz" -o /tmp/blood.tar.gz \
    && echo "${BLOOD_SHA256}  /tmp/blood.tar.gz" | sha256sum -c - \
    && mkdir -p /opt/blood \
    && tar -xzf /tmp/blood.tar.gz -C /opt/blood \
    && chmod -R go-w /opt/blood \
    && ln -s /opt/blood/blood /usr/local/bin/blood \
    && rm -f /tmp/blood.tar.gz

COPY workspace.blood blood-lint.json package.lock ./
COPY src ./src
COPY public ./public
COPY .agents/ssn ./.agents/ssn

RUN mkdir -p /out \
    && blood pkg fetch \
    && blood run site.main \
    && blood build site.server.main -o /out/site-server

FROM ubuntu:24.04 AS runner
WORKDIR /app

COPY --from=builder /out/site-server /app/site-server
COPY --from=builder /app/dist /app/dist
RUN chmod -R a+rX /app/dist && chmod a+rx /app/site-server

USER 65532:65532
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["/app/site-server", "--healthcheck", "http://127.0.0.1:8080/healthz"]

ENTRYPOINT ["/app/site-server", "--dir", "/app/dist", "--host", "0.0.0.0", "--port", "8080"]
