"""Rebuild two deliberately invalid examples outside the source package."""
from pathlib import Path
from copy import deepcopy
from math import hypot, sqrt
import json
import sys

BASE = Path(__file__).resolve().parent / "evidence" / "poses"


def incorrect_cases():
    mirror = json.loads((BASE/"side.json").read_text(encoding="utf-8"))
    a, b = mirror["models"]["A"], mirror["models"]["B"]
    # A is at identity here. Applying a second reflection to B gives a false perfect fit.
    b["rotation"] = [[-1,0,0],[0,1,0],[0,0,1]]
    b["atoms"] = deepcopy(a["atoms"])
    b["triple"] = a["triple"]
    for p in mirror["pairs"]:
        p.update(delta=[0,0,0],distance=0,projected=0,depth=0)
    mirror["matched"] = 4
    mirror["fit"].update(rmsd=0,bySlot=0,minimum=0,possible=True)
    yield "reflection.json", mirror

    frozen = json.loads((BASE/"double.json").read_text(encoding="utf-8"))
    tables = [{a["slot"]:a for a in frozen["models"][key]["atoms"]} for key in ("A","B")]
    for p in frozen["pairs"]:
        # Pair by immutable slot even though both terminal H atoms may exchange.
        x,y = (group[p["a"]] for group in tables)
        d = [b-a for a,b in zip(x["xyz"],y["xyz"])]
        u,v,w = [b-a for a,b in zip(x["eye"],y["eye"])]
        p.update(b=p["a"],labelB=y["label"],delta=d,distance=hypot(*d),projected=hypot(u,v),depth=abs(w))
    frozen["matched"] = sum(p["distance"]<=frozen["epsilon"] for p in frozen["pairs"])
    frozen["fit"]["rmsd"] = sqrt(sum(p["distance"]**2 for p in frozen["pairs"])/4)
    yield "fixed-hydrogens.json", frozen


if __name__=="__main__":
    if len(sys.argv)!=2:
        sys.exit("Usage: python3 04/make_controls.py new-directory")
    out=Path(sys.argv[1])
    out.mkdir()
    for name,record in incorrect_cases():
        (out/name).write_text(json.dumps(record,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print("INVALID BY DESIGN",name)
