## Summary

- What changed and why?
- Reversibility: `Two-Way Door` | `One-Way Door`

## Verification

- [ ] `blood pkg fetch && git diff --exit-code package.lock`
- [ ] `blood check --all-errors` & `blood lint`
- [ ] `blood run site.main`
- [ ] `blood run ssn.verify.main` & `blood run ssn.site.verify_tokens.main`
- [ ] `blood run ssn.dev.arch_seam_audit.main -- --strict` & `blood run ssn.security.audit_deps_ci.main -- --strict`
- [ ] `blood test --all-reaching`
- [ ] `blood run ssn.site.ui_verify.main` (`blood-browser v0.1.12`, `1440px` & `390px`, Light/Dark WCAG 2.1 AA)
