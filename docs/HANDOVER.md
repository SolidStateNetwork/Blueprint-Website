# Client Hosting & Handover Guide (`docs/HANDOVER.md`)

This website compiles into a **100% static output** (`dist/`). It requires no database, no PHP runtime, and no Node.js server in production.

## Option A: Standard Webspace / Shared Hosting (Strato, IONOS, All-Inkl, Hetzner)

1. Run the production build:
   ```bash
   npm ci
   npm run build
   ```
2. Upload the **contents** of `dist/` into the webroot (`public_html/`, `htdocs/`, or domain root) via SFTP/FTP.
3. Point the web server's `404` error document to `/404.html`.
4. Verify HTTPS is active and test `/`, `/impressum`, `/datenschutz`, and `/404`.

## Option B: Static Cloud Hosting (Cloudflare Pages, Netlify, Vercel)

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Node version:** `22`

## Option C: Docker / Traefik (SolidStateNetwork VPS or Client Docker Host)

Build and run the included hardened, unprivileged Nginx container (`port 8080`, healthcheck at `/healthz`):

```bash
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

- [ ] Real production domain updated in `astro.config.mjs`, `src/config/site.ts`, and `public/robots.txt`
- [ ] All placeholders replaced in `/impressum`, `/datenschutz`, and `src/config/site.ts` (`npm run check:launch` exits `0`)
- [ ] `npm run verify:all` and `npm run ui:verify` pass with `0` errors and `0` WCAG 2.1 AA violations
- [ ] Zero external Google Fonts or third-party tracking requests in browser DevTools Network tab
