"""Compare label-independent graph signatures. Optional input is the prior public JSON."""
from collections import Counter
import csv
import json
import sys
from check import ROOT, require


def signature(nodes, edges):
    require(len(nodes)==len(set(nodes)), "repeat vertex")
    degree = Counter({atom:0 for atom in nodes})
    seen = set()
    for a,b in edges:
        edge = frozenset((a,b))
        require(a in degree and b in degree and len(edge)==2 and edge not in seen, "invalid bond")
        seen.add(edge)
        degree[a]+=1
        degree[b]+=1
    return len(degree), len(seen), sorted(degree.values(), reverse=True)


def report(label,s):
    print(label, "vertices", s[0], "bonds", s[1], "degree-4", s[2].count(4), "degrees", s[2])


if __name__=="__main__":
    src = json.loads((ROOT/"02/atoms.json").read_text(encoding="utf-8"))
    with (ROOT/"02/bonds.csv").open(encoding="utf-8",newline="") as file:
        bonds=[(row["center"],row["terminal"]) for row in csv.DictReader(file)]
    current=signature([a["id"] for a in src["atoms"]], bonds)
    require(current==(5,4,[4,1,1,1,1]),"unexpected graph for #04007")
    reference=(14,13,[4]*4+[1]*10)
    if len(sys.argv)>1:
        if sys.argv[1]=="-":
            data=json.load(sys.stdin)
        else:
            with open(sys.argv[1],encoding="utf-8") as file:
                data=json.load(file)
        other=signature(data["atoms"],data["bonds"])
        require(other==reference, "wrong comparator")
        print("public comparator recomputed from supplied file")
    else:
        other=reference
        print("offline comparator = published degree summary in distinct.md")
    report("#04007",current)
    report("#04008",other)
    require(current!=other,"no distinction from graph signature")
    print("PASS different degree sequences rule out a relabelling")
