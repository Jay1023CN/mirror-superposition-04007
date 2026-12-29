"""Independent check of a mirror-lab/1 download. Python 3.9+, standard library."""
import csv
import itertools
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INPUT = json.loads((ROOT / "02/atoms.json").read_text(encoding="utf-8"))
SLOTS = ("c", "br", "cl", "f", "h")
TIPS = SLOTS[1:]
TOL = 1e-5


class Invalid(ValueError):
    pass


def require(ok, message):
    if not ok:
        raise Invalid(message)


def near(a, b, what, tol=TOL):
    require(isinstance(a, (int, float)) and math.isfinite(a) and abs(a-b) <= tol,
            f"{what}  got {a}  need {b} ± {tol}")


def vector(a, b, what, tol=TOL):
    require(len(a) == len(b), what + " dimension")
    for x, y in zip(a, b):
        near(x, y, what, tol)


def sub(a, b):
    return [x-y for x, y in zip(a, b)]


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def transform(matrix, point):
    return [dot(row, point) for row in matrix]


def det(m):
    (a, b, c), (d, e, f), (g, h, i) = m
    return a*(e*i-f*h) - b*(d*i-f*g) + c*(d*h-e*g)


def rotation(block, key):
    r = block["rotation"]
    require(len(r) == 3 and all(len(row) == 3 for row in r), key + " matrix shape")
    near(det(r), 1, key + " determinant (proper rotations only)")
    for i, a in enumerate(r):
        for j, b in enumerate(r):
            near(dot(a, b), int(i == j), key + " orthogonality")
    w, x, y, z = block["pose"]
    near(w*w+x*x+y*y+z*z, 1, key + " quaternion norm")
    from_q = (
        (1-2*(y*y+z*z), 2*(x*y-w*z), 2*(x*z+w*y)),
        (2*(x*y+w*z), 1-2*(x*x+z*z), 2*(y*z-w*x)),
        (2*(x*z-w*y), 2*(y*z+w*x), 1-2*(x*x+y*y)),
    )
    for row, actual in zip(r, from_q):
        vector(row, actual, key + " quaternion/matrix")
    return r


def inputs():
    require(INPUT["reflect"] == "x" and INPUT["divisorSquared"] == 3, "input convention")
    expected = [(0,0,0), (1,1,1), (1,-1,-1), (-1,1,-1), (-1,-1,1)]
    atoms = INPUT["atoms"]
    require([x["id"] for x in atoms] == list(SLOTS), "input slots")
    require([tuple(x["vector"]) for x in atoms] == expected, "input coordinates")
    require([a["element"] for a in atoms] == ["C","Br","Cl","F","H"], "input labels")
    require(INPUT["control"] == {"replace": "f", "with": "H"}, "input replacement")
    with (ROOT / "02/bonds.csv").open(encoding="utf-8", newline="") as handle:
        edges = [(row["center"],row["terminal"],row["order"]) for row in csv.DictReader(handle)]
    require(sorted(edges) == sorted(("c",k,"1") for k in TIPS), "input bonds")
    return {a["id"]: [x/math.sqrt(3) for x in a["vector"]] for a in atoms}


def global_fit(report, a, b, orders, actual):
    # For these regular tetrahedra sum(v v^T) = 4I/3. Reconstruct each
    # orthogonal correspondence directly from its two coordinate clouds.
    floors = []
    for order in orders:
        q = [[.75*sum(b[j][u]*a[i][v] for i,j in zip(TIPS,order))
              for v in range(3)] for u in range(3)]
        for i,j in zip(TIPS,order):
            vector(transform(q,a[i]), b[j], "mapping "+i)
        near(abs(det(q)), 1, "correspondence determinant")
        rmsd = math.sqrt(sum(math.dist(a[i],b[j])**2 for i,j in zip(TIPS,order))/4)
        name = "bySlot" if order==TIPS else "byExchange"
        near(report[name], rmsd, name)
        near(rmsd**2, 2-2*sum(q[k][k] for k in range(3))/3, "trace identity")
        floors.append(0.0 if det(q)>0 else 2/math.sqrt(3))
        if order != TIPS:
            volume = det([sub(b[k],b[order[3]]) for k in order[:3]])
            near(report["exchangedTriple"],volume,"triple after H exchange")
    if len(orders) == 1:
        require(report["byExchange"] is None and report["exchangedTriple"] is None,
                "unavailable H exchange")
    near(report["rmsd"],actual,"overall RMSD")
    near(report["minimum"],min(floors),"minimum over all rotations and permutations")
    require(report["possible"] is (min(floors)==0), "global decision")
    require(actual+TOL>=min(floors),"below analytic bound")


def check(data):
    require(data["schema"] == "mirror-lab/1" and data["unit"] == INPUT["unit"], "format")
    require(data["epsilon"] == TOL, "match threshold")
    require(data["formula"] in ("CHBrClF", "CH2BrCl"), "specimen")
    control = data["formula"] == "CH2BrCl"
    swapped = data["swappedLabels"]
    require(isinstance(swapped, bool) and (not swapped or control), "label mode")
    species = {a["id"]: a["element"] for a in INPUT["atoms"]}
    if control:
        species["f"] = "H"
    raw = inputs()
    view = data["projection"]
    require(view["kind"] == "orthographic", "projection type")
    camera = rotation(view, "camera")
    scale = view["pxPerBond"]
    require(math.isfinite(scale) and scale > 0, "scale")
    w, h = view["sizeCSS"]
    layout = view["layout"]
    require(layout in ("split", "single", "overlay"), "layout")
    if layout == "single":
        require(view["shown"] in (["A"], ["B"]), "shown on mobile")
    else:
        require(view["shown"] == ["A", "B"], "both models required")
    points, labels, pixels, triples = {}, {}, {}, []
    for key, sign in [("A", 1), ("B", -1)]:
        model = data["models"][key]
        r = rotation(model, key)
        origin = model["centerCSS"]
        x0 = (.25 if key == "A" else .75) if layout == "split" else .5
        near(origin[0], w*x0, key+" anchor x", .01)
        require(0 < origin[1] < h, key+" anchor y")
        slots = {a["slot"]: a for a in model["atoms"]}
        require(len(model["atoms"]) == 5 and set(slots) == set(SLOTS), key + " slots")
        model_labels = dict(species)
        if control:
            model_labels["f"], model_labels["h"] = ("H₂","H₁") if key=="B" and swapped else ("H₁","H₂")
        p = points[key] = {}
        labels[key] = model_labels
        for slot in SLOTS:
            node = slots[slot]
            tag = key+"."+slot
            require(node["element"] == species[slot] and node["label"] == model_labels[slot], tag+" identity")
            radius = INPUT["markers"][species[slot]]["radius"]
            near(node["radius"], radius, tag+" radius")
            x, y, z = raw[slot]
            expected = transform(r, (x*sign, y, z))
            p[slot] = node["xyz"]
            vector(p[slot], expected, tag+" coordinates")
            eye = transform(camera, p[slot])
            vector(node["eye"], eye, tag+" camera")
            px = [origin[0]+scale*eye[0], origin[1]-scale*eye[1]]
            vector(node["screenCSS"], px, tag+" screen", .01)
            pixels[key,slot] = px
        for a, b in itertools.combinations(SLOTS, 2):
            near(math.dist(p[a],p[b]), math.dist(raw[a],raw[b]), key+" rigid "+a+"-"+b)
        for a,b in itertools.combinations(TIPS,2):
            near(dot(p[a],p[b]), -1/3, key+" angle cosine")
        value = det([sub(p[k],p["h"]) for k in TIPS[:-1]])
        near(value, sign*16/(3*math.sqrt(3)), key+" oriented volume")
        near(model["triple"], value, key+" reported volume")
        triples.append(value)
    near(data["models"]["A"]["centerCSS"][1], data["models"]["B"]["centerCSS"][1], "anchor y")
    a, b = points["A"], points["B"]
    rows = data["pairs"]
    require(len(rows) == 4 and [p["a"] for p in rows] == list(TIPS), "A correspondence")
    require({p["b"] for p in rows} == set(TIPS), "B must be a bijection")
    distances = []
    for pair in rows:
        i,j = pair["a"],pair["b"]
        require(pair["element"] == species[i] == species[j], "cross-element match")
        require(pair["labelA"] == labels["A"][i] and pair["labelB"] == labels["B"][j], "displayed pair")
        vector(pair["delta"], sub(b[j],a[i]), "delta "+i)
        d = math.dist(a[i],b[j])
        near(pair["distance"], d, "distance "+i)
        camera_delta = transform(camera, sub(a[i],b[j]))
        near(pair["projected"], math.hypot(*camera_delta[:2]), "projected "+i)
        near(pair["depth"], abs(camera_delta[2]), "depth "+i)
        distances.append(d)
    # Enumerate all element-preserving bijections. No branch depends on the displayed H numbers.
    orders = [order for order in itertools.permutations(TIPS)
              if all(species[i] == species[j] for i,j in zip(TIPS,order))]
    best = min(sum(math.dist(a[i],b[j])**2 for i,j in zip(TIPS,order)) for order in orders)
    near(sum(d*d for d in distances), best, "nonminimal element pairing", 1e-9)
    global_fit(data["fit"], a, b, orders, math.sqrt(best/4))
    require(data["matched"] == sum(d <= TOL for d in distances), "match count")
    locks = data["locks"]
    require(len(locks) <= 2 and all(len(set(col)) == len(locks) for col in zip(*locks)), "duplicate lock")
    for i,j in locks:
        require(i in TIPS and j in TIPS and species[i] == species[j], "lock identity")
        near(math.dist(a[i],b[j]), 0, "locked bond")
    measure = data["measurement"]
    if measure is not None:
        u,v = (points[g][k] for g,k in measure["endpoints"])
        near(measure["distance"], math.dist(u,v), "measured distance")
    return points, pixels, triples, distances


def inspect(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    _, _, triples, distances = check(data)
    values = " ".join(f"{d:.8f}" for d in distances)
    print(f"PASS {Path(path).name}  T {triples[0]:+.8f} {triples[1]:+.8f}  d {values}  {data['matched']}/4")
    return data


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Usage: python3 04/check.py path/to/export.json [...]")
    passed = True
    for filename in sys.argv[1:]:
        try:
            inspect(filename)
        except (ValueError, TypeError, IndexError, KeyError, OSError) as error:
            print(f"REJECT {Path(filename).name}  {error}")
            passed = False
    sys.exit(0 if passed else 1)
