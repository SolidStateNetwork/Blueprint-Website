# M3 renderer cutover and rollback plan

Status: **not approved**. `site.main` still uses the existing `pkg/html` renderer. This document defines the evidence required before changing that entry point; it is not permission to switch, merge, or deploy.

## 1. Cutover prerequisites

The cutover owner must attach evidence for every row to the cutover pull request. A successful isolated-pilot run does not substitute for a post-switch run of the same gates against the active `site.main`.

| Gate | Required evidence | Pass condition |
| --- | --- | --- |
| Dependency and build | `blood pkg fetch`; unchanged generated `package.lock`; `blood check --all-errors`; `blood lint`; `blood run site.main` | Pinned `blood-web` resolves reproducibly in the root workspace; root build writes `dist/` without editing the lockfile; no type or lint errors. |
| Route and document parity | CI semantic comparison of active build against the accepted pilot for `/`, `/404.html`, `/impressum/index.html`, `/datenschutz/index.html` | Metadata, title, body structure/text, and JSON-LD match; missing-route HTTP status is 404; route canonicals, robots directives, and sitemap behavior are verified. |
| Optional components and consent | Existing CI form, media, and consent probes | Form register/validation/escaping checks pass; media semantics, 390px/1440px geometry, and reduced-motion fallback pass; both consent renderers start closed with zero provider requests and pass keyboard activation, exactly-one-request, named-frame and sandbox checks. No real provider is contacted. |
| Static artifact contract | Inspect generated `dist/` and run static-host contract checks | Four routes, `/404.html`, `robots.txt`, `sitemap.xml`, favicon, local fonts, and one content-hashed stylesheet are present; no default executable JS or WASM; repeated builds are byte-identical; headers match the current contract. |
| Native server | Build `site.server.main` and probe loopback routes/assets | `/`, `/404.html`, `/impressum`, `/datenschutz`, hashed CSS, and local fonts return expected success statuses; an unknown route returns 404. |
| Delivery | GitHub Actions Docker delivery check for the root `dist/` | Image starts healthy; route bodies and status codes match the build; CSS and fonts have correct MIME types and immutable caching; unversioned CSS does not receive immutable caching. |
| Repository gates | Run every verification gate in `AGENTS.md` on the exact cutover commit | All listed Blood, governance, security, UX, test, and browser gates pass on native Linux CI. Record the run URL and commit SHA. |
| Rollback readiness | Complete the dry-run below and record the rehearsal commit/run | Reverting only the cutover commit restores the prior active renderer and prior output contract; all root gates pass again. Keep the old renderer and required dependencies until this evidence exists. |
| Hosting/deployment | Identify the target host and its artifact promotion/revert operation | The deployment-specific rollback command/operator and previous known-good artifact are recorded. Until a host is selected and this row is complete, production deployment is blocked. |

## 2. Safe cutover sequence

1. Freeze the accepted baseline: record the current production commit, successful run URL, and checksums of the built static artifact. Keep the last known-good artifact available for redeployment.
2. Make the renderer switch a focused commit. Change the root `site.main` build path to `web.build.Site`; do not combine it with renderer deletion, redesign, provider activation, or unrelated dependency cleanup.
3. Run the full `AGENTS.md` gate list on that exact commit. The CI route, optional-component, static, native-server, browser, and Docker checks must run against the newly active root build, not merely the isolated experiment.
4. If any gate fails, do not promote the artifact. Revert the focused switch commit and validate the restored root build as described below.
5. Only after all gates pass, promote the built artifact using the host's documented immutable/release process. Record the deployed commit, artifact identifier/checksum, and deployment result.
6. Keep the previous renderer and rollback dependencies through the agreed observation window. Remove them only in a later, separately verified cleanup change after the cutover is accepted.

## 3. Rollback procedure

### Triggers

Rollback if the deployed build has a route/status mismatch, missing or stale assets, incorrect cache headers, unexpected runtime output, consent/network behavior regression, or a failed production smoke check. A failed pre-deployment gate means **do not deploy**; it is not a reason to attempt a production cutover.

### Source rollback

1. Stop promotion and preserve the failing commit, CI run, artifact checksum, and deployment logs for diagnosis.
2. Revert the focused cutover commit with `git revert --no-edit <cutover-commit-sha>`. If a later cleanup commit has already removed the previous renderer, revert that cleanup commit first; this is why cleanup must normally be separate and delayed.
3. Push the revert to the same release branch and wait for the full CI workflow. Do not report rollback complete until all required gates pass on the revert commit.
4. Build the restored `site.main` output and compare it with the frozen pre-cutover artifact. Require byte-identical route/assets where the build is deterministic, matching status codes and headers, and a successful native-server smoke test.
5. Redeploy the frozen known-good artifact (preferred) or the validated revert build using the hosting provider's documented procedure. Record the deployed artifact/checksum, commit, time, operator, and smoke-test results.

### Rollback rehearsal acceptance

Before cutover, rehearse the source rollback in a disposable branch/worktree without deploying. The rehearsal passes only when the revert restores the baseline `site.main` behavior, the full CI workflow passes, generated output matches the recorded baseline, and the steps above can be followed without editing the old renderer by hand. Attach the exact command output and CI run URL to the cutover PR.

## 4. Current evidence and remaining work

- CI run `53233749524` passed the isolated route parity, optional form/media/consent checks, repository gates, responsive browser audit, and standard/pilot Docker delivery checks.
- That run does **not** prove root `site.main` has switched: the active renderer remains `pkg/html`.
- No cutover commit, source rollback rehearsal, frozen-artifact checksum, selected hosting provider, provider-specific deployment rollback, or post-switch root-build CI evidence is recorded yet.
- Therefore M3 remains open and M4/M5 must not start. Resolve the missing rows before changing `site.main`.
