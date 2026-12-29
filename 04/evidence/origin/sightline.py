from math import dist, sqrt
a = [tuple(c/sqrt(3) for c in v) for v in ((1,1,1),(1,-1,-1),(-1,1,-1),(-1,-1,1))]
b = [(x,z,y) for x,y,z in a]
for view in ['end','side']:
    def screen(x,y,z):
        return (x,(y+(z if view=='end' else -z))/sqrt(2))
    print(view, [round(dist(screen(*p),screen(*q)),6) for p,q in zip(a,b)])
print('space', [round(dist(p,q),6) for p,q in zip(a,b)])
