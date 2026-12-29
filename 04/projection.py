"""Compare a checked download to a separate readback of the actual WebGL silhouette and SVG."""
from pathlib import Path
from math import dist, hypot
import json
import sys
from check import check, require, near, vector


def circle(points):
    # Center the normal equations of (x-u)^2 + (y-v)^2 = r^2.
    n = len(points)
    require(n >= 10, "too few exposed edge samples to locate center")
    x0, y0 = [sum(column)/n for column in zip(*points)]
    xx = xy = yy = xz = yz = 0
    for a,b in points:
        x,y = a-x0,b-y0
        z = (x*x+y*y)*.5
        xx += x*x
        xy += x*y
        yy += y*y
        xz += x*z
        yz += y*z
    determinant = xx*yy-xy*xy
    require(determinant > 1e-3, "degenerate contour")
    center = (x0+(xz*yy-yz*xy)/determinant, y0+(yz*xx-xz*xy)/determinant)
    radius = sum(dist(p,center) for p in points)/n
    return center, radius


def silhouette(edges, text_center, radius):
    # The letter locates the search region. Refine from raster edges only.
    region = [p for p in edges if abs(dist(p,text_center)-radius) <= max(4,radius*.16)]
    center, radius = circle(region)
    for tolerance in (2.5,1.25):
        clean = [p for p in region if abs(dist(p,center)-radius) <= tolerance]
        center, radius = circle(clean)
    return center, radius


def compare(data, sample):
    _, pixel, _, _ = check(data)
    view = data["projection"]
    origin = view["originCSS"]
    left,top,w,h = sample["box"]
    vector([left,top],origin,"CSS origin",.01)
    vector([w,h],view["sizeCSS"],"CSS dimensions",.01)
    bw,bh = sample["buffer"]
    def contour(name):
        return [(x*w/bw, (y+.5)*h/bh) for y,*cuts in sample[name] for x in cuts]
    edges = contour("edges")
    blue = contour("blueEdges")
    keys = ["B"] if view["layout"]=="overlay" else view["shown"]
    nodes = {(k,a["slot"]):a for k in keys for a in data["models"][k]["atoms"]}
    errors, seen = [], set()
    require(len(sample["letters"])==len(sample["centers"]), "one color sample per letter")
    for (label,x,y),rgba in zip(sample["letters"],sample["centers"]):
        xy = (x-left,y-top)
        key = min((k for k,a in nodes.items() if a["label"] == label),
                  key=lambda k: dist(xy,pixel[k]))
        require(key not in seen,"duplicate label "+label)
        seen.add(key)
        near(dist(xy,pixel[key]),0,"SVG atom center "+label,2)
        node = nodes[key]
        radius = node["radius"]*view["pxPerBond"]
        # A small white H in front of a larger blue F has no external alpha
        # boundary. Measure its inner colour edge and the rear outline separately.
        over = [k for k in nodes if dist(pixel[k],pixel[key])<.01 and k!=key]
        inner = bool(over) and node["element"]=="H"
        if over:
            red,green,blue_channel,alpha = rgba
            is_blue = blue_channel-red>35 and blue_channel-green>15
            require(alpha>=128 and is_blue==(node["element"]=="F"), "occlusion color "+label)
        if inner:
            outer = nodes[over[0]]["radius"]*view["pxPerBond"]
            rear, outer_size = silhouette(edges,xy,outer)
            near(outer_size,outer,"rear radius",2)
            near(dist(rear,pixel[over[0]]),0,"rear circle center",2)
            errors.append(dist(rear,pixel[over[0]]))
        center, size = silhouette(blue if inner else edges,xy,radius)
        near(size,radius,"radius "+label,2)
        error = dist(center,pixel[key])
        near(error,0,"WebGL center "+label,2)
        errors.append(error)
    # Determine the front sphere independently when two projected centers coincide.
    for key,a in nodes.items():
        covering = [k for k in nodes if dist(pixel[k],pixel[key])<.01]
        top_key = max(covering,key=lambda k:nodes[k]["eye"][2]+nodes[k]["radius"])
        require((key in seen)==(key==top_key),"front/back label "+str(key))
    visible = view["shown"]
    anchors = [v for (k,_),v in pixel.items() if k in visible]
    rows = data["pairs"]
    for i,row in enumerate(rows):
        label,screen,depth,space = sample["readings"][i]
        expected = row["labelA"] if row["labelA"]==row["labelB"] else row["labelA"]+"–"+row["labelB"]
        require(label==expected,"pair label")
        for key,value in (("projected",screen),("depth",depth),("distance",space)):
            near(float(value),row[key],key+" display",.000501)
    required = {i for i,row in enumerate(rows,1) if row["distance"]>1e-5} if view["layout"]=="overlay" else set()
    require({r[0] for r in sample["rays"]} == required, "missing ray")
    require({r[0] for r in sample["tags"]} == required, "missing offset label")
    ray_errors = []
    for i,x,y,u,v in sample["rays"]:
        row = rows[i-1]
        for endpoint,k,slot in [((x-left,y-top),"A",row["a"]),((u-left,v-top),"B",row["b"])]:
            d = dist(endpoint,pixel[k,slot])
            near(d,0,f"line {i} end {k}",2)
            ray_errors.append(d)
    boxes = []
    for i,x,y,u,v in sample["tags"]:
        for a,b in anchors:
            dx = max(x-left-a,0,a-u+left)
            dy = max(y-top-b,0,b-v+top)
            require(hypot(dx,dy)>8,"offset label over grab point")
        for x1,y1,u1,v1 in boxes:
            require(u<=x1 or u1<=x or v<=y1 or v1<=y,"offset labels overlap")
        boxes.append((x,y,u,v))
    return len(errors),max(errors),len(ray_errors),max(ray_errors,default=0)


def inspect(download,readback):
    data, sample = [json.loads(Path(p).read_text(encoding="utf-8")) for p in (download,readback)]
    count,worst,ends,ray = compare(data,sample)
    print(f"PASS {Path(download).name}  {count} raster centers max {worst:.4f} CSS px  "
          f"{ends} SVG ends max {ray:.4f} CSS px")
    return count,worst,ends,ray


if __name__ == "__main__":
    if len(sys.argv)!=3:
        sys.exit("Usage: python3 04/projection.py export.json readback.json")
    inspect(*sys.argv[1:])
