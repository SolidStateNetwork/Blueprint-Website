# M3 renderer cutover and rollback plan

Status: **not approved**. The production branch keeps `pkg/html`. Only the disposable `rehearsal/m3-renderer` branch switches `site.main` to `web.build.Site`. Its CI evidence does not authorize a merge, production switch or deployment.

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
| Rollback readiness | Pass the CI source-canary rehearsal below, then rehearse reverting the actual focused cutover commit before promotion | The canary proves the revert mechanism restores byte-identical current output. The cutover-specific rehearsal must additionally restore the prior active renderer and output contract, with root gates passing. Keep the old renderer and required dependencies until both are evidenced. |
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

- CI run `53235261979` passed the source-canary rollback rehearsal and the full workflow. In its disposable worktree, CI built the baseline, made a temporary robots-source change, verified that the canary changed generated output, ran `git revert --no-edit`, rebuilt, and required `diff -qr` against the baseline to pass. Log marker: `ROLLBACK_REHEARSAL=True canary_commit=b7a523dc7fe2e48e2a66e7e4bbe468b7460145bd baseline_artifacts=byte-identical reverted_head=be755c40ad8c8a94b9fa7bb05966dac846689b82`.
- The canary tested the revert mechanism only. The later trial below also exercised the candidate root renderer and a separate source revert. Neither run tested a production release.

### CI-local container rollback

[CI run 53283932598](https://github.com/SolidStateNetwork/Blueprint-Website/actions/runs/53283932598) passed on 2027-01-02. Draft PR #14 had head `f1d0a32de4f31069f7991c0fd18ab9e450399b23`; Docker built the candidate from the PR merge commit, not the branch head. Both candidate and restored jobs passed 51/51 tests each. The source revert restored byte-identical output independently of the Docker test.

| UTC | Running image | Source commit | Registry manifest digest |
| --- | --- | --- | --- |
| 10:24:06 | Previous | `8314427786170b9640e7c75de569a1ccc40ad83d` | `sha256:6314d73203788f55499a058afbbf5c7d8468a723e35f79243a06cdf46e8a7b52` |
| 10:24:12 | Candidate | `225849d867293d8ffcb785d8c2d9bbb3f0467fdf` | `sha256:7d5f1269674d14b6da095fbe3fd98a486852fd6bb989ce9dd34adfd866c56bbc` |
| 10:24:18 | Restored | `8314427786170b9640e7c75de569a1ccc40ad83d` | `sha256:6314d73203788f55499a058afbbf5c7d8468a723e35f79243a06cdf46e8a7b52` |

After stopping the candidate, CI removed the local previous image reference, pulled the saved digest from the loopback registry and started it with `--pull=never`. It verified the running image by inspection. No rebuild, tag lookup or bind mount supplied the restored site.

The `m3-container-rollback` artifact records the image sequence in `images.txt`. These SHA-256 values cover the evidence files, not the container images:

| Matching files | SHA-256 |
| --- | --- |
| `baseline.sha256`, `previous/dist.sha256`, `rollback/dist.sha256` (22 files) | `18d6cf01b1c393b540278ef8638cad064482a0c6e2c4f7b33cb962d45bd0a9ab` |
| `previous/http.txt`, `rollback/http.txt` (19 responses) | `9a221e11c464cb700b05fb266f30df2eaff6e6c3639ae60d389ed869119d87a6` |

All 19 checks matched before and after rollback: status, body hash, content type and cache policy. `/healthz`, `/`, `/404.html`, `/impressum` and `/datenschutz` returned 200 without `Cache-Control`. `/missing` returned 404 with the error page body and no `Cache-Control`. The hashed stylesheet and 12 local WOFF2 fonts returned 200 with `public, max-age=31536000, immutable`.

### Target-platform approval remains open

CI deleted the temporary registry. The digests above identify rehearsal images only, not retained release images. Before promotion, name the platform and operator, retain the previous known-good image in the deployment registry, and record its source, digest and artifact checksums. In staging, deploy the candidate and restore the previous image by digest. Attach the platform commands, UTC timestamps, running digest and the same file and HTTP comparisons to the release PR. Run all gates on the exact release commit and record approval separately.

M3 remains open. Do not start M4 or M5 or promote the trial build.
