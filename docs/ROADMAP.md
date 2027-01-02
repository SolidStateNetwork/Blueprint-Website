# Blueprint: Website Roadmap

This roadmap covers the template itself. Client-specific work belongs in the project roadmap and [client brief](BRIEF.md). M1 discovery is recorded in [`docs/roadmap/M1-pilot-baseline.md`](roadmap/M1-pilot-baseline.md); the isolated framework probe is in [`docs/roadmap/M2-blood-web-probe.md`](roadmap/M2-blood-web-probe.md). The active starter still uses `pkg/html`.

## Goal and scope

Make Blueprint both a Blood-first implementation and a better starting point for client websites. These are separate tracks: the framework migration must preserve behavior, while the design track must improve the visible result. Neither is evidence that the other is complete.

Blood remains the source for views and styles. The browser still receives semantic HTML and generated, content-hashed CSS. The default site should ship no executable JavaScript or WebAssembly. Keep local fonts, the typed CSS AST and `--site-*` token checks, the four existing routes, and both static hosting and the native server. Do not add a runtime or a broad component library just to get a new look.

## Milestones

### M1 — Capture the baseline and choose a pilot (discovery complete)

- [x] Record the current routes, HTTP status codes, metadata, assets, and responsive screenshots before changing the renderer. Note any existing failures separately.
- [x] Choose one realistic client type and one primary visitor action. Capture the audience, offer, objections, differentiators, proof constraints, asset-rights constraints, and intended tone in the [pilot brief](roadmap/M1-pilot-baseline.md); leave the real client onboarding template untouched.
- [x] Review four relevant sites for composition, hierarchy, imagery, and navigation. Record useful principles without copying a reference design.

### M2 — Prove the `blood-web` build in isolation (pilot gate passed; production cutover not approved)

- [x] Pin a compatible `blood-web` commit for Blood 0.0.28 and generate an isolated lockfile with Blood. Keep the existing build active. The tracked experiment is `experiments/blood-web-404/`; its lockfile is verified separately in CI.
- [x] Render the production-shaped `/404` view with the actual `blood-web` `web.View` DSL into a separate output directory. Register the existing generated CSS as a content-hashed asset; check metadata, `404.html`, Tier 0, byte-identical repeat builds, native-server delivery, and static artifact/header contract. See the [probe record](roadmap/M2-blood-web-probe.md).
- [x] Demonstrate the isolated dependency and output contract in the CI workflow. The active site renderer remains untouched. M3 may now start behind the separate framework acceptance gate; no production cutover occurs until route parity and the full repository suite pass.

### M3 — Migrate the renderer without redesigning the site (in progress: isolated shared shell, `/404`, legal routes, and homepage)

- [ ] Port the shared head, shell, homepage, FAQ, contact, and legal views to `blood-web`. Keep markup semantics, classes, and appearance stable for comparison; the [optional component assessment](roadmap/M3-optional-components.md) separates starter parity from opt-in behavior. Use `web.ui` only where it fits without breaking the default runtime budget. The isolated experiment exercises shared head/shell plus `/`, `/404`, `/impressum`, and `/datenschutz`; see the [M3 slice record](roadmap/M3-blood-web-legal-slice.md).
- [ ] Switch `site.main` to `web.build.Site` only after every prerequisite in the [cutover and rollback plan](roadmap/M3-cutover-and-rollback.md) has passing evidence. Verify URLs, HTTP 404, canonical and robots rules, sitemap, JSON-LD, escaped content, local assets, caching, and static and Docker delivery. Confirm that external embeds make no requests before consent.
- [x] Rehearse a digest-only rollback in a CI-local Docker registry. [Run 53283932598](https://github.com/SolidStateNetwork/Blueprint-Website/actions/runs/53283932598) restored `8314427` after candidate `225849d` (PR merge tree): `6314d7320378…` → `7d5f1269674d…` → `6314d7320378…`. All 22 files and 19 HTTP checks matched the baseline. See [full sources, image digests and SHA-256 checksums](roadmap/M3-cutover-and-rollback.md#ci-local-container-rollback). This does not satisfy the target-platform gate.
- [ ] Rehearse rollback on the selected platform with the named operator and a retained known-good image. Record the platform commands, running digest, checksums and HTTP results before approval.
- [ ] Keep the previous renderer through cutover acceptance. Remove it and duplicate build logic only in a later change after the root build and rollback rehearsal pass. Keep shared validators or transitive dependencies still needed; update architecture and handover docs. The cutover remains blocked until both the cutover-commit-specific rollback rehearsal and host-specific rollback procedure are evidenced.

### M4 — Design and ship one complete reference site

- [ ] Explore two or three distinct directions for the pilot's hero and opening section on mobile and desktop. Three desk-research concepts are recorded in [M4 visual directions](roadmap/M4-visual-directions.md); rendered comparisons and human selection remain open. Pick one based on positioning, available imagery, and the primary visitor action. This exploration can run alongside M2 and M3; implement the chosen design after the renderer is stable.
- [ ] Define the selected composition, type scale, spacing rhythm, image crops, and token changes in [the design spec](../DESIGN.md) and [the UX spec](../UX.md). Use one clear primary action, and include only sections that answer real visitor questions.
- [ ] Build the full page with specific copy and locally hosted assets that are licensed or owned. Use verified proof or omit it; label the reference site as a demo and do not invent customer quotes, logos, or results.
- [ ] Review the first viewport and the full page at 320, 390, 768, and 1440 px in light and dark. Record whether reviewers can identify the audience, offer, and next step without prompting. Also assess brand distinctiveness, image relevance, legibility, and spacing across breakpoints. Iterate at least once on the rendered result before design sign-off.

### M5 — Fold proven patterns back into the template

- [ ] Move only reusable components and layout variants from the reference site into Blueprint. Keep client copy, imagery, and proof separate from template defaults.
- [ ] Expand kickoff and launch checks to surface missing positioning, content, asset rights, and legal details rather than silently relying on placeholders. Keep a documented path from brief to design review.
- [ ] Publish the reference site as an example of a finished result, not a promise that kickoff alone produces a client-ready website.

## Separate acceptance gates

- **Framework:** The pinned dependency and lockfile are reproducible; all routes and delivery paths work; generated styles, accessibility, and zero-runtime output pass the required repository checks in [AGENTS.md](../AGENTS.md).
- **Design:** The chosen reference site passes a separate human review for message clarity, hierarchy, image relevance, brand fit, mobile composition, and the contact path. The before/after screenshots document the improvement; technical test results do not replace this review.
