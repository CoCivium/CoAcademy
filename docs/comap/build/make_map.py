"""Makes map.json from a clone of CoCivium/CoCivium: every public page, every link between two pages, the sentence that holds the link, and the day each page was born.
  python make_map.py <clone> <map.json>          needs numpy and git. Nothing is invented: a place without links is shown without links."""
import collections, glob, hashlib, json, os, re, subprocess, sys
import numpy as np
root, out = sys.argv[1], os.path.abspath(sys.argv[2]); os.chdir(root)
SKIP = {"Sources", "Handoffs", "SESSION_DELTAS", "Receipts", "coall-history", "Archive", "broadcasts", "Journal", "Recovery", "Submissions", "Outreach", "Updates"}          # records and drafts, not places to visit
NAME = {"Architecture": "How things fit", "Whitepapers": "Papers", "Books": "Books", "CoSeeds": "Seeds", "Operations": "Daily work", "Business": "Making a living", "Evolution": "Growing", "Concepts": "Ideas", "Public": "Out in the open", "Strategy": "Which way", "Patterns": "Patterns", "FU": "FU, the home AI", "Onramp": "Ways in", "Research": "Looking things up", "coterms": "Our words", "Academic": "For academics"}
F = [f for f in glob.glob("docs/**/*.md", recursive=True) if f.split("/")[1] not in SKIP]; F.sort(); ix = {os.path.normpath(f): i for i, f in enumerate(F)}
born = {}
for l in subprocess.run(["git", "log", "--diff-filter=A", "--name-only", "--format=@%as", "--reverse", "--", "docs"], capture_output=True, text=True, check=True).stdout.splitlines():
    if l.startswith("@"): day = l[1:]
    elif l: born.setdefault(l, day)
plain = lambda s: " ".join(re.sub(r"[*_`>#|]", "", re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", s)).split())
def cut(s, n): return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "..."
N, E, DEEP, SAYS = [], {}, [], []
for i, f in enumerate(F):
    t = open(f, encoding="utf-8", errors="ignore").read(); t = re.sub(r"^---\n.*?\n---\n", "", t, flags=re.S); t = re.sub(r"^\[!\[A small map of this page's place.*$", "", t, flags=re.M); h = re.search(r"^#\s+(.+)$", t, re.M); title = plain(h[1]) if h else os.path.basename(f)[:-3].replace("_", " ")
    body = [plain(p) for p in re.split(r"\n\s*\n", t) if not re.match(r"\s*(#|\||```|[-*] |>|<|\*[^*]|\*\*[A-Z][^*]*:\*\*)", p)]; first = next((p for p in body if len(p.split()) >= 10), "")
    N.append({"t": cut(re.sub(r"\s*\(?R\d+\)?$", "", title), 80), "f": f, "c": f.split("/")[1] if f.count("/") > 1 else "Front page", "b": born.get(f, day), "s": cut(first, 220)})
    bits = re.split(r"^#{2,4}\s+(.+)$", re.sub(r"```.*?```", "", t, flags=re.S), flags=re.M); count = lambda x: len(re.findall(r"[.!?](?:\s|$)", x))          # the parts of the page, and how many sentences each holds
    DEEP.append([count(bits[0])] + [[cut(plain(a), 70), count(b)] for a, b in zip(bits[1::2], bits[2::2])]); W = set(re.findall(r"\bCo[A-Z][A-Za-z]{2,}\b", t)); SAYS.append((W if len(W) < 90 else set()) | {u.rstrip("/.,") for u in re.findall(r"https?://[^\s)\]>\"'`|]+", t) if "cocivium" not in u.lower() and u.count("/") > 2})          # a list of all our words would join itself to everything
    for m in re.finditer(r"\[([^\]]*)\]\(([^)#\s]+)", t):
        u = m[2].replace("https://github.com/CoCivium/CoCivium/blob/main/", "/"); u = os.path.normpath(u[1:] if u.startswith("/") else os.path.join(os.path.dirname(f), u)); j = ix.get(u)
        if j is None or j == i: continue
        a, b = t.rfind("\n", 0, m.start()) + 1, t.find("\n", m.end()); line = plain(t[a:b if b > 0 else None]); near = plain(m[1]); S = re.split(r"(?<=[.!?])\s+", line); E.setdefault((i, j), cut(next((x for x in S if near and near in x), line), 200))
# the second kind of thread: two pages that use the same rare word of ours. A word on many pages says nothing, so only words on 2 to 7 pages count, and each page keeps its rarest dozen. An outside source that two pages both point to counts in the same way
use = collections.defaultdict(list); [use[w].append(i) for i, W in enumerate(SAYS) for w in W]; pairs = {}
for w, I in use.items():
    if 2 <= len(I) <= 7: [pairs.setdefault((a, b), []).append(w) for k, a in enumerate(I) for b in I[k + 1:] if (a, b) not in E and (b, a) not in E]
full = collections.Counter(); K = []
shared = lambda a, b: sorted((w for w in SAYS[a] & SAYS[b] if not w.startswith("http") and len(use[w]) <= 60), key=lambda w: (len(use[w]), w))[:7]          # what two joined pages have in common: the strands of the braid
for (a, b), W in sorted(pairs.items(), key=lambda x: (-sum(1 / len(use[w]) for w in x[1]), x[0])):
    if full[a] < 12 and full[b] < 12: full[a] += 1; full[b] += 1; K.append([a, b, sorted(W, key=lambda w: (len(use[w]), w))[0], shared(a, b)])
c = [n["c"] for n in N]; C = [k for k, _ in collections.Counter(c).most_common()]; rng = np.random.default_rng(7); cen = {k: np.array([np.cos(q * 2.399963) * np.sqrt(1 - z * z), z * .62, np.sin(q * 2.399963) * np.sqrt(1 - z * z)]) * 74 for q, k in enumerate(C) for z in [1 - 2 * (q + .5) / len(C)]}
deg = np.zeros(len(N)); P = np.array([cen[k] for k in c]) + rng.normal(0, 14, (len(N), 3)); I = np.array(list(E)).reshape(-1, 2)
for i, j in I: deg[i] += 1; deg[j] += 1
for step in range(420):          # springs between linked pages, a gentle pull to its own cloud, and elbow room
    h = 1 - step / 420; D = P[:, None] - P[None]; d2 = (D ** 2).sum(-1) + 4; G = (D / d2[..., None] * 34 * (d2 < 1600)[..., None]).sum(1) + (np.array([cen[k] for k in c]) - P) * .045; v = P[I[:, 1]] - P[I[:, 0]]; L = np.linalg.norm(v, axis=1, keepdims=True) + 1e-6; pull = v * (1 - 13 / L) * .07 / np.sqrt(np.maximum(1, np.minimum(deg[I[:, 0]], deg[I[:, 1]])))[:, None]; np.add.at(G, I[:, 0], pull); np.add.at(G, I[:, 1], -pull); W = np.array([k[:2] for k in K]); v = (P[W[:, 1]] - P[W[:, 0]]) * .006; np.add.at(G, W[:, 0], v); np.add.at(G, W[:, 1], -v); P += np.clip(G, -4, 4) * h
P -= P.mean(0); P *= 104 / np.percentile(np.linalg.norm(P, axis=1), 99)
for n, p, g in zip(N, P, deg): n["p"] = [round(float(x), 1) for x in p]; n["d"] = int(g)
json.dump({"made": day, "from": subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip(), "clouds": [{"k": k, "n": NAME.get(k, k)} for k in C], "nodes": N, "links": [[int(a), int(b), s, shared(a, b)] for (a, b), s in E.items()], "words": K, "counts": {"parts": sum(len(d) - 1 for d in DEEP), "sentences": sum(d[0] + sum(x[1] for x in d[1:]) for d in DEEP)}}, open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump(DEEP, open(os.path.join(os.path.dirname(out), "deep.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(K), "shared words,", sum(len(d) - 1 for d in DEEP), "parts;", len(N), "pages,", len(E), "links,", len(C), "clouds, first day", min(n["b"] for n in N), "last", max(n["b"] for n in N), "reach", round(float(np.linalg.norm(P, axis=1).max())))
