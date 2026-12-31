// The doorman. One Cloudflare Pages project, many addresses: each name is shown its own folder from this repository.
// GitHub Pages ignores this file, so everything also stays readable there if Cloudflare ever goes away.
export const HOME = { // address: folder
  "blabex.org": "/fronts/blabex.org", "copolitic.org": "/fronts/copolitic.org", "coscendence.org": "/fronts/coscendence.org", "cogibber.org": "/cogibber", "groupbuild.org": "/groupbuild", "cogbx.org": "/cogbx",
  "coall.org": "/fronts/coall.org", "opename.org": "/fronts/opename.org", "orbware.org": "/fronts/orbware.org", "beaxa.org": "/fronts/beaxa.org", "coanlex.org": "/fronts/coanlex.org", "cophone.org": "/fronts/cophone.org",
  "rickbar.org": "/fronts/rickbar.org", "costonk.org": "/fronts/costonk.org", "ifihadapenny.org": "/fronts/ifihadapenny.org" };
export const SEND = { // address: where it leads. Spare endings lead to the main one.
  "blabex.com": "blabex.org", "copolitic.com": "copolitic.org", "coscendence.com": "coscendence.org", "cogibber.com": "cogibber.org", "cogibber.net": "cogibber.org", "groupbuild.com": "groupbuild.org", "cogbx.com": "cogbx.org", "cogbx.net": "cogbx.org",
  "opename.com": "opename.org", "beaxa.com": "beaxa.org", "coanlex.com": "coanlex.org", "costonk.com": "costonk.org", "entment.com": "entment.org", "godspawn.com": "godspawn.org", "cocivium.com": "www.cocivium.org", "cocivium.net": "www.cocivium.org", "civium.cc": "www.cocivium.org", "rickpublic.com": "rickpublic.substack.com" };
export default { async fetch(request, env) {
  const url = new URL(request.url), name = url.hostname.toLowerCase(), bare = name.replace(/^www\./, "");
  if (SEND[bare]) return Response.redirect("https://" + SEND[bare] + url.pathname + url.search, 301);
  if (HOME[bare] && name !== bare) return Response.redirect("https://" + bare + url.pathname + url.search, 301);
  const folder = HOME[bare]; if (!folder) return env.ASSETS.fetch(request);
  // look in the site's own folder first, then one level up for shared styles, then in the whole house
  let answer; for (const base of [folder, folder.slice(0, folder.lastIndexOf("/")), ""]) {
    const to = new URL(url); to.pathname = base + url.pathname; answer = await env.ASSETS.fetch(new Request(to, request));
    if (answer.status >= 300 && answer.status < 400) { const next = new URL(answer.headers.get("location"), to); if (base && next.pathname.startsWith(base + "/")) next.pathname = next.pathname.slice(base.length); if (next.pathname !== url.pathname) return Response.redirect(next.href, answer.status); }
    if (answer.status !== 404) return answer; }
  return answer; } };
