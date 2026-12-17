/* No deploy: FU static guest PR18 read-only release preflight */
"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const pin={index:"7353a0adc38ec11bad8b7bcdfd6909970f623fd3",upstream:"0d911b97d625d0422f3a7552f4824eab27d79040",license:"f288702d2fa16d3cdf0035b15a9fcbc552cd88e7",readme:"d73016479ec945aacdb650d46cacb3104417342e"};
const git=(b)=>crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob "+b.length),Buffer.from([0]),b])).digest("hex");
const bytes={};for(const [name,file] of Object.entries({index:"index.html",upstream:"upstream.html",license:"LICENSE.txt",readme:"README.md"})){bytes[name]=fs.readFileSync(path.join(__dirname,file))}
const checks={};const put=(key,test)=>checks[key]=Boolean(test);
for(const [k,sha]of Object.entries(pin))put("exact_git_blob_"+k,git(bytes[k])===sha);
const html=bytes.index.toString("utf8"),up=bytes.upstream.toString("utf8"),readme=bytes.readme.toString("utf8");
const s=Array.from(html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi));
const u=Array.from(up.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi));
put("one_embedded_editor_script",s.length===1);
put("editor_byte_equal_to_upstream",s.length===1&&u.length===1&&s[0][1]===u[0][1]);
const csp=html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1]||"";
const hash=s.length===1?crypto.createHash("sha256").update(Buffer.from(s[0][1],"utf8")).digest("base64"):"";
put("csp_sha256_matches_script",csp.includes("'sha256-"+hash+"'"));
put("csp_no_connect",csp.includes("connect-src 'none'"));
put("csp_no_external_default",csp.includes("default-src 'none'"));
put("csp_no_form_submit",csp.includes("form-action 'none'"));
put("csp_no_object",csp.includes("object-src 'none'"));
put("no_external_scripts",!/<script[^>]+\bsrc\s*=/.test(html));
put("no_tracking_load_markup",!/<(?:iframe|object|embed|img)[^>]+(?:src|data)=["']https?:/i.test(html));
put("noindex_holds_prelaunch",/name="robots"\s+content="noindex"/.test(html));
put("host_request_metadata_disclosed",html.includes("Hosting may record ordinary web request metadata."));
put("no_editor_upload_claim_is_scoped",html.includes("No editor upload. No model behind this screen."));
put("evaluation_public_data_warning",html.includes("Use fictional or public material while evaluating it."));
put("plain_license_link",html.includes('href="LICENSE.txt"'));
put("copy_license_present",bytes.license.toString("utf8").includes("GNU GENERAL PUBLIC LICENSE"));
put("pinned_upstream_source_link",html.includes("blob/8a1979c36a2868a9c68863aefc5b2a3cf2823dfe/examples/fu_portable_work_r0/index.html"));
put("pinned_public_product_brief_link",html.includes("blob/8a1979c36a2868a9c68863aefc5b2a3cf2823dfe/docs/Product/FU_FICUS_UNBOUND_R0_20261210.md"));
put("no_model_or_receiver_ack_claim",html.includes("No model behind this screen")&&html.includes("Receiver ACK: not established"));
put("clear_disclosure_not_global_delete",html.includes("Clearing this view cannot erase downloads"));
put("review_contract_says_not_deployed",readme.includes("Review only; not deployed."));
put("review_contract_requires_owner_release",readme.includes("Merge/release only after owner review"));
const pass=Object.values(checks).filter(Boolean).length,total=Object.keys(checks).length;
const result={schema:"CoCivium.FU.CoAcademy.StaticGuestReleasePreflight.R1",observed_utc:new Date().toISOString(),
source:{repository:"CoCivium/CoAcademy",pull_request:18,status:"DRAFT_REVIEW",path:"docs/fu/index.html",blob:git(bytes.index),upstream_editor_blob:git(bytes.upstream)},
checks,passed:pass,total,state:pass===total?"PASS_SOURCE_ONLY_RELEASE_PREFLIGHT":"HOLD_SOURCE_PREFLIGHT",
script_sha256_base64:hash,script_exact_upstream:s.length===1&&u.length===1&&s[0][1]===u[0][1],
source_lifecycle:"VERIFIED_X2_LOCAL_AND_EXISTING_PUBLIC_GITHUB_PR_SOURCE__NO_NEW_PUBLIC_DEPLOYMENT",
blocked:["LIVE_GITHUB_PAGES_SERVING_LOCATION_UNVERIFIED","HUMAN_OPERATOR_RELEASE_APPROVAL_UNPROVEN","POST_DEPLOY_HTTPS_AND_DOWNLOAD_ACCEPTANCE_UNPROVEN","HOSTING_REQUEST_LOGGING_POLICY_NOT_AUDITED"],
nonclaims:["SOURCE_POLICY_PASS_NE_BROWSER_CSP_ENFORCEMENT","GITHUB_PR_NE_PUBLIC_SITE_RELEASE","SINGLE_GITHUB_HOST_NE_REDUNDANT_FEDERATION","NO_RECEIVER_PICKUP_WITHOUT_EXACT_READPROOF","LOCAL_IS_NOT_LANDED","VALIDATION_IS_NOT_ACCEPTANCE","NO_INTEGRATION_COEX_CANON_RUNTIME_OR_PUBLIC_INFERENCE","HASHING_IS_NOT_SEMANTIC_INGESTION","DISCOVERED_SET_IS_NOT_COMPLETE_HISTORY"],
effects:{merges:0,hosting_changes:0,domain_changes:0,live_model_calls:0,sends:0}};
const out=path.join(__dirname,"FU_ACADEMY_PREFLIGHT_R1.json");
fs.writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
console.log(JSON.stringify({state:result.state,passed:pass,total,failed:Object.entries(checks).filter(x=>!x[1]).map(x=>x[0]),receipt:out,csp_hash:hash,source_git_blob:git(bytes.index)}));
if(pass!==total)process.exitCode=2;
