"""The same song, to hold: python tile.py "WE ARE HERE" out.stl      or out.3mf, for five colours
Each bar is one note. The lowest bar is 0 and the highest is 15, half a millimetre for each step. Begin at the end with the hole. Needs: trimesh, manifold3d."""
import sys, trimesh
PITCH, BAR, DEEP, BASE, LOW, STEP, HEAD, TAIL = 4, 3, 30, 2.4, 1, .5, 14, 4
def notes(s): b = list(s.encode()); b.append(sum(b) % 256); return [h for x in b for h in (x >> 4, x & 15)]
def box(x, y, z, w, d, h): m = trimesh.creation.box((w, d, h)); m.apply_translation((x + w / 2, y + d / 2, z + h / 2)); return m
def make(s):
    n = notes(s); long = HEAD + PITCH * len(n) + TAIL
    hole = trimesh.creation.cylinder(radius=2.5, height=20, sections=64); hole.apply_translation((7, DEEP / 2, 0))
    body = trimesh.boolean.union([box(0, 0, 0, long, DEEP, BASE)] + [box(HEAD + i * PITCH, 3, BASE - .2, BAR, DEEP - 6, LOW + STEP * k + .2) for i, k in enumerate(n)], engine="manifold")
    return trimesh.boolean.difference([body, hole], engine="manifold")
def read(m):          # from the finished shape, by dropping a line onto every bar
    x = HEAD + BAR / 2; out = []
    while x < m.bounds[1][0] - TAIL: z = m.ray.intersects_location([[x, DEEP / 2 + .137, 99]], [[0, 0, -1]])[0][:, 2].max(); out.append(round((z - BASE - LOW) / STEP)); x += PITCH
    b = [a * 16 + c for a, c in zip(out[::2], out[1::2])]; assert b and sum(b[:-1]) % 256 == b[-1], "misread"; return bytes(b[:-1]).decode()
COLOURS = [("Plate", "#1E1B2B"), ("Low", "#8E4B6B"), ("Middle low", "#D9795D"), ("Middle high", "#E8B45A"), ("High", "#5FA79B")]
def coloured(s, out):          # the same shape in five colours, one part for each: the plate, then notes 0-3, 4-7, 8-11 and 12-15. Ridges stand on the plate and don't sink into it
    import zipfile
    n = notes(s); plate = make(s); plate = trimesh.boolean.intersection([plate, box(-1, -1, -1, 9999, 99, BASE + 1)], engine="manifold"); parts = [plate]
    for q in range(4): r = [box(HEAD + i * PITCH, 3, BASE, BAR, DEEP - 6, LOW + STEP * k) for i, k in enumerate(n) if k // 4 == q]; parts.append(trimesh.util.concatenate(r) if r else None)
    x = ['<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">CoSong tag</metadata><resources><basematerials id="1">' + "".join(f'<base name="{a}" displaycolor="{c}FF"/>' for a, c in COLOURS) + "</basematerials>"]; ids = []
    for i, m in enumerate(parts):
        if m is None: continue
        ids.append(i + 2); x.append(f'<object id="{i + 2}" name="{COLOURS[i][0]}" type="model" pid="1" pindex="{i}"><mesh><vertices>' + "".join('<vertex x="%.4f" y="%.4f" z="%.4f"/>' % tuple(v) for v in m.vertices) + "</vertices><triangles>" + "".join('<triangle v1="%d" v2="%d" v3="%d"/>' % tuple(f) for f in m.faces) + "</triangles></mesh></object>")
    x.append('<object id="9" name="CoSong tag" type="model"><components>' + "".join(f'<component objectid="{i}"/>' for i in ids) + '</components></object></resources><build><item objectid="9"/></build></model>')
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
        z.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>')
        z.writestr("3D/3dmodel.model", "".join(x))
    return parts
if __name__ == "__main__":
    if sys.argv[2].endswith(".3mf"): print("colours:", sum(p is not None for p in coloured(sys.argv[1], sys.argv[2]))); sys.exit()
    m = make(sys.argv[1]); assert m.is_watertight and m.body_count == 1 and read(m) == sys.argv[1]; m.export(sys.argv[2]); print("size in mm", [round(float(v), 1) for v in m.extents], "volume cm3", round(m.volume / 1000, 1), "reads:", read(m))
