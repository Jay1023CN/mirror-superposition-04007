'use strict';

// Right-handed coordinates. q = [w,x,y,z], q2*q1 acts on column vectors in that order.
const Geometry = (() => {
  const X = [1,0,0], Y = [0,1,0], Z = [0,0,1], identity = [1,0,0,0];
  const add = (a,b) => a.map((v,i) => v+b[i]);
  const sub = (a,b) => a.map((v,i) => v-b[i]);
  const mul = (a,k) => a.map(v => v*k);
  const dot = (a,b) => a.reduce((s,v,i) => s+v*b[i],0);
  const length = a => Math.hypot(...a);
  const unit = a => mul(a,1/length(a));
  const cross = ([x,y,z],[r,s,t]) => [y*t-z*s,z*r-x*t,x*s-y*r];
  const plane = (v,n) => sub(v,mul(n,dot(v,n)));
  const axis = (v,a) => [Math.cos(a/2),...mul(unit(v),Math.sin(a/2))];
  const inverse = ([w,x,y,z]) => [w,-x,-y,-z];
  function compose([w,x,y,z],[a,b,c,d]) {
    return unit([w*a-x*b-y*c-z*d,w*b+x*a+y*d-z*c,w*c-x*d+y*a+z*b,w*d+x*c-y*b+z*a]);
  }
  function rotate([w,x,y,z],v) {
    const u = [x,y,z], t = mul(cross(u,v),2);
    return add(v,add(mul(t,w),cross(u,t)));
  }
  function matrix(q) {
    const cols = [X,Y,Z].map(v => rotate(q,v));
    return cols.map((_,i) => cols.map(v => v[i]));
  }
  function arc(from,to) {
    const a=unit(from), b=unit(to), v=cross(a,b), sine=length(v), cosine=dot(a,b);
    if (sine < 1e-12) {
      if (cosine>=0) return identity;
      return axis(cross(a,Math.abs(a[0])<0.9?X:Y),Math.PI);
    }
    return axis(v,Math.atan2(sine,cosine));
  }
  function slerp(a,b,t) {
    if (t>=1) return b;
    if (dot(a,b)<0) b=mul(b,-1);
    const angle=Math.acos(Math.min(1,dot(a,b)));
    if (angle<1e-7) return unit(add(mul(a,1-t),mul(b,t)));
    return unit(add(mul(a,Math.sin((1-t)*angle)),mul(b,Math.sin(t*angle))));
  }
  function twist(a,b,i,j,lock) {
    const n=unit(a[lock.i]), v=unit(plane(b[j],n)), u=unit(plane(a[i],n));
    return Math.atan2(dot(n,cross(v,u)),dot(v,u));
  }
  // A second alignment is a twist about the first bond, never a change of parity.
  function register(a,b,i,j,lock) {
    if (!lock) return arc(b[j],a[i]);
    return axis(a[lock.i],twist(a,b,i,j,lock));
  }
  function look(direction,right) {
    const tilt=arc(direction,Z), [x,y]=rotate(tilt,right);
    return compose(axis(Z,-Math.atan2(y,x)),tilt);
  }
  function trackball(x,y) {
    const r2=x*x+y*y;
    return unit([x,y,r2<=0.5?Math.sqrt(1-r2):0.5/Math.sqrt(r2)]);
  }
  return { X,Y,Z,identity,add,sub,mul,dot,length,unit,cross,plane,axis,inverse,
    compose,rotate,matrix,arc,slerp,register,twist,look,trackball };
})();

const Experiment = (() => {
  const G=Geometry;
  const raw = specimen.atoms.map(r => G.mul(r.vector,1/Math.sqrt(specimen.divisorSquared)));
  const reflected = raw.map(([x,y,z]) => [-x,y,z]);
  const edges=bonds.map(pair => pair.map(id => specimen.atoms.findIndex(atom => atom.id===id)));
  const terminals=edges.map(([,i]) => i);
  const element = (i,two) => two && specimen.atoms[i].id===specimen.control.replace ?
    specimen.control.with : specimen.atoms[i].element;
  function label(i,two,swapped) {
    const el=element(i,two);
    if (two && el==='H') return 'H'+((i===3)!==swapped?'₁':'₂');
    return el;
  }
  function triple([,p,q,r,s]) {
    return G.dot(G.sub(p,s),G.cross(G.sub(q,s),G.sub(r,s)));
  }
  function evaluate(poseA,poseB,two) {
    const A=raw.map(r=>G.rotate(poseA,r)), B=reflected.map(r=>G.rotate(poseB,r));
    const d=(i,j)=>G.length(G.sub(A[i],B[j]));
    const cost = order=>Math.sqrt(order.reduce((sum,j,i)=>sum+d(i+1,j)**2,0)/4);
    const direct=cost(terminals), alternate=two?cost([1,2,4,3]):null;
    const exchanged=two && alternate<direct-1e-13;
    const pairs=terminals.map(i=>{
      const j=exchanged && i>=3 ? 7-i : i;
      return {i,j,element:element(i,two),distance:d(i,j),delta:G.sub(B[j],A[i])};
    });
    const count=pairs.filter(p=>p.distance<=1e-5).length;
    const triples=[triple(A),triple(B)];
    const otherTriple=two?triple([B[0],B[1],B[2],B[4],B[3]]):null;
    // Only for these regular, unit-radius tetrahedra. A label-preserving
    // orientation match attains zero. Otherwise the best trace is 1.
    const possible=triples[0]*triples[1]>0 || (two && triples[0]*otherTriple>0);
    const fit={rmsd:exchanged?alternate:direct,minimum:possible?0:Math.sqrt(4/3),
      possible,bySlot:direct,byExchange:alternate,exchangedTriple:otherTriple};
    return {A,B,pairs,count,exchanged,triples,fit};
  }
  // Choose an orthogonal pair of views with the largest residual along the first sightline.
  function views(result) {
    const {A,pairs}=result;
    const p=pairs.reduce((m,p)=>p.distance>m.distance+1e-8?p:m);
    const n=G.unit(p.distance>1e-5?p.delta:G.sub(A[3],A[4]));
    let right=G.add(A[1],A[2]);
    if (G.length(G.plane(right,n))<0.2) right=G.sub(A[1],A[2]);
    const end=G.look(n,right);
    const side=G.compose(G.axis(G.Y,Math.PI/2),end);
    return {end,side};
  }
  return {edges,terminals,element,label,evaluate,views};
})();
