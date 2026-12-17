# FU static guest: source-bound release preflight

**December 17, 2026 | CoAcademy PR #18 | source-only candidate, not a public release.**

This review is deliberately scoped to the **unchanged** static guest source in [`../index.html`](../index.html). The one-page FU first-use editor is a local-browser exercise with explicit export/import/clear, **not** an agent, inference service, personal memory system or autonomous WorkID receiver.

## Actual source qualification

[Reproducible check source](FU_Academy_Preflight_R1.cjs) and [structured receipt](FU_ACADEMY_PREFLIGHT_R1.json) were executed using Node.js 24.14.1 on one authorized X2 host against separately fetched source bytes, with no hosting changes or effects.

- **25/25 source-only checks passed** against the exact Git blob SHA-1 `7353a0adc38ec11bad8b7bcdfd6909970f623fd3` for the proposed page.
- The embedded editor script is byte-identical to the existing [FU PR #544](https://github.com/CoCivium/CoCivium/pull/544) editor, blob `0d911b97d625d0422f3a7552f4824eab27d79040`.
- Its actual SHA-256 base64 digest is `HJWYGbWOx7HfkQLgFXOCRFg+YMDD49hMUTWw+wfOH1o=`, exactly the allowlisted `script-src` hash in the page's meta CSP.
- Structural checks find no remote scripts or tracking image/iframe markup; CSP declares `default-src 'none'`, `connect-src 'none'`, `form-action 'none'` and `object-src 'none'`. **This is not an observed enforcement test in a hosted browser.**
- The page includes a GPL-3.0 license link, pinned upstream sources, `noindex`, no model/receiver-ACK claims, warning about ordinary host request metadata, synthetic/public evaluation-data advice, and a clear disclaimer that local clearing does not delete copies elsewhere.
- The README and linked GPL license are exact Git objects, separately source-pinned in the machine receipt.

## Reproduce without assuming network access

With Node.js 24+ installed, copy the four exact public files into a single temporary test directory under these names:

```text
index.html        CoCivium/CoAcademy PR #18: docs/fu/index.html
LICENSE.txt       CoCivium/CoAcademy PR #18: docs/fu/LICENSE.txt
README.md         CoCivium/CoAcademy PR #18: docs/fu/README.md
upstream.html     CoCivium/CoCivium PR #544: examples/fu_portable_work_r0/index.html
```

Place [`FU_Academy_Preflight_R1.cjs`](FU_Academy_Preflight_R1.cjs) next to them and run `node FU_Academy_Preflight_R1.cjs`. The script checks source pins **before** reporting a PASS and writes a **create-only** `FU_ACADEMY_PREFLIGHT_R1.json` beside itself. Use a fresh directory for an independent rerun, so an old receipt cannot be overwritten. This review's receipt is already preserved in this PR.

## Release boundary and remaining actual gates

This review does **not** assert that GitHub Pages currently serves this path, that a link works in a real hosted browser, that a person understands the journey, or that a second independently administered destination has the same bytes.

**Before merge or publish**, owner review should confirm the actual Pages source branch/path and intended visibility, accessible mobile keyboard first use, GET-only HTTPS delivery, exact source and license on the live URL, content-security-policy behavior, an actual JSON download/import/clear, a tested rollback, and clear operator authority. Assess the consequences of `noindex`: appropriate during prelaunch, not sufficient for discoverability at public launch.

Keep the static guest and dynamic guest service separate. A live static HTML page must **not** inherit the private FU kernel or claim model inference, agency, a receiver ACK, data deletion elsewhere, or automatic continuity.

**Nonclaims:** `25_STATIC_CHECKS_NE_DEPLOYED_RUNTIME` | `META_CSP_HASH_NE_HOSTED_BROWSER_ENFORCEMENT` | `PUBLIC_PR_NE_PAGES_RELEASE` | `ONE_GITHUB_HOST_NE_FEDERATION` | `NO_RECEIVER_PICKUP_WITHOUT_EXACT_READPROOF`.

**Next elected deed:** A single authorized Pages release decision, followed by independent live URL and browser readproof. No automated publication is authorized by this note.
