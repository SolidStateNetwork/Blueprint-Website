# Client Hosting & Handover Guide (`docs/HANDOVER.md`)

This website compiles into a **100% static output** (`dist/`). It requires no database, no PHP runtime, and no application server in production.

## Option A: Standard Webspace / Shared Hosting (Strato, IONOS, All-Inkl, Hetzner)

1. Run the production build:
   ```sh
   ./ssn bootstrap
   ./ssn build
   ```
2. Upload the **contents** of `dist/` into the webroot (`public_html/`, `htdocs/`, or domain root) via SFTP/FTP.
3. Place the following `.htaccess` file in the webroot (Apache 2.4+) for custom `404` routing, security headers, and immutable `/_blood/` and `/fonts/` caching:
   ```apache
   ErrorDocument 404 /404.html
   Options -Indexes

   <Files "_headers">
     Require all denied
   </Files>

   <IfModule mod_headers.c>
     Header always set X-Content-Type-Options "nosniff"
     Header always set X-Frame-Options "SAMEORIGIN"
     Header always set Referrer-Policy "strict-origin-when-cross-origin"
     Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
     Header always set Content-Security-Policy "base-uri 'self'; object-src 'none'; frame-ancestors 'self'"

     <FilesMatch "\.(?:css|js|wasm|woff2|woff|ttf|otf|avif|webp|png|jpg|jpeg|svg)$">
       Header set Cache-Control "public, max-age=31536000, immutable" "expr=%{REQUEST_URI} =~ m#^/(?:_blood|fonts)/#"
     </FilesMatch>
   </IfModule>
   ```
4. Verify HTTPS is active and test `/`, `/impressum`, `/datenschutz`, and a non-existent URL (`/404-test`).

## Option B: Static Cloud Hosting (Cloudflare Pages, Netlify)

- **Build command:** `./ssn bootstrap && ./ssn build`
- **Output directory:** `dist`
- **Headers & Caching:** `public/_headers` (`dist/_headers`) automatically applies baseline security headers (including CSP) and 1-year immutable caching on `/_blood/*` and `/fonts/*`.

## Option C: Docker / Reverse Proxy (Any Container Host)

Build and run the included hardened, unprivileged Nginx container (`port 8080`, healthcheck at `/healthz`):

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

- [ ] Real production domain updated in `src/data/site.json` and `public/robots.txt`
- [ ] All placeholders replaced in `/impressum`, `/datenschutz`, and `src/data/site.json` (`./ssn check-launch` exits `0`)
- [ ] `./ssn verify-all` and `./ssn ui-verify` pass with `0` errors and `0` WCAG 2.1 AA violations
- [ ] Zero external Google Fonts or third-party tracking requests in browser DevTools Network tab
