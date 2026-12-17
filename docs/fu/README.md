# FU static guest hosting projection R0

Review only; not deployed. Derived from the existing [FU #544](https://github.com/CoCivium/CoCivium/pull/544) lineage, upstream exact commit 8a1979c36a2868a9c68863aefc5b2a3cf2823dfe and editor blob 0d911b97d625d0422f3a7552f4824eab27d79040. Changes: hosted context copy, pinned source/brief links, local GPL license, noindex, script hash meta CSP; editor script unchanged. This is a static browser editor, not the dynamic guest service, an inference API, or a new product owner. No personal data or credentials included. Hosting can log ordinary request metadata. Existing CoAcademy publishing source is master:/docs; proposed path /fu/ only. No root page, serving branch, Pages settings, DNS or existing live file changed. Merge/release only after owner review; confirm live HTTPS, exact bytes and interaction independently. Revert scoped projection if necessary.

Same-host temporary HTTP and actual Edge rehearsal (six scripted browser checks, not human acceptance):

```json
{
  "authority": "NONE",
  "blob": "7353a0adc38ec11bad8b7bcdfd6909970f623fd3",
  "browser": {
    "checks": {
      "actual_download": true,
      "clear": true,
      "mobile_layout": true,
      "no_editor_upload": true,
      "no_js_errors": true,
      "real_interaction_csp": true
    },
    "not_human_attention_measure": true,
    "requests": 1,
    "scripted_user_clicks_before_export": 3,
    "synthetic_elapsed_ms": 552,
    "version": "Edg/157.0.4341.60"
  },
  "public_deployed": false,
  "sha256": "425aa2597ffc7e7d935aee23bbda61bc6918f6a96ace6f105cd992801ace56de",
  "state": "FU_STATIC_PROJECTION_REHEARSAL"
}
```

Upstream independent Linux HTTP CI: https://github.com/CoCivium/CoCivium/actions/runs/49017543304 . That run qualifies the dynamic service, not this static derivative or public deployment. The license is the exact upstream GPL text.
