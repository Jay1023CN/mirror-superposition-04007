'use strict';

(() => {
  const $=id=>document.getElementById(id), G=Geometry, E=Experiment, D=Drawing;
  const arena=$('arena'), glCanvas=$('models');
  const phone=matchMedia('(max-width:800px)'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let en=new URLSearchParams(location.search).get('lang')==='en';
  const t=(zh,english)=>en?english:zh;
  const startView=G.compose(G.axis(G.X,.21),G.axis(G.Y,-.22));
  const initial=()=>({
    A:G.identity, B:G.identity, camera:startView, view:'front',
    overlay:false, join:0, active:'B', tool:'spin', pick:[null,null], locks:[],
    two:false, swap:false, hc:false, proof:false, guesses:[null,null]
  });
  let s=initial(), result, frame, draw, animation, drag;
  const icon=id=>`<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const name=(k,i)=>E.label(i,s.two,k==='B'&&s.swap);
  const atomName=(k,i)=>k+' · '+name(k,i);
  const label=(node,value)=>{
    if(node.textContent!==value) node.textContent=value;
  };
  const tip=(el,value)=>{
    el.setAttribute('aria-label',value);
    el.title=value;
  };
  const pressed=(el,on)=>{
    if(el.ariaPressed!==String(on)) el.setAttribute('aria-pressed',String(on));
  };
  function segment(group,key) {
    const box=$(group), button=$(key);
    for(const item of box.children) pressed(item,item===button);
    box.style.setProperty('--x',(button.offsetLeft-4)+'px');
    box.style.setProperty('--w',button.offsetWidth+'px');
  }
  function translate() {
    document.documentElement.lang=en?'en':'zh-CN';
    document.querySelectorAll('[data-en]').forEach(el=>{
      if(!el.dataset.zh) el.dataset.zh=el.textContent;
      label(el,t(el.dataset.zh,el.dataset.en));
    });
    document.querySelectorAll('[data-tip]').forEach(el=>{
      const value=t(...el.dataset.tip.split('|'));
      if(el===arena) el.setAttribute('aria-label',value);
      else tip(el,value);
    });
    document.title=document.querySelector('h1').textContent;
  }
  function selectors() {
    const options=['A','B'].flatMap(k=>specimen.atoms.map((_,i)=>
      `<option value="${k}${i}">${atomName(k,i)}</option>`)).join('');
    for(const id of ['first','last']) $(id).innerHTML='<option value="">'+
      (id==='first'?t('起点','From'):t('终点','To'))+'</option>'+options;
  }
  function measureBar() {
    const on=s.tool==='measure';
    $('caliper').hidden=!on;
    if(!on) return;
    const [a,b]=s.pick;
    $('first').value=a||'';
    $('last').value=b||'';
    const position=id=>result[id[0]][Number(id[1])];
    label($('length'),a&&b?G.length(G.sub(position(a),position(b))).toFixed(5):'—');
  }
  function setTool(tool) {
    finish();
    s.tool=tool;
    paint();
  }
  function setMeasurement(i) {
    finish();
    const p=result.pairs[i-1];
    s.pick=['A'+p.i,'B'+p.j];
    s.tool='measure';
    paint();
  }
  function format(d) {
    return d>1e-5 && d<.0005?'<.001':d.toFixed(3);
  }
  function makeRow(i) {
    const node=document.createElement('div');
    node.className='pair';
    node.innerHTML=`<button class="read"><span class="names"><b></b><span></span></span>
        <span class="dist flat"></span><span class="dist depth"></span><span class="dist space"></span></button>
        <button class="fit">${icon('aim')}</button>`;
    const find=sel=>node.querySelector(sel);
    const read=find('.read'),fit=find('.fit'),badge=find('b'),names=find('.names span'),
      flat=find('.flat'),depth=find('.depth'),space=find('.space');
    read.onclick=()=>setMeasurement(i);
    fit.onclick=()=>fitBond(i);
    $('rows').append(node);
    return (p,screen)=>{
      const a=name('A',i), b=name('B',p.j);
      const swatch=specimen.markers[p.element];
      label(badge,s.hc?swatch.symbol:'');
      badge.style.background=swatch.color;
      label(names,a===b?a:a+'–'+b);
      label(flat,format(screen));
      const dz=Math.abs(G.rotate(s.camera,p.delta)[2]);
      label(depth,format(dz));
      label(space,format(p.distance));
      node.classList.toggle('hit',p.distance<=1e-5);
      const locked=s.locks.some(l=>l.i===i);
      if(fit.ariaPressed!==String(locked)) fit.innerHTML=icon(locked?'done':'aim');
      pressed(fit,locked);
      const pair='A '+a+' ↔ B '+b;
      tip(read,t('测距 ','Measure ')+pair+' · '+t('投影 ','screen ')+screen.toFixed(6)+' · '+t('纵深 ','depth ')+dz.toFixed(6)+' · '+t('三维 ','space ')+p.distance.toFixed(6));
      tip(fit,locked?t('解除键对准','Release alignment'):t('对准 ','Align ')+pair);
    };
  }
  const rows=E.terminals.map(makeRow);
  function reading() {
    label($('score').querySelector('strong'),String(result.count));
    $('score').classList.toggle('done',result.count===4);
    result.pairs.forEach((p,i)=>rows[i](p,frame.projection[i]));
    label($('triple'),result.triples.map(x=>(x<0?'−':'+')+Math.abs(x).toFixed(3)).join('  /  '));
    tip($('chirality'),t('按输入位置顺序计算，查看符号含义','Computed in input slot order. Read about the signs.'));
    const guess=s.guesses[Number(s.two)];
    const answered=guess!==null;
    $('table').hidden=s.proof;
    $('reason').hidden=!s.proof;
    label($('predict'),answered?t('看依据','Evidence'):t('做预测','Predict'));
    segment('inspect',s.proof?'predict':'distances');
    if(!s.proof) return;
    pressed($('yes'),guess===true);
    pressed($('no'),guess===false);
    $('certificate').hidden=!answered;
    $('clue').hidden=answered;
    if(!answered) {
      label($('clue'),s.two?
        t('这次有两个氢。先想想，给它们换个编号会改变分子吗？','This time there are two hydrogens. Would changing their numbers change the molecule?'):
        t('先选一个答案，再试着固定一根键。转动另一根键时，留意四个末端的整体偏差。','Make a prediction and fix one bond. Watch the error across all four tips as you twist the other bonds.'));
      return;
    }
    const {possible,rmsd,minimum}=result.fit;
    $('verdict').classList.toggle('revise',guess!==possible);
    const verdict=possible?
      (guess?t('判断正确，可以全合','Correct. A perfect fit exists.'):t('可以全合，两个氢允许互换','A perfect fit exists. H partners can swap.')):
      (guess?t('不能全合，两组取向相反','The opposite orientations prevent a fit.'):t('判断正确，无法全合','Correct. No perfect fit exists.'));
    label($('verdict'),verdict);
    label($('current'),rmsd.toFixed(5));
    label($('minimum'),minimum.toFixed(5));
    $('gauge').style.setProperty('--now',(50*rmsd)+'%');
    $('gauge').style.setProperty('--min',(50*minimum)+'%');
    const note=possible?
      (result.count===4?t('两个氢交换对应后，B 的三重积变为 +3.079，与 A 同向。四对原子已经重合。','Exchanging H partners gives B the same +3.079 orientation as A. All four tips coincide.'):
        t('这组能全合。先对准 Br 和 Cl，再让两个氢按位置配对。当前偏差只说明还没转到位。','Align Br and Cl. The two H atoms can trade partners. The current gap is a pose error.')):
      (rmsd-minimum<1e-5?
        t('偏差已最小。A 的三重积为 +3.079，B 为 −3.079。旋转无法改变符号，四对不可能全合。','At the minimum. The signs (+3.079 and −3.079) survive rotation. All four pairs cannot coincide.'):
        t('转动能减小偏差，但无法改变两组相反的取向。固定一根键，试着触及最小值。','Rotation reduces the gap but preserves the opposite orientations. Align one bond to reach the minimum.'));
    label($('why'),note);
  }
  function nextTip() {
    return s.locks.length===1 && s.locks[0].i===1?2:1;
  }
  function remainingTurn() {
    const i=nextTip();
    return G.twist(result.A,result.B,i,i,s.locks[0]);
  }
  function dial() {
    const twist=s.locks.length===1 && s.tool==='spin' && !animation;
    $('twist').hidden=!twist;
    $('sweep').hidden=twist || s.tool==='measure' || !['end','side','sweep'].includes(s.view) || !!animation;
    if(!twist) return;
    const i=nextTip(), degree=Math.round(-remainingTurn()*180/Math.PI);
    const roll=$('roll');
    if(Math.abs(degree)!==180 || Math.abs(+roll.value)!==180) roll.value=degree;
    label($('offset'),roll.value+'°');
    label($('twist').querySelector('label'),'C–'+name('A',i)+t(' 偏角',' offset'));
    $('twist').style.setProperty('--center',(roll.offsetLeft+roll.offsetWidth/2)+'px');
  }
  function instructions() {
    const n=s.locks.length, complete=result.count===4;
    let title, note, action;
    if(complete) {
      title=s.swap?t('重做实验','Start again'):t('交换氢编号','Swap H labels');
      note=s.swap?t('编号变了，空间位置没变。两个氢仍能各自找到重合点。','Labels changed. Each H still has a coincident partner.'):
        t('四对原子都重合了。把 B 上两个氢的编号对调，还能重合吗？','All four pairs coincide. Will relabelling the two H atoms on B change that?');
      action=s.swap?reset:rename;
    } else if(n<2 || s.two) {
      const i=nextTip();
      title=t('对准 C–','Align C–')+name('A',i);
      note=n===1?t('第一根键已锁定。把第二根键的偏角转到 0°，或点按钮直接对准。',
        'One bond is fixed. Twist to 0° or use the button to align the next one.'):
        t('中心碳固定。先预测能否全合，再选两根键依次对准。','Predict a fit, then align two bonds. Both carbons stay fixed.');
      if(n===1 && result.pairs[i-1].distance<=1e-5) {
        title=t('锁定 C–','Fix C–')+name('A',i);
        note=t('第二根键也对准了。锁住它，再比较另外两对原子的距离。','The second bond lines up. Fix it and compare the remaining distances.');
      }
      if(s.two && n===2) note=t('两个氢可以交换配对。试着先对准溴和氯。','Hydrogen partners may switch. Try aligning Br and Cl first.');
      action=()=>fitBond(i,s.two && n===2);
    } else if(s.view==='end' || s.view==='sweep') {
      title=t('转到侧面','See side view');
      note=s.view==='end'?
        t('投影重合了。拖动标尺，把视角慢慢转到侧面。','The projections coincide. Drag the slider to look from the side.'):
        t('投影和纵深都在变。观察三维偏差有没有变化。','Screen and depth offsets change. What happens to the spatial distance?');
      action=()=>{s.tool='spin';turnView('side')};
    } else if(s.view==='side') {
      title=t('把 F 换成 H','Replace F with H');
      note=t('两根键已定住姿态，另外两点仍错开。把两台的氟都换成氢试试。','Two bonds fix the pose. Two tips still miss. Try changing F to H on both models.');
      action=()=>change(true);
    } else {
      title=t('沿偏差方向看','Look end-on');
      note=t('两根键已对准。换个视角，能让四对原子看起来都重合吗？','Two bonds aligned. Can a different view make all four pairs look coincident?');
      action=()=>{s.tool='spin';turnView('end')};
    }
    label($('guide'),note);
    label($('next').querySelector('span'),title);
    $('next').onclick=action;
    const hint=s.tool==='measure'?t('点两颗原子或用选择框','Pick two atoms or use the lists'):
      s.tool==='orbit'?t('拖动可同时观察两台','Drag to view both models'):
      n===1?t('拖动可绕已锁定的键转动','Drag to twist about the fixed bond'):
      s.overlay?t('拖动 B 旋转 · A 保持不动','Drag B to rotate · A stays fixed'):
      phone.matches?t('拖动转动 '+s.active,'Drag to turn '+s.active):
      t('拖动转模型 · 拖 B 的中心碳到 A 可叠合','Drag to rotate · Move B’s carbon onto A to overlay');
    label($('hint'),hint);
  }
  function paint() {
    const {width,height}=arena.getBoundingClientRect();
    if(!width || !height || !draw) return;
    result=E.evaluate(s.A,s.B,s.two);
    frame=D.layout(s,result,width,height,phone.matches);
    const {atoms,shown,joined,scale}=frame;
    arena.dataset.tool=s.tool;
    $('desk').innerHTML=D.bench(s,frame,t);
    draw(width,height,scale,(joined?['B']:shown).map(k=>atoms[k]));
    $('marks').innerHTML=renderOffsets(s,frame,result);
    $('save').disabled=!!animation || !!drag;
    $('next').disabled=!!animation || !!drag;
    $('rename').hidden=!s.two;
    pressed($('rename'),s.swap);
    pressed($('contrast'),s.hc);
    document.body.classList.toggle('hc',s.hc);
    for(const k of ['front','end','side','back']) pressed($(k),s.view===k);
    segment('tools',s.tool);
    segment('layout',s.overlay?'overlay':phone.matches?'only'+s.active:'split');
    segment('choice',s.two?'two':'four');
    reading();
    measureBar();
    dial();
    if(!animation) {
      if(s.view==='end') $('angle').value=0;
      if(s.view==='side') $('angle').value=90;
      label($('degrees'),$('angle').value+'°');
      instructions();
    }
  }

  function finish() {
    if(!animation) return;
    cancelAnimationFrame(animation.id);
    Object.assign(s,animation.to);
    animation=null;
    paint();
  }
  function tween(to,ms) {
    if(animation) {
      cancelAnimationFrame(animation.id);
      to={...animation.to,...to};
    }
    const from={...s}, start=performance.now();
    animation={to};
    function step(now) {
      const p=reduce.matches?1:Math.min(1,Math.max(0,(now-start)/ms));
      if(p===1) return finish();
      const u=p*p*(3-2*p);
      for(const [key,target] of Object.entries(to)) {
        s[key]=key==='join'?from[key]+u*(target-from[key]):G.slerp(from[key],target,u);
      }
      animation.id=requestAnimationFrame(step);
      paint();
    }
    step(start);
  }
  function layout(overlay,key) {
    s.overlay=overlay;
    s.active=key;
    tween({join:overlay?1:0},320);
  }
  function fitBond(i,restart=false) {
    finish();
    s.tool='spin';
    const wasLocked=s.locks.some(l=>l.i===i);
    if(s.locks.length===2 || wasLocked || restart) s.locks=[];
    if(wasLocked && !restart) return paint();
    const lock=s.locks[0];
    let j=result.pairs[i-1].j;
    if(lock && lock.j===j) j=7-j;
    const delta=G.register(result.A,result.B,i,j,lock);
    s.locks.push({i,j});
    s.active='B';
    s.overlay=true;
    if(s.view!=='front') s.view='';
    tween({B:G.compose(delta,s.B),join:1},lock?540:455);
  }
  function turnView(view) {
    if(animation && (!animation.to.camera || view==='back')) finish();
    const target=view==='front'?startView:view==='back'?
      G.compose(G.axis(G.Y,Math.PI),s.camera):E.views(result)[view];
    s.view=view;
    tween({camera:target},485);
  }
  function change(two) {
    finish();
    if(s.two===two) return;
    s.two=two;
    if(s.view!=='front') s.view='';
    s.swap=false;
    s.pick=[null,null];
    s.tool='spin';
    if(s.locks.some(l=>l.i>=3 && l.j!==l.i)) s.locks=[];
    selectors();
    paint();
  }
  function rename() {
    finish();
    s.swap=!s.swap;
    selectors();
    paint();
  }
  function reset() {
    finish();
    drag=null;
    s={...initial(),hc:s.hc};
    selectors();
    paint();
  }
  function releaseMotion() {
    if(s.locks.length===2) s.locks=[];
    if(s.view!=='front') s.view='';
  }
  function applyTurn(delta,target,base) {
    if(target==='camera') {
      s.camera=G.compose(delta,base);
      s.view='';
    } else {
      releaseMotion();
      const world=G.compose(G.inverse(s.camera),G.compose(delta,s.camera));
      s[target]=G.compose(world,base);
    }
  }
  function cursor(event) {
    const box=arena.getBoundingClientRect();
    return {x:event.clientX-box.left,y:event.clientY-box.top};
  }
  const panel=p=>s.overlay?'B':phone.matches?s.active:p.x<frame.width/2?'A':'B';
  const under=p=>D.visible(frame.atoms[panel(p)],p.x,p.y,frame.scale);
  function begin(e) {
    if(!draw || !e.isPrimary || e.button>0 || drag) return;
    finish();
    const p=cursor(e), atom=under(p);
    const selected=panel(p);
    if(s.tool==='measure') {
      if(atom) {
        const key=atom.key+atom.i;
        s.pick=s.pick[0] && !s.pick[1]?[s.pick[0],key]:[key,null];
        paint();
      }
      return;
    }
    const camera=s.tool==='orbit'||e.shiftKey;
    const move=!camera && !s.overlay && !phone.matches && atom?.key==='B' && atom.i===0;
    const target=camera?'camera':selected;
    s.active=selected;
    arena.setPointerCapture(e.pointerId);
    arena.focus({preventScroll:true});
    drag={id:e.pointerId,p,target,base:s[target],pivot:frame.atoms[selected][0],
      scale:frame.scale,move,moved:false};
    paint();
  }
  function motion(e) {
    if(!drag || drag.id!==e.pointerId) return;
    const p=cursor(e);
    const {p:start,target,pivot,scale,base,move}=drag;
    if(!drag.moved && D.distance(p,start)<2) return;
    drag.moved=true;
    if(move) {
      s.join=Math.max(0,Math.min(1,(start.x-p.x)/(frame.width/2)));
    } else if(target!=='camera' && s.locks.length===1) {
      const lock=s.locks[0];
      const n=result.A[lock.i];
      const angle=(p.x-start.x-p.y+start.y)*Math.PI/(scale*1.8);
      s[target]=G.compose(G.axis(n,angle),base);
      releaseMotion();
    } else {
      const arc=p=>G.trackball((p.x-pivot.x)/scale,(pivot.y-p.y)/scale);
      applyTurn(G.arc(arc(start),arc(p)),target,base);
    }
    paint();
  }
  function end(e) {
    if(!drag || drag.id!==e.pointerId) return;
    const {move}=drag;
    drag=null;
    if(move) return layout(e.type!=='pointercancel' && s.join>.48,'B');
    paint();
  }
  arena.addEventListener('pointerdown',begin);
  arena.addEventListener('pointermove',motion);
  for(const event of ['pointerup','pointercancel','lostpointercapture']) arena.addEventListener(event,end);
  arena.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.altKey || e.metaKey || drag) return;
    finish();
    const key=e.key.toLowerCase(), angle=Math.PI/36;
    const turns={arrowleft:[G.Y,-1],arrowright:[G.Y,1],arrowup:[G.X,-1],arrowdown:[G.X,1],
      q:[G.Z,1],e:[G.Z,-1]};
    if(turns[key]) {
      e.preventDefault();
      const [axis,d]=turns[key], target=e.shiftKey||s.tool==='orbit'?'camera':s.active;
      if(target!=='camera' && s.locks.length===1) {
        s[target]=G.compose(G.axis(result.A[s.locks[0].i],angle*d),s[target]);
        releaseMotion();
      } else applyTurn(G.axis(axis,angle*d),target,s[target]);
      paint();
    } else if(key==='a'||key==='b') layout(false,key.toUpperCase());
    else if(key==='o') layout(!s.overlay,'B');
    else if(key==='?') help();
    else if(key==='escape') { s.locks=[]; setTool('spin'); }
  });

  function explainFit() {
    label($('title'),t('旋转能做到哪一步','What rotation can achieve'));
    const rows=[
      [t('把四个偏差合成一个量','One number for four distances'),
       t('把四个末端原子的三维偏差分别平方，取平均，再开平方。这就是这里的均方根偏差，单位是一根键。黑点标当前值，绿线标最小值。标尺从 0 到 2。','RMSD is the square root of the mean of the four squared 3D tip distances. The dot marks the current value, the green tick the minimum. The scale spans 0 to 2 bond lengths.')],
      [t('为什么有下限','Why the lower bound exists'),
       t('只看这四根等长、等角的键。把 A 与按元素配对的 B 联系起来的正交变换记为 Q。四面体的对称性给出 RMSD² = 2 − ⅔ tr(Q)。四个取代基互异时，镜像使 Q 的行列式为 −1，迹最大为 1。因此最小值是 √(4/3)。固定任意一根对应键就能达到这个值。','For these four equal, tetrahedrally spaced bonds, let Q map A to the paired B. Symmetry gives RMSD² = 2 − ⅔ tr(Q). With four distinct tips, reflection forces det(Q) = −1 and the trace is at most 1. Aligning any one bond attains the minimum √(4/3).')],
      [t('多一个可选的配对','A second legal correspondence'),
       t('把氟换成氢后，两个氢交换对应也合法。交换一次会把配对顺序下的三重积变号。此时能用旋转把四根键全部对齐，最小值是 0。表格里的三重积始终按输入槽位计算。','With two H atoms, a second correspondence is legal. Exchanging them reverses the ordered triple product. A proper rotation can then match all four tips and attain zero. The table keeps the original slot order throughout.')],
      [t('亲手复验','Try it'),
       t('回到第一组。对准 Br，缓慢转动 Cl 的偏角。整体偏差保持不变，单个原子的偏差却在变。再换到双氢，看清零发生在哪个角度。','Use the first specimen. Align Br and slowly vary the Cl offset. Individual distances move while RMSD stays fixed. Replace F with H and find the angle at which RMSD vanishes.')]
    ];
    showGuide(rows);
  }
  function help() {
    label($('title'),t('实验说明','Lab guide'));
    const sections=[
      [t('叠合和旋转','Overlay and rotate'),
        t('两台的中心碳都固定在各自原点。拖动球棍旋转整座模型，或把 B 的中心碳拖向 A。手机点 A、B 或叠合。叠合时薄荷色虚线是 A，实体是 B。',
          'Both carbons stay at their local origins. Drag a model to rotate it, or drag B’s carbon onto A. On small screens choose A, B or Overlay. In overlay the mint outline is A, the solid model B.')],
      [t('两根键','Two bonds'),
        t('点配对行右端的准星，选第一根键。拖动只能绕该键旋转。再选另一根键，姿态就定了。点勾解除约束，或在两键对准后直接拖动重新尝试。',
          'Use a crosshair to line up a bond. Drag to twist about it. Pick a second bond to fix the pose. Click a check mark to unlock, or drag after the second fit to try again.')],
      [t('测量与观察','Measure and inspect'),
        t('投影按共用原点计算，去掉前后深度。三维偏差才用于判定。点配对读数可单查一对。用测距点两颗球，或从列表选择被挡住的原子。用相机转动观察方向，分子姿态保持不变。',
          'Screen offsets omit depth and use a common origin. Only spatial distances count. Click a row to inspect a pair. Tap two spheres in Measure or use the lists for hidden atoms. The camera changes only the view.')],
      [t('有向三重积','Signed triple product'),
        t('左值是 A，右值是 B。按输入槽 Br、Cl、F、H 的顺序，前三点分别减去末点，计算行列式。符号表示这一顺序的空间取向，不能直接当作 R 或 S。换成双氢后仍按原槽记录，判定重合时两个氢可以互换。',
          'A is on the left, B on the right. In input slot order Br, Cl, F, H, subtract the last point from the first three and take their determinant. Its sign describes this ordering, not an R/S assignment. The slots stay fixed in the control, but H partners can exchange.')],
      [t('键盘','Keyboard'),
        t('Tab 聚焦实验台。A、B 选台，O 叠合或分开。方向键与 Q、E 每次旋转 5°，按住 Shift 转相机。Esc 解锁。Tab 可访问全部按钮和测距列表。',
          'Tab to the stage. A or B selects a model. O toggles overlay. Arrows and Q/E turn 5° per press. Hold Shift to move the camera. Esc unlocks. All buttons and measurement lists are in the tab order.')]
    ];
    showGuide(sections);
  }
  function showGuide(sections) {
    $('explain').innerHTML=sections.map(([h,p])=>`<h3>${h}</h3><p>${p}</p>`).join('');
    $('manual').showModal();
    $('manual').scrollTop=0;
  }
  function download() {
    if(animation || drag || !draw) return;
    const {width,height,scale,atoms,shown}=frame;
    const rect=arena.getBoundingClientRect();
    const matrix=G.matrix;
    const models={};
    for(const key of ['A','B']) {
      const group=atoms[key];
      models[key]={
        source:key==='A'?'input':'reflected input across x = 0',
        pose:s[key],rotation:matrix(s[key]),centerCSS:[group[0].x,group[0].y],
        atoms:group.map(a=>({
          slot:specimen.atoms[a.i].id,element:a.element,label:a.label,
          xyz:result[key][a.i],eye:a.eye,screenCSS:[a.x,a.y],radius:a.radius
        })),
        triple:result.triples[key==='A'?0:1]
      };
    }
    const pairKey=i=>specimen.atoms[i].id;
    const {pick:[a,b]}=s;
    const location=key=>result[key[0]][Number(key[1])];
    const record={
      schema:'mirror-lab/1',formula:s.two?'CH2BrCl':'CHBrClF',unit:specimen.unit,swappedLabels:s.swap,
      projection:{kind:'orthographic',pose:s.camera,rotation:matrix(s.camera),view:s.view||'free',
        sizeCSS:[width,height],originCSS:[rect.left,rect.top],pxPerBond:scale,shown,
        layout:s.overlay?'overlay':phone.matches?'single':'split'},
      models,
      pairs:result.pairs.map(({i,j,element,distance,delta},idx)=>({
        a:pairKey(i),b:pairKey(j),element,labelA:name('A',i),labelB:name('B',j),
        delta,distance,projected:frame.projection[idx],depth:Math.abs(G.rotate(s.camera,delta)[2])
      })),
      matched:result.count,epsilon:1e-5,fit:result.fit,locks:s.locks.map(({i,j})=>[pairKey(i),pairKey(j)]),
      measurement:s.tool==='measure' && a && b?{endpoints:s.pick.map(k=>[k[0],pairKey(+k[1])]),
        distance:G.length(G.sub(location(a),location(b)))}:null
    };
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)+'\n'],{type:'application/json'}));
    link.download='mirror-'+record.formula+'-'+record.projection.view+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  $('split').onclick=()=>layout(false,'B');
  $('onlyA').onclick=()=>layout(false,'A');
  $('onlyB').onclick=()=>layout(false,'B');
  $('overlay').onclick=()=>layout(true,'B');
  $('roll').oninput=e=>{
    const angle=remainingTurn()+Number(e.target.value)*Math.PI/180;
    s.B=G.compose(G.axis(result.A[s.locks[0].i],angle),s.B);
    releaseMotion();
    paint();
  };
  $('predict').onclick=()=>{s.proof=true;paint()};
  $('distances').onclick=()=>{s.proof=false;paint()};
  for(const k of ['yes','no']) $(k).onclick=()=>{s.guesses[Number(s.two)]=k==='yes';paint()};
  $('angle').oninput=e=>{
    const degrees=Number(e.target.value);
    s.view=degrees===0?'end':degrees===90?'side':'sweep';
    s.camera=G.compose(G.axis(G.Y,degrees*Math.PI/180),E.views(result).end);
    paint();
  };
  for(const id of ['front','end','side','back']) $(id).onclick=()=>turnView(id);
  for(const id of ['spin','orbit','measure']) $(id).onclick=()=>setTool(id);
  $('first').onchange=e=>{s.pick[0]=e.target.value||null;paint()};
  $('last').onchange=e=>{s.pick[1]=e.target.value||null;paint()};
  $('clear').onclick=()=>{s.pick=[null,null];paint()};
  $('four').onclick=()=>change(false);
  $('two').onclick=()=>change(true);
  $('rename').onclick=rename;
  $('lang').onclick=()=>{en=!en;translate();selectors();paint()};
  $('contrast').onclick=()=>{s.hc=!s.hc;paint()};
  $('reset').onclick=reset;
  $('save').onclick=download;
  $('help').onclick=$('chirality').onclick=help;
  $('derivation').onclick=explainFit;
  $('close').onclick=()=>$('manual').close();
  $('manual').onclick=e=>{if(e.target===$('manual')) $('manual').close()};
  function graphics(on) {
    draw=null;
    if(on) {
      try { draw=createStudio(glCanvas); }
      catch(error) { console.error(error.message); }
    }
    $('gpu').hidden=!!draw;
    document.querySelector('aside').inert=!draw;
    for(const el of document.querySelectorAll('.studio button,.studio input,.studio select')) el.disabled=!draw;
    $('save').disabled=!draw;
    if(draw) paint();
  }
  glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault(); graphics(false)});
  glCanvas.addEventListener('webglcontextrestored',()=>graphics(true));
  new ResizeObserver(paint).observe(arena);
  translate();
  selectors();
  graphics(true);
  requestAnimationFrame(()=>document.body.classList.add('ready'));
})();
