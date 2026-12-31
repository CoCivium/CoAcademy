// The reader. It takes a page from the public repository, looks at the labels its authors put there, and folds what the reader asked not to see.
// It never drops anything silently: every fold says what it is, can be opened, and is counted at the top. Built with esbuild from marked and DOMPurify.
import { marked } from "marked"; import DOMPurify from "dompurify";
const $ = i => document.getElementById(i), RAW = "https://raw.githubusercontent.com/CoCivium/CoCivium/main/docs/", HUB = "https://github.com/CoCivium/CoCivium/blob/main/docs/";
export const NAME = { EST: "Shown by others", INT: "Our reading", HYP: "Could be wrong, and says how", SPEC: "A guess", PLAY: "Play, or a saying", NONE: "Not labelled" };
const WHAT = [["1", "Only what others have shown"], ["2", "That, and our claims with their tests"], ["3", "Everything, guesses too"]];
const TAG = /\[(EST|INT|HYP|SPEC)\b([^\]]*)\]/g, KEEP = /^(abstract|references|sources|limits|limitations|prior work|what is already known|how to assess|contribution|who made it|in plain words)/i, FUN = /what if|beyond flat-pack|mythic|now, the beach/i;

export function sort(root) {          // gives every block one kind. A block with several labels is judged by its weakest one, unless it also cites something shown
  let head = "", own = "", out = [];
  for (const b of [...root.children]) {
    const t = b.textContent, tags = [...t.matchAll(TAG)].map(m => m[1]);
    if (/^H[1-6]$/.test(b.tagName)) { if (b.tagName === "H1") continue; const lv = +b.tagName[1]; if (lv <= 2) { head = t.replace(TAG, "").replace(/^[\d. ]+/, "").trim(); own = tags[0] || ""; } else if (tags.length) own = tags[0]; continue; }
    if (b.tagName === "HR") continue;
    let k; if (/^how to assess/i.test(head)) k = "NONE"; else if (FUN.test(head)) k = "PLAY"; else if (b.tagName === "BLOCKQUOTE" && /CoSHAT|CoSteward|CoCivium line/.test(t)) k = "PLAY"; else if (tags.length) k = ["SPEC", "HYP", "INT", "EST"].find(x => tags.includes(x)); else k = own || "NONE";
    b.dataset.k = k; b.dataset.mixed = new Set(tags).size > 1 ? 1 : ""; b.dataset.keep = KEEP.test(head) ? 1 : ""; b.dataset.est = tags.includes("EST") ? 1 : ""; out.push(b);
  } return out;
}
export const shown = (d, lv) => lv === "3" || (d.keep && d.k !== "PLAY") || (lv === "2" ? !["SPEC", "PLAY"].includes(d.k) || d.est : d.k === "EST" || d.est && d.mixed);          // the one rule about what is folded

function words(root) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), T = []; while (w.nextNode()) if (w.currentNode.data.match(TAG) && !w.currentNode.parentElement.closest("code")) T.push(w.currentNode);
  for (const n of T) { const f = document.createDocumentFragment(); let at = 0; for (const m of n.data.matchAll(TAG)) { f.append(n.data.slice(at, m.index)); const s = document.createElement("span"); s.className = "tag " + m[1]; s.textContent = NAME[m[1]] + m[2]; f.append(s); at = m.index + m[0].length; } f.append(n.data.slice(at)); n.replaceWith(f); } }
function links(root, path) { const base = new URL(HUB + path); for (const a of root.querySelectorAll("a[href]")) { const h = a.getAttribute("href"); if (h.startsWith("#")) continue; const u = new URL(h, base); const m = u.href.match(/^https:\/\/github\.com\/CoCivium\/CoCivium\/blob\/main\/docs\/([\w./-]+\.md)$/); a.href = m ? "?d=" + m[1] + "&for=" + lv : u.href; } for (const i of root.querySelectorAll("img")) i.src = new URL(i.getAttribute("src"), RAW + path).href;
  for (const h of root.querySelectorAll("h2,h3")) h.id = h.textContent.toLowerCase().replace(/[^\w ]/g, "").trim().replace(/ +/g, "-"); }

// Quiet words. A word with a meaning of its own looks like every other word until the reader stirs. Then it is a little darker and thicker, and nothing on the page moves.
// Touch or click and a small card comes. A quick touch leaves it open; press and hold, and it goes when you let go. Esc, or a touch anywhere else, puts it away. Hovering alone never opens anything.
// An author can also give a plain word its hidden meaning: [tide](../coterms/COTERM_ATLAS_R1.md?t=CoTide). On GitHub that is an ordinary link.
let TERMS = {}, card, openAt = null, stir;
function quiet(root) {
  const names = Object.keys(TERMS).sort((a, b) => b.length - a.length); if (!names.length) return; const re = new RegExp("(?<![\\w-])(" + names.map(n => n.replace(/[+]/g, "\\+")).join("|") + ")(?!\\w)", "g"); let seen = new Set();
  const make = (word, name) => { const b = document.createElement("button"); b.type = "button"; b.className = "qw"; b.dataset.t = name; b.textContent = word; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-label", word + ", what it means"); return b; };
  for (const a of root.querySelectorAll('a[href*="?t="]')) { const n = new URL(a.getAttribute("href"), location).searchParams.get("t"); if (TERMS[n]) a.replaceWith(make(a.textContent, n)); }
  for (const top of [...root.children]) { if (/^H[1-3]$/.test(top.tagName)) { seen = new Set(); continue; }          // once in each section is enough
    const w = document.createTreeWalker(top, NodeFilter.SHOW_TEXT), T = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest("a,button,code,pre,h1,h2,h3")) T.push(w.currentNode);
    for (const n of T) { const f = document.createDocumentFragment(); let at = 0, hit = 0; for (const m of n.data.matchAll(re)) { if (seen.has(m[1])) continue; seen.add(m[1]); f.append(n.data.slice(at, m.index), make(m[1], m[1])); at = m.index + m[1].length; hit = 1; } if (hit) { f.append(n.data.slice(at)); n.replaceWith(f); } } }
}
function shut() { if (!openAt) return; openAt.setAttribute("aria-expanded", "false"); openAt = null; card.hidden = true; }
function show(b) { shut(); openAt = b; b.setAttribute("aria-expanded", "true"); const [p, m, s] = TERMS[b.dataset.t], add = (t, c) => { const x = document.createElement("p"); x.textContent = t; if (c) x.className = c; card.append(x); }, h = document.createElement("strong"); h.textContent = b.dataset.t; card.replaceChildren(h); add(p); if (m && m.toLowerCase().slice(0, 30) !== p.toLowerCase().slice(0, 30)) add(m); if (s === "candidate") add("A candidate word. It may not last.", "c");
  card.hidden = false; const r = b.getBoundingClientRect(), c = card.getBoundingClientRect(), below = r.bottom + 10 + c.height < innerHeight; card.style.left = Math.max(12, Math.min(document.documentElement.clientWidth - c.width - 12, r.left)) + scrollX + "px"; card.style.top = scrollY + (below ? r.bottom + 10 : r.top - c.height - 10) + "px"; }
function wake() { document.body.classList.add("stir"); clearTimeout(stir); stir = setTimeout(() => document.body.classList.remove("stir"), 2500); }
function terms() {
  card = document.createElement("div"); card.id = "card"; card.hidden = true; card.setAttribute("role", "status"); document.body.append(card); let down = 0, was = null;
  for (const e of ["pointermove", "touchmove", "touchstart"]) addEventListener(e, wake, { passive: true }); addEventListener("keydown", e => { if (e.key === "Tab") wake(); if (e.key === "Escape") shut(); });
  $("doc").addEventListener("pointerdown", e => { const b = e.target.closest(".qw"); if (!b) return; was = openAt === b; down = Date.now(); if (!was) show(b); });
  addEventListener("pointerup", () => { if (down && Date.now() - down > 450) { shut(); was = "held"; } down = 0; }); addEventListener("pointercancel", () => { if (down) shut(); down = 0; });
  addEventListener("click", e => { const b = e.target.closest?.(".qw"); if (b) { if (e.detail === 0) openAt === b ? shut() : show(b); else if (was === "held") was = null; else if (was === true) shut(); } else if (!e.target.closest?.("#card")) shut(); });
  const l = document.createElement("button"); l.type = "button"; l.id = "tw"; l.textContent = "Show our own words"; l.setAttribute("aria-pressed", "false"); l.onclick = () => l.setAttribute("aria-pressed", document.body.classList.toggle("allq")); $("count").parentElement.append(l);
}

const raw = location.search, q = new URLSearchParams(/^\?d%3D/i.test(raw) ? decodeURIComponent(raw) : raw),          // some mail programs encode a link once too often
  path = q.get("d") || ""; let lv = ["1", "2", "3"].includes(q.get("for")) ? q.get("for") : "2", B = [];
// Editing. Every passage remembers the source it came from. A reader who throws the switch may change any of them; the change lives in their own browser until they offer it.
// Things worth noticing are said while they type, not afterwards. They are said and never enforced, except that the page itself cannot change until people have agreed.
let S = [], DEFS = {}, editing = false, FULL = "", E = [];          // S: the passages as the page has them. E: [{was, now, why}]
const KEY = () => "edits:" + path, keepE = () => { try { E.length ? localStorage.setItem(KEY(), JSON.stringify(E)) : localStorage.removeItem(KEY()); return true; } catch { return false; } };
const CLEAN = { FORBID_TAGS: ["style", "form", "input", "iframe"], FORBID_ATTR: ["style"] }, mk = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
function cut(text) { const T = marked.lexer(text); DEFS = T.links || {}; return T.filter(t => t.type !== "space" && t.type !== "def").map(t => t.raw.replace(/\s+$/, "")); }
function html(src) { const T = marked.lexer(src); T.links = { ...DEFS, ...T.links }; return DOMPurify.sanitize(marked.parser(T), CLEAN); }
export function check(was, now) {
  const L = [], n = s => s.match(/\d[\d.,]*%?/g) || [], tags = s => [...s.matchAll(TAG)].map(m => m[1]), src = s => (s.match(/\]\(|https?:|\([A-Z][^()]{2,60},? \d{4}[a-z]?\)/g) || []).length, more = now.split(/\s+/).length - was.split(/\s+/).length;
  if (/\[said|CoSteward\{/.test(was) && was !== now) L.push("Somebody said this. Please answer it below, and leave their words as they are.");
  const gone = n(was).filter(x => !n(now).includes(x)), come = n(now).filter(x => !n(was).includes(x)); if (gone.length || come.length) L.push(`A number has changed${gone.length ? `, from ${gone.slice(0, 3).join(" and ")}` : ""}${come.length ? ` to ${come.slice(0, 3).join(" and ")}` : ""}. Say in your reason where the new one is from.`);
  if (src(now) < src(was)) L.push("A source has gone.");
  const e = s => tags(s).filter(t => t === "EST").length; if (e(now) > e(was) && src(now) <= src(was)) L.push("You say that others have shown this. A link to them would settle it."); else if (tags(now).length < tags(was).length) L.push("A label has gone, so readers cannot tell how sure this is.");
  if (more >= 25 && src(now) <= src(was) && tags(now).length <= tags(was).length) L.push("This is a good deal of new text. Where is it from? A link, or a label such as [INT] for your own reading.");
  if (/[\w.+-]+@[\w-]+\.\w+|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/.test(now) && !/[\w.+-]+@[\w-]+\.\w+|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/.test(was)) L.push("That looks like somebody's address or number. This will be public.");
  return L;
}
export function diff(a, b) { const A = a.split(/(\s+)/), B2 = b.split(/(\s+)/); if (A.length * B2.length > 4e6) return [["-", a], ["+", b]]; const m = Array.from({ length: A.length + 1 }, () => new Uint16Array(B2.length + 1)); for (let i = A.length - 1; i >= 0; i--) for (let j = B2.length - 1; j >= 0; j--) m[i][j] = A[i] === B2[j] ? m[i + 1][j + 1] + 1 : Math.max(m[i + 1][j], m[i][j + 1]);
  const o = [], put = (k, x) => o.length && o[o.length - 1][0] === k ? o[o.length - 1][1] += x : o.push([k, x]); let i = 0, j = 0; while (i < A.length || j < B2.length) if (i < A.length && j < B2.length && A[i] === B2[j]) { put("=", A[i++]); j++; } else if (j >= B2.length || (i < A.length && m[i + 1][j] >= m[i][j + 1])) put("-", A[i++]); else put("+", B2[j++]); return o; }
function changed(e) { const p = mk("div", null, "chg"); for (const [k, x] of diff(e.was, e.now)) p.append(k === "=" ? x : mk(k === "-" ? "del" : "ins", x)); if (e.why) p.append(mk("p", "Why: " + e.why)); return p; }

function build() {          // the page from its passages, with any changes in place
  const D = $("doc"); D.replaceChildren(); shut();
  S.forEach((s, i) => { const e = E.find(e => e.was === s), t = document.createElement("div"); t.innerHTML = html(e ? e.now : s); for (const c of [...t.childNodes]) { if (c.nodeType !== 1) { if (!c.data?.trim()) continue; const w = mk("p", c.data); w.dataset.s = i; D.append(w); continue; } c.dataset.s = i; if (e) c.classList.add("ed"); D.append(c); } });
  B = sort(D); words(D); quiet(D); links(D, path); draw(); if (editing) arm(); tray();
}
function arm() { for (const b of $("doc").children) if (b.dataset.s && b.tagName !== "HR") { b.tabIndex = 0; b.classList.add("can"); } }
function open(i) {
  document.querySelector(".pen .no")?.click(); const s = S[i], e = E.find(e => e.was === s), at = [...$("doc").children].filter(b => b.dataset.s === String(i)); if (!at.length) return;
  const p = mk("div", null, "pen"), t = mk("textarea", e ? e.now : s), w = mk("input"), c = mk("ul"), r = mk("div", null, "rw"); t.value = e ? e.now : s; t.setAttribute("aria-label", "The passage"); w.value = e?.why || ""; w.placeholder = "Why? One line."; w.setAttribute("aria-label", "Why?"); w.maxLength = 300; c.setAttribute("role", "status");
  const fit = () => { t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; }, look = () => { fit(); const L = check(s, t.value); c.replaceChildren(...L.map(x => mk("li", x))); };
  const yes = mk("button", "Keep this change"), no = mk("button", "Close", "no"), back = mk("button", "Put it back"); no.onclick = () => { p.remove(); at.forEach(b => b.classList.remove("under")); at[0].focus?.({ preventScroll: true }); };
  const save = now => { E = E.filter(e => e.was !== s); if (now.trim() !== s.trim()) E.push({ was: s, now: now.trim(), why: w.value.trim() }); keepE(); p.remove(); build(); const b = $("doc").querySelector(`[data-s="${i}"]`); b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: "center" }); };
  yes.onclick = () => save(t.value); back.onclick = () => save(s); r.append(yes, ...(e ? [back] : []), no); if (e) p.append(changed(e)); p.append(t, c, w, r); at.forEach(b => b.classList.add("under")); at[at.length - 1].after(p); t.oninput = look; look(); t.focus(); p.onkeydown = k => { if (k.key === "Escape") no.click(); };
}
async function sha(t) { const h = await crypto.subtle?.digest("SHA-256", new TextEncoder().encode(t)); return h ? [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 12) : "unknown"; }
async function letter() {
  const L = [`An edit offered from [the reader](https://cocivium.github.io/CoAcademy/read/?d=${path}&for=3).`, "", `reader-edit: ${path}`, `page as it was: ${await sha(FULL)}`, ""];
  E.forEach((e, i) => { const c = check(e.was, e.now); L.push(`### Change ${i + 1}`, "", `**Why:** ${e.why || "(no reason given)"}`, "", "~~~~diff", ...e.was.split("\n").map(x => "- " + x), ...e.now.split("\n").map(x => "+ " + x), "~~~~", ...(c.length ? ["", "Said while it was being written: " + c.join(" ")] : []), ""); });
  L.push("### Who has looked?", "", "*Three is a good number: a person, an AI of a different make, and somebody inclined to disagree. Best if they look before they read each other. Not a rule.*", "", "- [ ]", "- [ ]", "- [ ]"); return L.join("\n");
}
function tray() {
  const T = $("tray"); T.hidden = !editing; if (!editing) return; const lost = E.filter(e => !S.includes(e.was)), n = E.length; T.replaceChildren(); const m = mk("p", n ? `${n} change${n === 1 ? "" : "s"}, in this browser only.` : "Touch a passage to change it."); m.id = "tm"; T.append(m);
  if (lost.length) { m.textContent += ` The page has moved on since you wrote ${lost.length === 1 ? "one of them" : lost.length + " of them"}.`; }
  if (n) { const r = mk("div", null, "rw"), o = mk("button", "Offer them", "go"), c = mk("button", "Copy"), x = mk("button", "Throw them away"); o.onclick = async () => { const b = await letter(), u = "https://github.com/CoCivium/CoCivium/issues/new?title=" + encodeURIComponent("An edit to " + path.split("/").pop()) + "&body="; let long = (u + encodeURIComponent(b)).length > 7500; if (long) { try { await navigator.clipboard.writeText(b); m.textContent = "Too long for a link, so it has been copied. Paste it into the page that opens."; } catch { m.textContent = "Too long for a link. Press Copy, then paste it into the page that opens."; } } window.open(u + encodeURIComponent(long ? "(paste here)" : b), "_blank", "noopener"); };
    c.onclick = async () => { try { await navigator.clipboard.writeText(await letter()); m.textContent = "Copied. Send it to anybody."; } catch { m.textContent = "This browser would not let us copy."; } }; let sure = 0; x.onclick = () => { if (!sure++) { x.textContent = "Really?"; return; } E = []; keepE(); build(); }; r.append(o, c, x); T.append(r, mk("p", "Offering opens GitHub, where everybody can see it. Nothing leaves until you press the button there, and the page changes only when people agree.", "sm")); }
  T.append(others);
}
const others = mk("div");
async function neighbours() { try { const r = await (await fetch("https://api.github.com/search/issues?per_page=5&q=" + encodeURIComponent(`repo:CoCivium/CoCivium is:issue is:open in:body "reader-edit: ${path}"`))).json(); others.replaceChildren(); if (r.items?.length) { others.append(mk("p", `${r.total_count} other${r.total_count === 1 ? " offer" : " offers"} for this page:`)); for (const x of r.items) { const a = mk("a", `${x.title}, by ${x.user?.login}`), p = mk("p"); a.href = /^https:\/\/github\.com\//.test(x.html_url) ? x.html_url : "#"; p.append(a); others.append(p); } } } catch { } }
function mode() {
  const b = $("sw"), T = mk("div"); T.id = "tray"; T.hidden = true; document.body.append(T); b.hidden = false; try { const k = JSON.parse(localStorage.getItem(KEY()) || "[]"); if (Array.isArray(k)) E = k.filter(e => typeof e?.was === "string" && typeof e?.now === "string").slice(0, 60); } catch { }
  b.onclick = () => { editing = !editing; b.setAttribute("aria-checked", editing); $("swt").textContent = editing ? "Editing" : "Reading"; document.body.classList.toggle("editing", editing); const y = scrollY; if (editing) { lv = "3"; neighbours(); } build(); scrollTo(0, y); };
  $("doc").addEventListener("click", e => { if (!editing || e.target.closest("a,button,.pen,textarea,input") || getSelection().toString()) return; const c = e.target.closest("#doc>[data-s]"); if (c) open(+c.dataset.s); }); $("doc").addEventListener("keydown", e => { if (editing && e.key === "Enter" && e.target.matches("#doc>[data-s]")) { e.preventDefault(); open(+e.target.dataset.s); } });
}

function draw() {
  document.querySelectorAll(".fold").forEach(f => f.remove()); let run = [], hid = {}, n = 0;
  const end = () => { if (!run.length) return; const group = run, k = [...new Set(group.map(b => NAME[b.dataset.k]))], f = document.createElement("button"); f.type = "button"; f.className = "fold"; f.textContent = `${group.length} ${group.length === 1 ? "passage" : "passages"} folded: ${k.join("; ").toLowerCase()}. Open`; f.onclick = () => { group.forEach(b => b.hidden = false); group[0].tabIndex = -1; group[0].focus(); f.remove(); }; group[0].before(f); run = []; };
  let last = null; for (const b of B) { const ok = shown(b.dataset, lv); b.hidden = !ok; if (last && last.nextElementSibling !== b) end(); if (!ok) { run.push(b); n++; hid[b.dataset.k] = (hid[b.dataset.k] || 0) + 1; } else end(); last = b; } end();
  $("count").textContent = n ? `${n} of ${B.length} passages are folded. Each fold says what it is, and opens.` : `All ${B.length} passages are open.`;
  document.querySelectorAll("#lv button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === lv)); $("gh").href = HUB + path;
  const u = new URL(location); u.searchParams.set("for", lv); history.replaceState(null, "", u); document.querySelectorAll('#doc a[href^="?d="]').forEach(a => a.href = a.getAttribute("href").replace(/for=\d/, "for=" + lv));
}
async function start() {
  for (const [v, t] of WHAT) { const b = document.createElement("button"); b.type = "button"; b.dataset.v = v; b.textContent = t; b.onclick = () => { lv = v; path ? draw() : list(); }; $("lv").append(b); }
  if (!path) return list(); $("home").hidden = true;
  if (!/^[\w-]+(\/[\w-]+)*\.md$/.test(path)) { $("doc").textContent = "That is not the name of one of our pages."; return; }
  try { const r = await fetch(RAW + path); if (!r.ok) throw 0; FULL = await r.text(); S = cut(FULL); }
  catch { $("doc").innerHTML = ""; $("doc").textContent = "This page could not be fetched just now. It is also on GitHub, by the link above."; $("gh").href = HUB + path; return; }
  try { TERMS = await (await fetch("terms.json")).json(); } catch { }
  $("bar").hidden = false; terms(); mode(); build(); if (!$("doc").querySelector(".qw")) $("tw").hidden = true; document.title = ($("doc").querySelector("h1")?.textContent || "A page") + ", CoCivium"; if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
function list() { $("bar").hidden = false; $("count").textContent = "Your choice goes with you to every paper below."; $("gh").parentElement.hidden = true; document.querySelectorAll("#lv button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === lv)); document.querySelectorAll("#home li a").forEach(a => { const u = new URL(a.href); u.searchParams.set("for", lv); a.href = u.search; }); }
start();
