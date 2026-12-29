// Evaluate this expression on the open lab page at rest, in standard colour mode.
// A double marker toggle requests a fresh synchronous draw before the buffer is discarded.
// This file neither calls the scene's geometry routines nor reads its exported positions.
(() => {
  const element=id=>document.getElementById(id);
  const canvas=element('models'), gl=canvas.getContext('webgl2');
  const toggle=element('contrast');
  if(!gl || element('save').disabled || toggle.getAttribute('aria-pressed')==='true')
    throw Error('Wait for the pose to settle. Use standard colours.');
  toggle.click();
  toggle.click();
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const rgba=new Uint8Array(4*w*h);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
  const error=gl.getError();
  if(error!==gl.NO_ERROR) throw Error('WebGL readPixels '+error);
  const edges=[],blueEdges=[];
  for(let y=0;y<h;y++) {
    let solid=false,blue=false;
    const cuts=[y],changes=[y];
    for(let x=0;x<w;x++) {
      const idx=4*((h-y-1)*w+x);
      const inside=rgba[idx+3]>=128;
      const isBlue=inside && rgba[idx+2]-rgba[idx]>35 && rgba[idx+2]-rgba[idx+1]>15;
      if(inside!==solid) cuts.push(x);
      if(isBlue!==blue) changes.push(x);
      solid=inside;
      blue=isBlue;
    }
    if(solid) cuts.push(w);
    if(blue) changes.push(w);
    if(cuts.length>1) edges.push(cuts);
    if(changes.length>1) blueEdges.push(changes);
  }
  const {left,top,width,height}=canvas.getBoundingClientRect();
  const collect=(selector,f)=>Array.from(document.querySelectorAll(selector),f);
  const abs=(node,x,y)=>{
    const p=new DOMPoint(x,y).matrixTransform(node.getScreenCTM());
    return [p.x,p.y];
  };
  const letters=collect('#marks text.atom',node=>[node.textContent,...abs(node,+node.getAttribute('x'),+node.getAttribute('y'))]);
  const centers=letters.map(([,x,y])=>{
    const col=Math.floor((x-left)*w/width), row=Math.floor((y-top)*h/height);
    const offset=4*((h-1-row)*w+col);
    return Array.from(rgba.subarray(offset,offset+4));
  });
  const rays=collect('#marks [data-ray]',node=>{
    const p=node.getPointAtLength(0),q=node.getPointAtLength(node.getTotalLength());
    return [+node.dataset.ray,...abs(node,p.x,p.y),...abs(node,q.x,q.y)];
  });
  const tags=collect('#marks [data-tag] rect',node=>{
    const {left,top,right,bottom}=node.getBoundingClientRect();
    return [+node.parentNode.dataset.tag,left,top,right,bottom];
  });
  const readings=collect('#rows .read',node=>Array.from(node.children,cell=>cell.textContent));
  if(!edges.length) throw Error('No opaque geometry in the drawing buffer');
  return {viewport:[innerWidth,innerHeight],box:[left,top,width,height],buffer:[w,h],
    letters,centers,rays,tags,readings,edges,blueEdges};
})()
