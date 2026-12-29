"""Check relations between the recorded states, not just each state's self-consistency."""
from pathlib import Path
from math import sqrt, degrees, acos
import json
import sys
from check import ROOT, check, near, vector, require, dot, Invalid
from projection import compare
from make_controls import incorrect_cases


def unchanged(before, after, include_pairs=True):
    for key in ("A","B"):
        a = before["models"][key]
        b = after["models"][key]
        for u,v in zip(a["rotation"],b["rotation"]):
            vector(u,v,key+" rotation")
        for x,y in zip(a["atoms"],b["atoms"]):
            vector(x["xyz"],y["xyz"],"model point")
    if include_pairs:
        for p,q in zip(before["pairs"],after["pairs"]):
            require((p["a"],p["b"])==(q["a"],q["b"]),"changed pairing")
            near(p["distance"],q["distance"],"changed residual")
        require(before["matched"]==after["matched"],"changed count")


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def run(folder):
    def state(name):
        d = load(folder/"poses"/(name+".json"))
        check(d)
        return d
    start = state("split")
    require(start==state("reset")==state("local-http"),"reset or offline/server discrepancy")
    require(start["matched"]==0,"start count")
    near(state("within-a")["measurement"]["distance"],sqrt(8/3),"Br to Cl")
    a,b = state("rotated-a"),state("rotated-b")
    require(start["models"]["A"]!=a["models"]["A"] and start["models"]["B"]==a["models"]["B"],"A drag")
    require(a["models"]["A"]==b["models"]["A"] and a["models"]["B"]!=b["models"]["B"],"B drag")
    require(start["projection"]["pose"]==a["projection"]["pose"]==b["projection"]["pose"],"model drag changed camera")
    overlay = state("dragged")
    require(overlay["projection"]["layout"]=="overlay","drag to overlay")
    unchanged(b,overlay)
    camera = state("camera")
    unchanged(overlay,camera)
    require(overlay["projection"]["rotation"]!=camera["projection"]["rotation"],"camera drag")
    print("PASS separate drags, carbon drag, orbit, local HTTP, reset, Br-Cl distance")
    alt = state("f-then-br")
    require(alt["locks"]==[["f","f"],["br","br"]] and alt["matched"]==2,"alternate bonds")
    for pair,expected in zip(alt["pairs"],[0,sqrt(8/3),0,sqrt(8/3)]):
        near(pair["distance"],expected,"F then Br residual")
    br,twist = state("br"),state("twist")
    require(br["locks"]==twist["locks"]==[["br","br"]],"lost first bond")
    require(br["models"]["B"]["rotation"]!=twist["models"]["B"]["rotation"],"no twist")
    half_cos = abs(dot(br["models"]["B"]["pose"],twist["models"]["B"]["pose"]))
    near(2*degrees(acos(half_cos)),5,"keyboard angle in degrees")
    aligned = state("aligned")
    require(aligned["locks"]==[["br","br"],["cl","cl"]],"ordered locks")
    require(aligned["matched"]==2,"wrong two-bond result")
    for row,expected in zip(aligned["models"]["B"]["rotation"],[[-1,0,0],[0,0,1],[0,1,0]]):
        vector(row,expected,"known rotation")
    d = sqrt(8/3)
    for pair,target in zip(aligned["pairs"],[0,0,d,d]):
        near(pair["distance"],target,pair["a"])
    for name in ("f","h"):
        observed = state("measure-"+name)
        unchanged(aligned,observed)
        measure = observed["measurement"]
        require(measure["endpoints"]==[["A",name],["B",name]],"wrong ruler pair")
        near(measure["distance"],d,"ruler "+name)
    for sample in (start,br,twist,aligned):
        near(sample["fit"]["rmsd"],2/sqrt(3),"fixed-axis RMSD")
    print(f"PASS alternate order, locked twist and Br/Cl alignment  F=H={d:.8f}  RMSD={2/sqrt(3):.8f}")
    end,back,half,side = [state(k) for k in ("end","back","half","side")]
    hidden = state("hidden-h")
    unchanged(end,hidden)
    require(hidden["measurement"]["endpoints"]==[["A","h"],["B","h"]],"hidden H selection")
    near(hidden["measurement"]["distance"],d,"hidden H ruler")
    for sample,screen,depth in [(end,0,d),(back,0,d),(half,d/sqrt(2),d/sqrt(2)),(side,d,0)]:
        unchanged(aligned,sample)
        for pair in sample["pairs"][2:]:
            near(pair["projected"],screen,"screen component")
            near(pair["depth"],depth,"absolute depth")
    gaze = lambda s:s["projection"]["rotation"][2]
    near(dot(gaze(end),gaze(back)),-1,"half turn")
    near(dot(gaze(end),gaze(side)),0,"quarter turn")
    print("PASS 0/45/90/180 degrees  projected offsets %.8f %.8f %.8f %.8f"%(0,d/sqrt(2),d,0))
    double,renamed = state("double"),state("renamed")
    unchanged(side,double,False)
    unchanged(double,renamed)
    require(renamed==state("english"),"language altered experiment")
    require(double["matched"]==4 and not double["swappedLabels"] and renamed["swappedLabels"],"H labels")
    require([p["b"] for p in double["pairs"]]==["br","cl","h","f"],"wrong H assignment")
    near(double["fit"]["bySlot"],2/sqrt(3),"slot RMSD")
    near(double["fit"]["byExchange"],0,"exchange RMSD")
    print("PASS same pose after substitution, H partners exchanged, relabelling leaves 4/4")
    left,right,touch = state("phone-a"),state("phone-b"),state("touch")
    require(left["projection"]["shown"]==["A"] and right["projection"]["shown"]==["B"],"station switch")
    require(right["models"]["B"]!=touch["models"]["B"] and right["models"]["A"]==touch["models"]["A"],"touch rotation")
    require(right["projection"]["pose"]==touch["projection"]["pose"],"touch rotation altered camera")
    unchanged(side,state("phone-side"))
    unchanged(double,state("phone-double"))
    print("PASS single-station switch, touch drag, phone and desktop agreement")
    counts=[]
    for name in ("split","aligned","end","back","side","double","phone-a","phone-b","phone-side"):
        raw = load(folder/"pixels"/(name+".json"))
        require(raw["viewport"]==([390,844] if name.startswith("phone") else [1280,800]),"viewport")
        counts.append(compare(state(name),raw))
    print("PASS %d raster centers max %.4f CSS px, %d SVG endpoints max %.4f CSS px"%(
        sum(x[0] for x in counts),max(x[1] for x in counts),sum(x[2] for x in counts),max(x[3] for x in counts)))
    for name,case in incorrect_cases():
        require(case==load(ROOT/"04/controls"/name),"control not reproducible")
        try:
            check(case)
        except Invalid as error:
            wanted="determinant" if name=="reflection.json" else "nonminimal element pairing"
            require(wanted in str(error),"wrong rejection reason")
            print("PASS rejected",name,"for",wanted)
        else:
            raise Invalid("accepted bad control "+name)


if __name__=="__main__":
    run(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/"04/evidence")
