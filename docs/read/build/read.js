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
  try { const r = await fetch(RAW + path); if (!r.ok) throw 0; $("doc").innerHTML = DOMPurify.sanitize(marked.parse(await r.text()), { FORBID_TAGS: ["style", "form", "input", "iframe"], FORBID_ATTR: ["style"] }); }
  catch { $("doc").innerHTML = ""; $("doc").textContent = "This page could not be fetched just now. It is also on GitHub, by the link above."; $("gh").href = HUB + path; return; }
  try { TERMS = await (await fetch("terms.json")).json(); } catch { }
  B = sort($("doc")); words($("doc")); quiet($("doc")); links($("doc"), path); if ($("doc").querySelector(".qw")) terms(); document.title = ($("doc").querySelector("h1")?.textContent || "A page") + ", CoCivium"; $("bar").hidden = false; draw(); if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
function list() { $("bar").hidden = false; $("count").textContent = "Your choice goes with you to every paper below."; $("gh").parentElement.hidden = true; document.querySelectorAll("#lv button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === lv)); document.querySelectorAll("#home li a").forEach(a => { const u = new URL(a.href); u.searchParams.set("for", lv); a.href = u.search; }); }
start();
