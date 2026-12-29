// Optional evidence capture. Run against an unmodified local lab, never an external origin.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const output = process.argv[2];
if (!output || fs.existsSync(output)) throw Error('Choose a new output directory');
fs.mkdirSync(output);
for (const part of ['poses','figures','pixels']) fs.mkdirSync(path.join(output,part));
const url = pathToFileURL(path.join(__dirname,'../03/index.html')).href;
const local = 'http://127.0.0.1:8291/';
const extract = fs.readFileSync(path.join(__dirname,'read-pixels.js'),'utf8');
const file = name => path.join(output,name);
const write = (name,data) => fs.writeFileSync(file(name),JSON.stringify(data)+'\n');
const waitForPose = page => page.waitForFunction(()=>!document.querySelector('#save').disabled);
const rigid = a => [a.models.A.rotation,a.models.B.rotation,
  a.pairs.map(p=>[p.a,p.b,p.distance]),a.matched];
const actual = (d,k,i)=>d.models[k].atoms[i].screenCSS.map((x,j)=>x+d.projection.originCSS[j]);

async function station(browser,mobile) {
  const width=mobile?390:1280, height=mobile?844:800;
  const context=await browser.newContext({viewport:{width,height},locale:'zh-CN',deviceScaleFactor:1,
    isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'});
  const page=await context.newPage();
  const errors=[],requests=[];
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()) && !r.url().startsWith(local)) requests.push(r.resourceType())});
  await context.setOffline(true);
  await page.goto(url);
  await page.locator('#marks text.atom').first().waitFor();
  const info=await page.evaluate(()=>{
    const gl=document.getElementById('models').getContext('webgl2');
    const attrs=gl.getContextAttributes();
    return {version:gl.getParameter(gl.VERSION),shading:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
      depth:attrs.depth,antialias:attrs.antialias,screen:[innerWidth,innerHeight],dpr:devicePixelRatio,
      pointerCoarse:matchMedia('(pointer:coarse)').matches,reduceMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
  });
  console.log('file offline',JSON.stringify(info));
  const press=async selector=>{
    if(mobile) await page.locator(selector).tap();
    else await page.locator(selector).click();
    await waitForPose(page);
  };
  const shot=async name=>{
    const extent=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
    assert.equal(extent[0],width,'horizontal overflow');
    await page.screenshot({path:file('figures/'+name+'.jpg'),type:'jpeg',quality:95});
    console.log('view',name,'viewport',width,height,'page',...extent);
  };
  async function capture(name,{pixels=false,image=false}={}) {
    await waitForPose(page);
    if(pixels) write('pixels/'+name+'.json',await page.evaluate(extract));
    const pending=page.waitForEvent('download');
    await press('#save');
    const download=await pending;
    const dest=file('poses/'+name+'.json');
    await download.saveAs(dest);
    const data=JSON.parse(fs.readFileSync(dest,'utf8'));
    console.log(name,data.formula,data.projection.layout,data.matched,
      'rmsd',data.fit.rmsd.toFixed(8),'min',data.fit.minimum.toFixed(8),
      'ruler',data.measurement?.distance.toFixed(8)??'-');
    if(image) await shot(name);
    return data;
  }
  const drag=async (from,to)=>{
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to,{steps:14});
    assert.equal(await page.locator('#save').isDisabled(),true);
    await page.mouse.up();
    await waitForPose(page);
  };
  const setByKey=async (selector,key)=>{
    await page.locator(selector).press(key);
    await waitForPose(page);
  };
  if(!mobile) {
    const first=await capture('split',{pixels:true,image:true});
    await press('#measure');
    for(const i of [1,2]) await page.mouse.click(...actual(first,'A',i));
    const pair=await capture('within-a');
    assert.deepEqual(pair.measurement.endpoints,[['A','br'],['A','cl']]);
    await press('#spin');
    const [x,y]=actual(first,'A',1);
    await drag([x,y],[x-28,y+26]);
    const a=await capture('rotated-a');
    assert.notDeepEqual(a.models.A.rotation,first.models.A.rotation);
    assert.deepEqual(a.models.B.rotation,first.models.B.rotation);
    const [u,v]=actual(first,'B',3);
    await drag([u,v],[u+16,v-31]);
    const b=await capture('rotated-b');
    assert.deepEqual(a.models.A.rotation,b.models.A.rotation);
    assert.notDeepEqual(a.models.B.rotation,b.models.B.rotation);
    await drag(actual(b,'B',0),actual(b,'A',0));
    const moved=await capture('dragged');
    assert.equal(moved.projection.layout,'overlay');
    assert.deepEqual(rigid(moved),rigid(b));
    await press('#orbit');
    await drag([488,381],[557,424]);
    const orbit=await capture('camera');
    assert.notDeepEqual(orbit.projection.rotation,moved.projection.rotation);
    assert.deepEqual(rigid(orbit),rigid(moved));
    await press('#spin');
    await press('#rows .pair:nth-child(3) .fit');
    await press('#rows .pair:nth-child(1) .fit');
    const alternate=await capture('f-then-br');
    assert.deepEqual(alternate.locks,[['f','f'],['br','br']]);
    await press('#reset');
    await press('#predict');
    await press('#yes');
    assert.equal(await page.locator('#verdict').evaluate(e=>e.classList.contains('revise')),true);
    await press('#no');
    await press('#next');
    const br=await capture('br');
    assert.equal(br.matched,1);
    await setByKey('#arena','ArrowLeft');
    const twist=await capture('twist');
    assert.equal(twist.matched,1);
    assert.notDeepEqual(twist.models.B.rotation,br.models.B.rotation);
    await shot('prediction');
    await press('#distances');
    await press('#rows .pair:nth-child(2) .fit');
    const fit=await capture('aligned',{pixels:true,image:true});
    for (const [n,name] of [[3,'f'],[4,'h']]) {
      await press('#rows .pair:nth-child('+n+') .read');
      const d=await capture('measure-'+name);
      assert.deepEqual(d.measurement.endpoints,[['A',name],['B',name]]);
    }
    await press('#spin');
    await press('#end');
    const end=await capture('end',{pixels:true,image:true});
    await press('#measure');
    await page.selectOption('#first','A4');
    await page.selectOption('#last','B4');
    const hidden=await capture('hidden-h');
    assert.deepEqual(hidden.measurement.endpoints,[['A','h'],['B','h']]);
    await press('#spin');
    await press('#back');
    const back=await capture('back',{pixels:true,image:true});
    assert.deepEqual(rigid(end),rigid(back));
    await press('#end');
    for(let i=0;i<5;i++) await setByKey('#angle','PageUp');
    assert.equal(await page.inputValue('#angle'),'45');
    await capture('half');
    await press('#side');
    const side=await capture('side',{pixels:true,image:true});
    assert.deepEqual(rigid(fit),rigid(side));
    await press('#two');
    const two=await capture('double',{pixels:true,image:true});
    await press('#rename');
    const renamed=await capture('renamed');
    assert.deepEqual(rigid(renamed),rigid(two));
    await press('#lang');
    const localized=await capture('english');
    assert.deepEqual(localized,renamed);
    await press('#predict');
    await press('#yes');
    await shot('proof-en');
    await press('#reset');
    const reset=await capture('reset');
    assert.deepEqual(reset,first);
    await context.setOffline(false);
    await page.goto(local);
    await page.locator('#marks text.atom').first().waitFor();
    const http=await capture('local-http');
    assert.deepEqual(http,first);
    console.log('loopback 8291 and file initial downloads identical');
  } else {
    const b=await capture('phone-b',{pixels:true,image:true});
    await press('#onlyA');
    await capture('phone-a',{pixels:true,image:true});
    await press('#onlyB');
    const [x,y]=actual(b,'B',3);
    const cdp=await context.newCDPSession(page);
    const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await touch('touchStart',[{x,y}]);
    for(let j=1;j<=10;j++) await touch('touchMove',[{x:x-4*j,y:y+2*j}]);
    await touch('touchEnd',[]);
    const rotated=await capture('touch');
    assert.notDeepEqual(rotated.models.B.rotation,b.models.B.rotation);
    assert.deepEqual(rotated.models.A.rotation,b.models.A.rotation);
    await press('#reset');
    await press('#overlay');
    await press('#next');
    await press('#next');
    await press('#side');
    await capture('phone-side',{pixels:true,image:true});
    await press('#lang');
    await press('#contrast');
    await shot('phone-en-contrast');
    await press('#two');
    const control=await capture('phone-double');
    assert.equal(control.matched,4);
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,[]);
  console.log('exceptions',errors.length,'external requests',requests.length);
  await context.close();
}

(async()=>{
  const browser=await chromium.launch({headless:true,channel:'msedge'});
  try {
    console.log('Edge',browser.version(),'node',process.version,'playwright',require('playwright/package.json').version,
      'platform',process.platform,process.arch);
    await station(browser,false);
    await station(browser,true);
  } finally { await browser.close() }
})().catch(error=>{console.error(error);process.exitCode=1});
