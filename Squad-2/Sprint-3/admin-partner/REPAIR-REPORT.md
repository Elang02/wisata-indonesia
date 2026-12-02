# Repair Report — NusantaraGo Issue #12

## Scope completed

- Updated `README.md` and `README-MOCK.md` to describe the existing local Mock Backend accurately and separate demo behavior from production capabilities.
- Added server-side document size, empty-file, signature, and MIME-consistency validation.
- Unknown document formats remain stored as generic binary downloads; they are never trusted/rendered using the browser-provided MIME. Known PDF/image signatures are served with detected MIME.
- Sanitized stored filenames and normalized extensions for known file signatures.
- Preserved original uploaded bytes as Base64 and retained compatibility for records without `fileMeta`.
- Kept the existing registration, listing, document viewing, decision, and local persistence architecture.
- Strengthened Git ignore coverage for local environment, test, and deployment artifacts.
- Added/updated tests for signature detection, MIME spoofing, safe filenames, generic unsupported-file handling, and existing route/action behavior.

## Known limitations

- There is no authentication or authorization. The admin pages, server actions, and document endpoint are not access-controlled. This is a localhost-only demo, not a production KYC system.
- No production backend, database, cloud document storage, audit log, role system, REVISI flow, resubmission, per-document checklist, or destination-curation workflow is implemented.
- Partner document rules beyond the explicit demo configuration still require MS/PO confirmation.
- Bank account fields are validated during registration but are not persisted.

## Test execution

Environment: Node.js 22.16.0, npm 10.9.2.

| Check | Result | Notes |
|---|---|---|
| Dependency installation | FAIL | `npm ci` exceeded the 120-second execution limit. npm also reported engine warnings: jsdom 31 requires Node `^22.22.2 || ^24.15.0 || >=26.0.0`; undici 8 requires Node `>=22.19.0`. |
| Unit tests | NOT RUN | Dependency installation did not complete; Vitest executable unavailable. |
| TypeScript | NOT RUN | `tsc --noEmit` could not type-check because installed dependencies/types were incomplete (missing `@types/node`, React, and other type packages). A separate syntax transpilation check of all 38 `.ts`/`.tsx` source files completed with 0 syntax errors; this is not a substitute for type checking. |
| ESLint | NOT RUN | Dependency installation did not complete; project ESLint executable unavailable. |
| Production build | NOT RUN | Dependency installation did not complete; Next.js executable unavailable. |

Next dependency requirement found in the lockfile: Next.js requires Node `>=20.9.0`. The complete development/test dependency tree currently requires at least Node `22.22.2` because of jsdom 31 (and satisfies undici 8's `>=22.19.0` requirement). Use Node `22.22.2+` or a compatible newer supported release before rerunning checks.

A direct Node smoke test of document signature detection, MIME mismatch rejection, generic fallback handling, and filename sanitization passed. This is a focused helper check, not the full Vitest suite.\n\n## Verdict

**NOT READY — IMPORTANT FIXES REQUIRED.**

The code and documentation updates are prepared, but the automated test suite and production build could not be verified in this environment. In addition, authentication and authorization are mandatory before any non-local deployment. Do not use real KYC documents with this demo.
