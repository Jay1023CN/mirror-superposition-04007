'use strict';

// Orthographic opaque geometry. Pixel-space registration marks and the reference
// wireframe are kept in the neighbouring SVG layer for identical CSS coordinates.
function createStudio(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
  if (!gl) throw Error('WebGL 2');
  const vertex=`#version 300 es
    precision highp float;
    in vec3 vertex;
    uniform vec2 box, pivot;
    uniform float scale, radius;
    uniform vec3 start, finish;
    uniform bool rod;
    out vec3 point, normal;
    void main() {
      if (rod) {
        vec3 z=normalize(finish-start);
        vec3 x=normalize(cross(z,abs(z.y)<.9 ? vec3(0,1,0) : vec3(1,0,0)));
        normal=vertex.x*x+vertex.y*cross(z,x);
        point=mix(start,finish,vertex.z)+normal*radius;
      } else {
        normal=vertex;
        point=start+normal*radius;
      }
      vec2 px=pivot+vec2(point.x,-point.y)*scale;
      gl_Position=vec4((2.*px/box-1.)*vec2(1,-1),-point.z/3.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 point, normal;
    uniform bool rod;
    uniform vec3 dye;
    uniform vec4 atoms[5];
    uniform int index;
    out vec4 color;
    float panel(vec3 r, vec3 aim, vec2 size, float softness) {
      vec3 x=normalize(cross(aim,vec3(0,1,0)));
      vec2 uv=vec2(dot(r,x),dot(r,cross(x,aim)));
      vec2 q=max(abs(uv)-size,vec2(0.));
      return (1.-smoothstep(.0,softness,length(q)))*step(0.,dot(r,aim));
    }
    void main() {
      vec3 n=normalize(normal), view=vec3(0,0,1);
      const vec3 key=vec3(-.494,.742,.454);
      vec3 h=normalize(key+view);
      vec3 r=reflect(-view,n);
      float cavity=1., shade=1.;
      for (int k=0; k<5; ++k) {
        if (k==index) continue;
        vec3 d=atoms[k].xyz-point;
        float len=length(d);
        float size=atoms[k].w/len;
        float lit=max(0.,dot(n,d/len));
        cavity*=1.-.87*min(1.,size*size)*(.36+.64*lit);
        float beam=dot(d,key);
        float miss=length(d-key*beam)-atoms[k].w;
        if (beam>0.) shade*=.36+.64*smoothstep(-.10*beam,.43*beam,miss);
      }
      if (!rod) {
        vec3 axis=atoms[index].xyz;
        if (index>0) {
          float join=length(point-axis*clamp(dot(axis,point),0.,1.));
          cavity*=1.-.50*(1.-smoothstep(.045,.155,join))*step(.0,dot(-axis,n));
        } else {
          for (int k=1; k<5; k++) {
            float along=max(0.,dot(point,atoms[k].xyz));
            float join=length(point-along*atoms[k].xyz);
            cavity*=1.-.57*(1.-smoothstep(.045,.17,join));
          }
        }
      }
      float facing=max(dot(view,n),0.);
      float fresnel=pow(1.-facing,3.);
      vec3 enamel=pow(dye,vec3(2.2));
      vec3 sky=mix(vec3(.205,.182,.158),vec3(.51,.57,.64),.5+.5*n.y);
      float diff=max(0.,(dot(n,key)+.17)/1.17);
      vec3 fill=sky*(.84+.16*facing)+shade*diff*vec3(.91,.89,.85);
      float kick=max(0.,dot(n,normalize(vec3(.92,.39,-.48))));
      vec3 base=enamel*(fill+.72*kick*kick);
      vec3 gloss=vec3(1.,.99,.97)*shade*(
        .24*pow(max(dot(n,h),0.),25.)+
        .44*panel(r,normalize(vec3(-.61,.68,.39)),vec2(.21,.055),.16)+
        .14*panel(r,normalize(vec3(-.61,.68,.39)),vec2(.16,.031),.045));
      gloss+=vec3(.62,.83,1.)*(.23*panel(r,normalize(vec3(.90,.03,-.53)),vec2(.048,.45),.19));
      gloss+=vec3(1.,.88,.73)*(.055*max(0.,-r.y));
      gloss+=(.12+kick*.45)*fresnel;
      vec3 rgb=(base+gloss*(rod?.68:1.))*cavity;
      rgb*=1.-.34*smoothstep(.81,1.,1.-facing);
      color=vec4(pow(max(rgb,vec3(0.)),vec3(1./2.2)),1.);
    }`;
  const program=gl.createProgram();
  function attach(type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,vertex);
  attach(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const attribute=gl.getAttribLocation(program,'vertex');
  const u={};
  for (const key of ['box','pivot','start','finish','rod','scale','radius','dye','index','atoms[0]'])
    u[key]=gl.getUniformLocation(program,key);
  function surface(slices,bands,point) {
    const data=[], faces=[];
    for (let j=0;j<=bands;j++) {
      for (let i=0;i<=slices;i++) {
        const a=2*Math.PI*i/slices;
        data.push(...point(Math.cos(a),Math.sin(a),j/bands));
        if (j && i) {
          const p=j*(slices+1)+i, q=p-slices-1;
          faces.push(q-1,q,p-1,p-1,q,p);
        }
      }
    }
    const mesh=gl.createVertexArray();
    gl.bindVertexArray(mesh);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces),gl.STATIC_DRAW);
    return () => {
      gl.bindVertexArray(mesh);
      gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0);
    };
  }
  const sphere=surface(80,48,(x,y,h)=>[x*Math.sin(Math.PI*h),y*Math.sin(Math.PI*h),Math.cos(Math.PI*h)]);
  const tube=surface(40,1,(x,y,h)=>[x,y,h]);
  const colors=Object.fromEntries(Object.entries(specimen.markers).map(([key,m])=>
    [key,m.color.match(/\w\w/g).map(part=>parseInt(part,16)/255)]));
  return function draw(width,height,scale,models) {
    const dpr=Math.min(2,window.devicePixelRatio);
    const w=Math.round(width*dpr), h=Math.round(height*dpr);
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    gl.viewport(0,0,w,h);
    gl.uniform2f(u.box,width,height);
    gl.uniform1f(u.scale,scale);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for (const atoms of models) {
      gl.uniform2f(u.pivot,atoms[0].x,atoms[0].y);
      gl.uniform4fv(u['atoms[0]'],atoms.flatMap(a=>[...a.eye,a.radius]));
      gl.uniform1i(u.rod,0);
      atoms.forEach(({eye,radius,element},i)=>{
        gl.uniform1i(u.index,i);
        gl.uniform3fv(u.start,eye);
        gl.uniform1f(u.radius,radius);
        gl.uniform3fv(u.dye,colors[element]);
        sphere();
      });
      gl.uniform1i(u.rod,1);
      gl.uniform1i(u.index,-1);
      gl.uniform3f(u.dye,.70,.74,.77);
      gl.uniform1f(u.radius,.068);
      for(const [i,j] of Experiment.edges) {
        gl.uniform3fv(u.start,atoms[i].eye);
        gl.uniform3fv(u.finish,atoms[j].eye);
        tube();
      }
    }
  };
}
