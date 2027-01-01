"""The same song, to hold: python tile.py "WE ARE HERE" out.stl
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
if __name__ == "__main__":
    m = make(sys.argv[1]); assert m.is_watertight and m.body_count == 1 and read(m) == sys.argv[1]; m.export(sys.argv[2]); print("size in mm", [round(float(v), 1) for v in m.extents], "volume cm3", round(m.volume / 1000, 1), "reads:", read(m))
