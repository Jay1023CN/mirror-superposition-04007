'use strict';

const Drawing = (() => {
  const G=Geometry, E=Experiment;
  const point=(x,y)=>x.toFixed(3)+','+y.toFixed(3);
  const line=(a,b)=>'M'+point(a.x,a.y)+'L'+point(b.x,b.y);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const text=(x,y,cls,body,more='')=>`<text x="${x}" y="${y}" class="${cls}" ${more}>${body}</text>`;
  const ring=(x,y,r,style)=>`<circle cx="${x}" cy="${y}" r="${r}" ${style}/>`;
  const id=(state,key,i)=>E.label(i,state.two,key==='B'&&state.swap);
  function layout(state,result,width,height,narrow) {
    const join=state.join;
    const verticalPad=narrow?27:51;
    const centerY=height/2-7;
    const halfWidth=narrow?width*.5:width*(1+join)*.25;
    const scale=Math.min((halfWidth-(narrow?13:21))/1.35,(height*.5-verticalPad)/1.34);
    const gap=narrow?0:width*.25*(1-join);
    const shown=narrow && !join?[state.active]:['A','B'];
    const atoms={};
    for(const key of ['A','B']) {
      const cx=width/2+(key==='A'?-gap:gap);
      atoms[key]=result[key].map((v,i)=>{
        const eye=G.rotate(state.camera,v);
        const element=E.element(i,state.two), {radius,symbol}=specimen.markers[element];
        return {key,i,element,label:id(state,key,i),eye,x:cx+eye[0]*scale,y:centerY-eye[1]*scale,
          symbol,radius,r:radius*scale};
      });
    }
    const projection=result.pairs.map(p=>G.length(G.rotate(state.camera,p.delta).slice(0,2)));
    return {width,height,scale,narrow,atoms,shown,projection,joined:join>0};
  }
  // A ray along the viewing axis tests both spheres and the exposed part of each bond.
  function visible(atoms,x,y,scale) {
    let hit=null,depth=-Infinity;
    for(const a of atoms) {
      const r2=a.r*a.r-(x-a.x)**2-(y-a.y)**2;
      if(r2<0) continue;
      const z=a.eye[2]+Math.sqrt(r2)/scale;
      if(z>depth) { hit=a; depth=z; }
    }
    if(!hit) return null;
    const u=(x-atoms[0].x)/scale, v=(atoms[0].y-y)/scale;
    for(const [,i] of E.edges) {
      const [dx,dy,dz]=atoms[i].eye;
      const xy=dx*dx+dy*dy;
      if(xy<1e-12) continue;
      const t=(u*dx+v*dy)/xy;
      const h2=(.068**2-(u*dy-v*dx)**2/xy)/xy;
      if(h2<0) continue;
      const h=Math.sqrt(h2), z=t*dz+h;
      if(t+h*dz>0 && t+h*dz<1 && z>depth) return null;
    }
    return hit;
  }
  function compass(state,x,y,size) {
    const axes=[G.X,G.Y,G.Z].map((v,i)=>({v:G.rotate(state.camera,v),i})).sort((a,b)=>a.v[2]-b.v[2]);
    let out='';
    for(const {v:[dx,dy,dz],i} of axes) {
      const color=['#ffb1a3','#96e9c5','#9acaf9'][i];
      const tx=x+size*dx, ty=y-size*dy;
      out+=`<path d="M${point(x,y)}L${point(tx,ty)}" stroke="${color}" stroke-width="1.5"/>`;
      out+=ring(tx,ty,2.2,`fill="${color}"`);
      if(Math.hypot(dx,dy)>.28) out+=text(tx+dx*11,ty-dy*11,'','xyz'[i],`fill="${color}" font-size="12"`);
    }
    return out;
  }
  function orbit(a,scale,active) {
    const r=scale*1.255;
    let ticks='';
    for(let i=0;i<72;i++) {
      const w=i/36*Math.PI, x=Math.cos(w), y=Math.sin(w);
      const inner=r-(i%9===0?9:i%3===0?5:2);
      ticks+='M'+point(r*x,r*y)+'L'+point(inner*x,inner*y);
    }
    return `<g transform="translate(${a.x} ${a.y})" fill="none" stroke="${active?'#b6e9e5':'#c6d7e0'}">
      <circle r="${r}" opacity=".16" stroke-width="1"/>
      <path d="${ticks}" opacity=".32"/>
    </g>`;
  }
  function bench(state,frame,t) {
    const {width:w,height:h,scale:s,atoms,shown,narrow,joined}=frame;
    const pad=narrow?16:29, ty=narrow?16:27;
    let out='';
    if(!narrow && !joined) {
      out+=`<path d="M${w/2} 0v${h}" stroke="#b4d1da" stroke-opacity=".32" stroke-dasharray="3 6"/>`;
      out+=text(w/2,h-25,'cap','yz',`fill="#ffedcc" stroke="#17323d" stroke-width="10" paint-order="stroke"`);
    }
    for(const key of shown) {
      const a=atoms[key][0], left=(key==='A'||narrow||joined)?pad:w/2+pad;
      if(!joined || key==='B') out+=orbit(a,s,state.active===key||joined);
      if(joined) continue;
      out+=text(left+10,ty,'letter',key);
      const name=key==='A'?t('原件','Original'):t('镜像','Mirror');
      out+=text(left+32,ty+2,'cap',name,'style="text-anchor:start"');
      if(key===state.active && !narrow)
        out+=`<path d="M${left} ${ty+21}h21" stroke="#8aead2" stroke-width="2.4"/>`;
    }
    if(joined) {
      const padX=narrow?13:27;
      out+=ring(padX+6,ty,6,'stroke="#a4efe0" stroke-width="1.6" fill="none" stroke-dasharray="3 2"');
      out+=text(padX+19,ty,'cap',t('A 轮廓','A outline'),'style="text-anchor:start"');
      out+=ring(w-padX-6,ty,6,'fill="#f4fafc"');
      out+=text(w-padX-19,ty,'cap',t('B 实体','B solid'),'style="text-anchor:end"');
      const ref=atoms.A;
      let bonds='';
      for (const [i,j] of E.edges) {
        const a=ref[i],b=ref[j],d=distance(a,b);
        if (d<=a.r+b.r) continue;
        const bx=(b.x-a.x)/d,by=(b.y-a.y)/d;
        for(const dir of [-1,1]) {
          const off=dir*s*.08;
          bonds+=line({x:a.x+a.r*bx+off*by,y:a.y+a.r*by-off*bx},
            {x:b.x-b.r*bx+off*by,y:b.y-b.r*by-off*bx});
        }
      }
      out+=`<path d="${bonds}" fill="none" stroke="#90ead8" stroke-dasharray="5 4" stroke-width="1.6"/>`;
      for(const a of ref) out+=ring(a.x,a.y,a.r+3,'fill="#66dac6" fill-opacity=".07" stroke="#9af4de" stroke-width="1.9" stroke-dasharray="5 3"');
    }
    const dy=state.tool==='measure'?42:0;
    if(h>250) out+=compass(state,narrow?38:57,h-(narrow?34:46)-dy,narrow?20:26);
    if(!narrow) {
      const right=w-pad, len=Math.min(1,Math.floor(w*0.27/s*2)/2), start=right-s*len;
      out+=`<path d="M${start} ${h-28}v8m0-4h${s*len}m0-4v8" stroke="#9ebac4" fill="none"/>`;
      out+=text((start+right)/2,h-40,'cap',len+t(' 键长',' bond'));
    }
    return out;
  }
  function labels(state,frame) {
    const {scale:s,atoms,shown,joined}=frame;
    let out='';
    for(const key of joined?['B']:shown) {
      const group=atoms[key], occupied=[];
      const order=group.slice().sort((a,b)=>b.eye[2]+b.radius-a.eye[2]-a.radius);
      let inkLayer='';
      for(const a of order) {
        a.visible=visible(group,a.x,a.y,s)===a && !occupied.some(b=>distance(a,b)<Math.min(a.r,b.r)*1.15);
        if(!a.visible) continue;
        occupied.push(a);
        const dark=a.element==='H', size=Math.max(13,Math.min(27,Math.round(s*.137)));
        const ink=dark?'#112435':'#fff', edge=dark?'#fff':'#0b1c24';
        if(state.hc) {
          inkLayer=ring(a.x,a.y,a.r-1,'fill="#071116" stroke="white" stroke-width="2"')+
            text(a.x,a.y+size*.49,'atom',a.label,`font-size="${size*.87}" fill="white"`)+
            text(a.x,a.y-size*.59,'atom',a.symbol,`font-size="${size*.72}" fill="white"`)+inkLayer;
        } else out+=text(a.x,a.y,'atom',a.label,`font-size="${size}" fill="${ink}" stroke="${edge}" stroke-width="2.2" stroke-opacity=".34" paint-order="stroke"`);
      }
      out+=inkLayer;
    }
    return out;
  }
  return {layout,visible,bench,labels,point,text,ring,distance,line};
})();

function renderOffsets(state,frame,result) {
  const {text,point,line,ring,distance}=Drawing;
  const {atoms,narrow,joined,shown,width,height}=frame;
  const group=shown.flatMap(k=>atoms[k]);
  const avoid=group.map(a=>({x:a.x,y:a.y,r:a.r+4}));
  const tags=[];
  let paths='',markers='',highlights='';
  const solids=joined?atoms.B:group;
  function tag(a,b,message,cls,key) {
    const pad=narrow?5:8, h=12, w=message.length*3.95+8;
    const c={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    const len=distance(a,b), dx=len<.01?0:(a.y-b.y)/len, dy=len<.01?(key%2?1:-1):(b.x-a.x)/len;
    let best=Infinity, label;
    const clamp=(x,lo,hi)=>Math.min(hi,Math.max(x,lo));
    const alongSight=['end','side','sweep'].includes(state.view) && Math.abs(a.y-b.y)<1 &&
      [3,4].includes(key) && result.pairs.slice(0,2).every(p=>p.distance<=1e-5);
    if(alongSight) {
      const x=Math.min(a.x,b.x)-frame.scale*.10, y=a.y+(key===3?1:-1)*frame.scale*.84;
      const clear=avoid.every(p=>Math.hypot(Math.max(0,Math.abs(p.x-x)-w),Math.max(0,Math.abs(p.y-y)-h))>p.r);
      if(clear && x>w+pad && x<width-w-pad && y>h+pad+16 && y<height-h-pad-30) {
        label={x,y,w,h};
        best=0;
      }
    }
    for(const r of [17,30,48,68,95,127,160,204,248]) {
      for (const turn of [0,.65,-.65,1.28,-1.28,Math.PI,2.45,-2.45]) {
        const u=Math.cos(turn)*r,v=Math.sin(turn)*r;
        const x=clamp(c.x+dx*u-dy*v,w+pad,width-w-pad);
        const controls=state.tool==='measure'||['side','end','sweep'].includes(state.view);
        const y=clamp(c.y+dy*u+dx*v,h+pad+20,height-h-pad-(controls?38:0));
        let cost=r+Math.abs(turn)*8;
        for (const p of avoid) {
          const gap=Math.hypot(Math.max(0,Math.abs(p.x-x)-w),Math.max(0,Math.abs(p.y-y)-h))-p.r;
          if(gap<0) cost+=(-gap)*14;
        }
        if (tags.some(p=>Math.abs(p.x-x)<p.w+w+3 && Math.abs(p.y-y)<h*2+5)) cost+=5000;
        if (cost<best) { best=cost; label={x,y,w,h}; }
      }
      if(best<r+12) break;
    }
    tags.push(label);
    const {x,y}=label, color=cls==='number'?'#ffca89':'#fbffff';
    const lead=line(a,label)+'L'+point(b.x,b.y);
    paths+=`<path data-ray="${key}" d="${lead}" stroke="${color}" fill="none" stroke-opacity=".93" stroke-width="1.5" stroke-linejoin="round"/>`;
    markers+=`<g data-tag="${key}"><rect x="${x-w}" y="${y-h}" width="${2*w}" height="24" rx="4" fill="#0a1d26" stroke="${color}" stroke-opacity=".5"/>${text(x,y,cls,message)}</g>`;
  }
  if (state.tool==='measure') {
    const selected=state.pick.map(key=>key?atoms[key[0]][+key[1]]:null);
    const [a,b]=selected;
    for(const p of selected) if (p && shown.includes(p.key))
      highlights+=ring(p.x,p.y,p.r+6,'stroke="white" stroke-width="1.7" fill="none"');
    if(a && b && shown.includes(a.key) && shown.includes(b.key)) {
      const d=Geometry.length(Geometry.sub(a.eye,b.eye));
      tag(a,b,d.toFixed(4),'measuring',0);
    }
  } else if(joined && state.join>=.99999) {
    for (const p of result.pairs) {
      if(p.distance<=1e-5) continue;
      const a=atoms.A[p.i], b=atoms.B[p.j];
      tag(a,b,a.label+' '+p.distance.toFixed(3),'number',p.i);
    }
  }
  if(joined && state.join>=.99999) {
    for (const pair of result.pairs) {
      const a=atoms.A[pair.i], b=atoms.B[pair.j];
      if(distance(a,b)<a.r*.9) continue;
      const center=atoms.A[0], phi=Math.atan2(a.y-center.y,a.x-center.x);
      const free=solids.every(q=>distance(a,q)>q.r+16) &&
        tags.every(q=>Math.abs(q.x-a.x)>q.w+20 || Math.abs(q.y-a.y)>q.h+12);
      let target;
      if(free) target=a;
      for(const turn of [0,.55,-.55,1.1,-1.1,1.7,-1.7]) {
        if(target) break;
        const r=Math.max(a.r,...solids.filter(q=>distance(a,q)<10).map(q=>q.r))+23;
        const p={x:a.x+r*Math.cos(phi+turn),y:a.y+r*Math.sin(phi+turn)};
        if(p.x<24 || p.x>width-24 || p.y<25 || p.y>height-38) continue;
        if(group.some(q=>distance(p,q)<q.r+16)) continue;
        if(tags.some(q=>Math.abs(q.x-p.x)<q.w+22 && Math.abs(q.y-p.y)<q.h+13)) continue;
        target=p;
      }
      if(!target) continue;
      if(!free) paths+=`<path d="${line(a,target)}" stroke="#9bf5de" stroke-dasharray="3 3" stroke-width="1.5"/>`;
      const {x,y}=target;
      markers+=text(x,y,'ref','A·'+a.label,'font-size="13" font-weight="600" fill="#a4f9e3" stroke="#163541" stroke-width="5" paint-order="stroke"');
      tags.push({x,y,h:10,w:19});
    }
  }
  if(paths) {
    const mask=solids.map(a=>ring(a.x,a.y,a.r-1,'fill="black"')).join('');
    paths=`<defs><mask id="uncovered" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="100%" height="100%" fill="white"/>${mask}</mask></defs><g mask="url(#uncovered)">${paths}</g>`;
  }
  return paths+highlights+Drawing.labels(state,frame)+markers;
}
