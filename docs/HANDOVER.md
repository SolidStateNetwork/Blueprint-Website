# Client Hosting & Handover Guide (`docs/HANDOVER.md`)

This website compiles into a **100% static output** (`dist/`) and also includes a standalone native Pure-Blood HTTP/1.1 server (`site.server.main`).

## Option A: Standard Webspace / Shared Hosting (Strato, IONOS, All-Inkl, Hetzner)

1. Run the Pure-Blood production build:
   ```sh
   blood pkg fetch
   blood run site.main
   ```
2. Upload the **contents** of `dist/` into the webroot (`public_html/`, `htdocs/`, or domain root) via SFTP/FTP.
3. Add equivalent server security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Content-Security-Policy: base-uri 'self'; object-src 'none'; frame-ancestors 'self'`), custom `/404.html`, and 1-year immutable caching for `/_blood/` and `/fonts/`.
4. Verify HTTPS and test `/`, `/impressum`, `/datenschutz`, and `/404-test`.

## Option B: Static Cloud Hosting (Cloudflare Pages, Netlify)

- **Build command:** `blood pkg fetch && blood run site.main`
- **Output directory:** `dist`
- **Headers & Caching:** `public/_headers` (`dist/_headers`) applies baseline security headers and 1-year immutable caching on `/_blood/*` and `/fonts/*`.

## Option C: Pure-Blood Docker Container (Zero External Web Server)

Build and run the multi-stage Pure-Blood container (`site-server`, non-root `65532:65532`, healthcheck at `/healthz`):

```sh
docker build -t client-website:latest .
docker run -d --name client-website -p 8080:8080 --restart unless-stopped client-website:latest
```

### Example Traefik Labels

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.client-site.rule=Host(`example.com`)"
  - "traefik.http.routers.client-site.entrypoints=websecure"
  - "traefik.http.routers.client-site.tls.certresolver=letsencrypt"
  - "traefik.http.services.client-site.loadbalancer.server.port=8080"
```

## Pre-Launch Checklist

- [ ] Real production domain and legal details updated via `blood run ssn.site.kickoff.main` and `src/data/site_data.blood`
- [ ] All placeholders replaced (`blood run ssn.site.check_launch.main` exits `0`)
- [ ] `blood check --all-errors`, `blood lint`, `blood run ssn.verify.main`, `blood test --all-reaching`, and `blood run ssn.site.ui_verify.main` pass with `0` errors
- [ ] Zero external Google Fonts or third-party tracking requests in network inspection
