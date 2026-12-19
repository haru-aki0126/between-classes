(()=>{
  const $=s=>document.querySelector(s);
  const desk=$('.scene'), nap=$('#nap'), canvas=$('#dream-canvas'), c=canvas.getContext('2d');
  const music=$('#music-player'), params=new URLSearchParams(location.search);
  const kinds=['sheep','board','paper','photo'], settings={sensitivity:1,duration:60};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const day=()=>new Date().toLocaleDateString('sv-SE');
  const plate=document.createElement('canvas');
  plate.width=480; plate.height=300;
  const ink=plate.getContext('2d');
  let active=false, exiting=false, frame=0, timer, kind, token=0, focusBefore;
  let pointer=null, marks=[], travel=0, veil, scraps=[], fleece=[],volume=true,audio,ambient,previousVolume;
  function read(key){try{return localStorage.getItem(key)}catch{return null}}
  function daily(){
    const key='classroom.dream.'+day(), saved=read(key);
    if(kinds.includes(saved))return saved;
    const k=kinds[Math.floor(Math.random()*4)];
    try{localStorage.setItem(key,k)}catch{}
    return k;
  }
  async function source(){
    let rows=[];
    try{
      const db=await new Promise((ok,no)=>{const r=indexedDB.open('classroom-folds',1);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
      try{rows=await new Promise((ok,no)=>{const r=db.transaction('entries').objectStore('entries').getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}finally{db.close()}
    }catch{}
    rows=rows.filter(r=>r.day===day()&&new Date(r.at).getHours()<12).sort((a,b)=>b.at-a.at);
    const page=rows.find(r=>r.data?.bits?.length||r.data?.lines?.length||r.data?.art)?.data;
    const url=page?.art||read('classroom.morning.sketch.'+day());
    let photo=null;
    if(url){photo=new Image();photo.src=url;try{await photo.decode()}catch{photo=null}}
    return {photo,page,words:rows.map(r=>r.text||r.data?.words).find(Boolean)||''};
  }
  function makePlate({photo,page,words=''}){
    ink.fillStyle='#fff5dc';ink.fillRect(0,0,480,300);
    ink.strokeStyle='#cabfa8';ink.lineWidth=1;
    for(let y=62;y<294;y+=39){ink.beginPath();ink.moveTo(21,y);ink.lineTo(459,y+2);ink.stroke()}
    if(photo){const scale=Math.min(420/photo.width,230/photo.height);ink.drawImage(photo,28,34,photo.width*scale,photo.height*scale)}
    for(const line of page?.lines||[]){ink.beginPath();line.points.forEach(([x,y],i)=>ink[i?'lineTo':'moveTo'](x*480,y*300));ink.strokeStyle=line.color;ink.lineWidth=3;ink.stroke()}
    for(const bit of page?.bits||[]){ink.fillStyle=['#a5baab','#eac696','#d7abb0'][Math.abs(bit.k)%3];ink.save();ink.translate(bit.x*480,bit.y*300);ink.rotate(bit.a||0);ink.fillRect(-11,-9,24,18);ink.restore()}
    ink.fillStyle='#746f64';ink.font='20px serif';ink.fillText(words.slice(0,21),22,46);
    if(!words&&!photo&&!page){ink.font='16px serif';ink.fillText('一、',24,47);ink.fillText('（       ）',292,121)}
  }
  function path(d,fill,stroke,width=2){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}}
  function oval(x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill()}
  function sheep(){
    path('M328 493 Q328 528 323 542 M368 501 L366 544 M480 496 L478 542 M508 483 L510 534',null,'#8d9182',8);
    path('M278 419 Q283 362 345 346 Q427 310 494 353 Q552 377 547 437 Q544 502 467 512 Q383 533 316 500 Q277 478 278 419Z','#dacdb4','#a69e8b');
    c.save();c.translate(300,357);c.scale(.48,.5);c.drawImage(plate,0,0);c.restore();
    for(const tuft of fleece)if(!tuft.cut){oval(tuft.x,tuft.y,30,29,'#fff7e4');path('M'+(tuft.x-12)+' '+(tuft.y+10)+' q8 9 15 1',null,'#e1d7bd',2)}
    path('M499 382 Q526 343 558 363 Q575 367 576 392 Q601 406 582 427 Q561 450 536 439 Q509 430 499 405Z','#b4bcac','#939c8e');
    path('M521 376 Q484 353 485 374 Q492 390 519 388Z','#c8cebd','#939c8e');
    path('M548 392 q8 7 15 -1',null,'#667669',3);
  }
  function world(){
    c.fillStyle='#f2ecda';c.fillRect(0,0,900,900);
    path('M0 406 Q190 399 340 452 T650 438 Q790 397 900 415 L900 900 H0Z','#d8dfce');
    path('M0 485 Q245 426 475 503 T900 464 V900 H0Z','#c4d2be');
    path('M0 577 Q260 484 493 541 T900 517 V900 H0Z','#e6ddc6');
    path('M62 669 Q425 642 821 686 L740 754 Q398 714 62 669Z','#dfd5bd');
  }
  let stage, dailyKind, cursor, wipes, memoryMask, reveal, dust, boardWords, rubbing, lastSnip, shearDistance;
  const cue=$('#dream-cue');
  const hint={
    sheep:'按住羊毛，沿着毛尖慢慢剪',
    board:'按住板擦或粉笔字，来回擦一擦',
    paper:'沿纸翼拖动，让它落回掌心',
    photo:'捏住右边的页角，向左翻'
  };
  function enterMotif(){
    if(stage!=='opening'||dailyKind==='sheep'||!scraps.length)return;
    kind=dailyKind;stage='motif';pointer=null;cursor=null;
    nap.dataset.toy=kind;cue.textContent=hint[kind];
    render(performance.now());
  }
  function scissors(p){
    c.save();c.translate(p.x,p.y);c.rotate(-.45);
    const angle=.12+.25*(.5+.5*Math.cos(shearDistance*.1));
    for(const sign of [-1,1]){
      c.save();c.rotate(sign*angle);
      path('M-3 -3 L-35 0 Q-34 3 -3 3 L16 3 L16 -2Z','#bdc6bd','#757e72',1.8);
      c.beginPath();c.ellipse(22,0,9,5,0,0,Math.PI*2);c.strokeStyle='#a77c63';c.lineWidth=4;c.stroke();
      c.restore();
    }
    oval(0,0,2.6,2.6,'#686e61');c.restore();
  }
  function drawShearing(now){
    sheep();
    for(const s of scraps){
      const t=reduced.matches?1:Math.min(1,(now-s.born)/860);
      const flutter=Math.sin(Math.PI*t);
      const x=s.fromX+(s.x-s.fromX)*t+flutter*13, y=s.fromY+(s.y-s.fromY)*t*t;
      c.save();c.translate(x,y);c.rotate(s.a*t+flutter*.4);
      if(t<1){c.globalAlpha=1-t;oval(0,0,22,16,'#fff7e4')}
      c.globalAlpha=t;
      path('M-36 -17 L32 -19 L40 8 L31 18 L-37 16Z','#fbefd5','#bda98c',1.5);
      c.save();c.clip(new Path2D('M-33 -15 L31 -16 L36 9 L29 14 L-34 14Z'));c.drawImage(plate,s.u,s.v,132,64,-35,-15,70,31);c.restore();
      path('M30 18 l0 -9 10 -1',null,'#bdac92',1.3);
      c.restore();
    }
    scissors(cursor||{x:564,y:509});
  }
  const bx=87,by=224,bw=726,bh=424;
  const sayings=['风把值日表吹翻了','今天的云像一只羊','粉笔盒里还有一颗糖','窗台的小草发芽了','铃响前，再趴一会儿','这朵云，借你画一半','有人在课本背面画海','风把铃声吹远了'];
  let lastSaying='', storyDream=false, strokes=0;
  function freshBoard(){
    strokes=0;
    const choices=sayings.filter(line=>line!==lastSaying);
    lastSaying=choices[Math.floor(Math.random()*choices.length)];
    veil=document.createElement('canvas');veil.width=bw;veil.height=bh;
    const v=veil.getContext('2d');
    v.fillStyle='rgba(210,219,197,.12)';v.fillRect(0,0,bw,bh);
    v.fillStyle='#ede9d4';v.textAlign='left';v.font='30px "Kaiti SC", KaiTi, serif';
    v.fillText('星期三',48,64);v.font='22px "Kaiti SC", KaiTi, serif';v.fillText('函数与图像',49,133);
    v.font='italic 29px Georgia, serif';v.fillText('y = x² − 2x',50,198);v.fillText('x = 1',89,264);
    v.strokeStyle='#d5dcbe';v.lineWidth=2.6;v.beginPath();v.moveTo(385,245);v.lineTo(646,245);v.moveTo(500,307);v.lineTo(500,92);v.moveTo(396,126);v.quadraticCurveTo(510,420,621,117);v.stroke();
    v.strokeStyle='#ded6a4';v.beginPath();v.moveTo(45,78);v.lineTo(190,80);v.stroke();
    let seed=183;
    const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    v.globalCompositeOperation='destination-out';v.fillStyle='rgba(0,0,0,.60)';
    for(let i=0;i<14000;i++)v.fillRect(rand()*bw,rand()*bh,1.2,1.3);
    v.globalCompositeOperation='source-over';
    wipes=document.createElement('canvas');wipes.width=bw;wipes.height=bh;memoryMask=wipes.cloneNode();reveal=wipes.cloneNode();dust=[];
  }
  function drawBoard(now){
    c.fillStyle='#e4dfcf';c.fillRect(0,0,900,900);
    path('M0 130 L900 65 L900 122 L0 193Z','#eae5d7');
    c.fillStyle='#b49d79';c.fillRect(bx-11,by-11,bw+22,bh+24);
    c.fillStyle='#486357';c.fillRect(bx,by,bw,bh);
    const r=reveal.getContext('2d');r.clearRect(0,0,bw,bh);
    r.fillStyle='#fcf1c7';r.font='27px "Kaiti SC",KaiTi,serif';
    r.fillText(lastSaying,53,199,325);
    if(boardWords)r.fillText(boardWords.slice(0,14),52,268,340);
    r.globalCompositeOperation='destination-in';r.drawImage(memoryMask,0,0);r.globalCompositeOperation='source-over';c.drawImage(reveal,bx,by);
    c.drawImage(veil,bx,by);c.drawImage(wipes,bx,by);
    if(storyDream){
      c.save();
      c.fillStyle='#b9d7d4bd';
      c.fillRect(0,0,900,900);
      path('M0 635 L900 718 V811 L0 724Z','#9286c176');
      c.fillStyle='#577974';
      c.fillRect(bx,by,bw,bh);
      c.globalAlpha=.25;
      c.drawImage(veil,bx,by);
      c.globalAlpha=1;
      c.textAlign='center';
      c.font='52px "Kaiti SC",KaiTi,serif';
      c.fillStyle='#fff7ce';
      c.fillText('下 课 后 出 来 。',450,447);
      c.font='27px "Kaiti SC",KaiTi,serif';
      const echoes=[[260,320],[615,543],[585,282],[258,581],[654,358]];
      c.fillStyle='#d8f1e693';
      for(const [x,y] of echoes.slice(0,Math.floor(strokes/18)))c.fillText('下课后出来。',x,y);
      c.restore();
    }
    path('M68 655 L830 655 L843 669 L59 669Z','#c8b38e','#a39076');
    path('M654 655 l35 -2 M700 655 l22 1',null,'#f2e7cc',5);
    const p=cursor||{x:282,y:647};c.save();c.translate(p.x,p.y);c.rotate(pointer?(pointer.angle||0):-.055);
    c.fillStyle='#354e44';c.fillRect(-36,-11,72,25);c.fillStyle='#a17a54';c.fillRect(-37,-18,74,24);
    c.fillStyle='#c8a783';c.fillRect(-34,-18,68,15);path('M-26 -13 q19 -2 43 1',null,'#b39575',1.5);c.restore();
    for(const d of dust){const t=(now-d.t)/660;if(t>=1)continue;
      c.globalAlpha=(1-t)*.62;oval(d.x+d.dx*t,d.y+32*t*t,1.7,1.2,'#e1dcc6');}
    c.globalAlpha=1;
  }
  function rub(from,to,elapsed){
    const dist=Math.hypot(to.x-from.x,to.y-from.y);
    if(dist===0)return false;
    const v=veil.getContext('2d'), w=wipes.getContext('2d');
    const step=8, angle=Math.atan2(to.y-from.y,to.x-from.x);
    pointer.angle=.19*Math.sin(2*angle);
    let moved=false,i=step-pointer.remainder;
    for(;i<=dist;i+=step){
      const x=from.x+(to.x-from.x)*i/dist-bx,y=from.y+(to.y-from.y)*i/dist-by;
      if(x < -34 || x>bw+34 || y < -16 || y>bh+16)continue;
      v.save();v.translate(x,y);v.rotate(pointer.angle);v.globalCompositeOperation='destination-out';
      v.fillStyle='rgba(0,0,0,'+Math.min(.35,.17*settings.sensitivity)+')';v.fillRect(-34,-13,68,26);
      for(let k=-14;k<=14;k+=4){v.fillStyle='rgba(0,0,0,.06)';v.fillRect(-35,k,70,2)}v.restore();
      w.save();w.translate(x,y);w.rotate(pointer.angle);w.clearRect(-34,-13,68,26);
      w.fillStyle='rgba(211,216,190,.07)';w.fillRect(-33,-6,64,1.4);w.fillRect(-29,12,57,1);w.restore();
      if(!reduced.matches&&Math.random()<.32)dust.push({x:x+bx,y:y+by+13,t:performance.now(),dx:Math.random()*12-6});
      const m=memoryMask.getContext('2d');m.fillStyle='rgba(0,0,0,.07)';m.fillRect(x-32,y-11,64,22);
      moved=true;
    }
    pointer.remainder=(pointer.remainder+dist)%step;
    if(storyDream && moved)strokes+=dist/8;
    if(moved)toolSound('rub',Math.min(1,dist/Math.max(8,elapsed)));
    return moved;
  }
  function toolSound(type,speed){
    if(!volume||!audio||!ambient)return;
    const now=audio.currentTime;
    if(type==='snip'&&now-lastSnip<.08)return;
    if(type==='snip')lastSnip=now;
    if(type==='rub'&&rubbing){
      rubbing.filter.frequency.setTargetAtTime(400+speed*1000,now,.04);
      rubbing.gain.gain.cancelScheduledValues(now);rubbing.gain.gain.setTargetAtTime(.025+speed*.045,now,.03);
      rubbing.gain.gain.setTargetAtTime(.0001,now+.055,.05);return;
    }
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    source.buffer=ambient.source.buffer;source.loop=true;filter.type='bandpass';filter.Q.value=type==='rub'?.68:1.7;
    filter.frequency.value=type==='rub'?820:3600;gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(type==='rub'?.045:.09,now+.008);
    gain.gain.setTargetAtTime(.0001,now+.032,type==='rub'?.055:.015);
    source.connect(filter).connect(gain).connect(audio.destination);source.start(now);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()};
    if(type==='snip')source.stop(now+.14);else rubbing={source,filter,gain};
  }
  function releaseTool(){
    pointer=null;cursor=null;
    if(rubbing){const t=audio.currentTime;rubbing.gain.gain.cancelScheduledValues(t);rubbing.gain.gain.setTargetAtTime(.0001,t,.035);rubbing.source.stop(t+.2);rubbing=null}
  }
  const palmInk=document.createElement('canvas');
  palmInk.width=480;palmInk.height=300;
  const nib=palmInk.getContext('2d');
  let planeState='arriving', opening=0, openTarget=0, lastPaint=0, tossedAt=0, lift=0, hasDoodle=false;
  const planeHints={
    arriving:hint.paper, landed:'轻点掌心的纸飞机，摊开看看',
    open:'在纸上划几笔，或把右下角向里折',
    folded:'按住飞机往上抛，松手让它飞一圈；轻点可再展开',
    flying:''
  };
  function planeTo(state){
    planeState=state;cue.textContent=planeHints[state];
  }
  function onWing(p){return Math.abs(p.x-468)<126&&Math.abs(p.y-(528-lift))<64}
  function inSheet(p){return p.x>=268&&p.x<=664&&p.y>=350&&p.y<=598}
  function planeDown(p){
    if(planeState==='arriving')return 'guide';
    if(planeState==='landed'||planeState==='folded')return onWing(p)?'wing':null;
    if(planeState!=='open'||opening<.97||!inSheet(p))return null;
    return (664-p.x)+(598-p.y)<72?'corner':'ink';
  }
  function planeMove(p,prev,action){
    const d=Math.hypot(p.x-prev.x,p.y-prev.y);
    if(!d)return false;
    if(action==='guide'&&planeState==='arriving'){
      travel=Math.min(380,travel+d*settings.sensitivity);
      if(travel===380)planeTo('landed');
    }else if(action==='corner'){
      openTarget=1-Math.min(1,Math.max(0,(pointer.start.x-p.x+pointer.start.y-p.y)/150));
    }else if(action==='ink'){
      const pos=q=>[(q.x-268)*480/396,(q.y-350)*300/248];
      nib.strokeStyle='#6b8190';nib.lineWidth=3;nib.lineCap=nib.lineJoin='round';
      nib.beginPath();nib.moveTo(...pos(prev));nib.lineTo(...pos(p));nib.stroke();hasDoodle=true;
    }else if(action==='wing'&&planeState==='folded'){
      lift=Math.min(85,Math.max(0,pointer.start.y-p.y));
    }else return false;
    return true;
  }
  function planeUp(p,cancelled){
    if(pointer.action==='corner'){
      if(!cancelled&&openTarget<.66){openTarget=0;planeTo('folded')}else openTarget=1;
    }else if(pointer.action==='wing'&&!cancelled){
      if(planeState==='folded'&&pointer.start.y-p.y>40){
        tossedAt=performance.now();planeTo('flying');
      }else if(Math.hypot(p.x-pointer.start.x,p.y-pointer.start.y)<15){
        openTarget=1;planeTo('open');
      }
    }
    lift=0;
  }
  function palmPlane(now){
    const dt=Math.min(80,Math.max(0,now-lastPaint));lastPaint=now;
    opening=reduced.matches?openTarget:openTarget+(opening-openTarget)*Math.exp(-dt/84);
    if(Math.abs(opening-openTarget)<.004)opening=openTarget;
    path('M650 773 Q568 694 493 640 Q457 631 425 602 Q399 575 413 571 Q428 570 465 591 Q389 544 407 536 Q417 532 439 547 L489 572 Q465 549 479 544 Q490 542 523 568 Q554 589 568 616 L703 713Z','#e9cdb3','#bda794');
    const t=Math.min(1,travel/380);
    let x=308+t*158,y=322+200*t-60*Math.sin(Math.PI*t)-lift,a=-.26+.44*t,scale=1;
    if(planeState==='flying'){
      const u=Math.min(1,(now-tossedAt)/(reduced.matches?160:1650));
      if(!reduced.matches){x+=156*Math.sin(u*2*Math.PI);y-=257*Math.sin(Math.PI*u);a+=.42*Math.sin(2*Math.PI*u);scale-=.38*Math.sin(Math.PI*u)}
      if(u===1)planeTo('folded');
    }
    c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);c.globalAlpha=1-opening;
    const outline='M-126 0 L128 -45 L32 74 L5 29 L-22 36Z';
    c.save();c.clip(new Path2D(outline));c.drawImage(plate,-128,-46,260,125);c.drawImage(palmInk,-128,-46,260,125);c.restore();
    path(outline,null,'#ad9e87');path('M-126 0 L5 29 L128 -45 L-22 36Z','#e5d9bc','#b7aa94');c.restore();
    if(opening>0){
      c.save();c.translate(466,522-48*opening);c.scale(.53+.47*opening,.13+.87*opening);c.rotate((1-opening)*.16);
      c.globalAlpha=opening;c.shadowColor='#7569513b';c.shadowBlur=9;c.shadowOffsetY=5;
      c.drawImage(plate,-198,-124,396,248);c.shadowColor='transparent';c.drawImage(palmInk,-198,-124,396,248);
      path('M-198 -124 L0 0 L198 -124 M0 0 L-76 124',null,'#b8ab8e66',1.4);
      path('M198 87 L198 124 L161 124Z','#cdbf9e');path('M198 87 Q181 97 161 124 L163 91Z','#fff8e3','#bbac90',1.3);c.restore();
    }
  }
  function drawToy(now){
    if(kind==='paper')palmPlane(now);
    if(kind==='photo'){
      c.fillStyle='#c0ae90';c.fillRect(176,314,548,324);
      c.fillStyle='#fff7e6';c.fillRect(188,302,526,326);
      c.save();c.filter='blur('+Math.max(0,6-travel/65)+'px)';c.drawImage(plate,205,324,492,278);c.restore();
      const edge=688-Math.min(462,travel);
      path('M190 305 Q420 290 '+edge+' 310 L'+edge+' 584 Q420 570 190 614Z','#f4e8cc','#c6b899');
      path('M'+edge+' 310 q-20 122 0 274',null,'#c5b69c',3);
    }
  }
  function render(now){
    if(!active||!nap.classList.contains('dream-visible'))return;
    c.lineCap=c.lineJoin='round';world();
    if(kind==='sheep')drawShearing(now);
    else if(kind==='board')drawBoard(now);
    else drawToy(now);
    dust=dust.filter(d=>now-d.t<660);
    cancelAnimationFrame(frame);
    if((kind==='paper'&&(opening!==openTarget||planeState==='flying'))||dust.length||(!reduced.matches&&kind==='sheep'&&scraps.some(s=>now-s.born<870)))frame=requestAnimationFrame(render);
  }
  function prepare(){
    releaseTool();travel=0;planeState='arriving';opening=openTarget=lift=0;hasDoodle=false;lastPaint=performance.now();nib.clearRect(0,0,480,300);marks=[];scraps=[];fleece=[];boardWords='';lastSnip=-2;shearDistance=0;
    kind='sheep';stage='opening';nap.dataset.toy=kind;cue.textContent=hint.sheep;
    for(let row=-2;row<=2;row++)for(let col=-4;col<=4;col++)if(col*col/21+row*row/6<=1)
      fleece.push({x:408+col*30+(row%2)*6,y:426+row*30,cut:false});
    freshBoard();
  }
  function shear(p,prev){
    const dx=p.x-prev.x,dy=p.y-prev.y,len=Math.hypot(dx,dy);
    if(!len)return false;
    shearDistance+=len;let touched=false;
    for(const tuft of fleece){
      if(tuft.cut)continue;
      const u=Math.max(0,Math.min(1,((tuft.x-prev.x)*dx+(tuft.y-prev.y)*dy)/(len*len)));
      if(Math.hypot(tuft.x-prev.x-u*dx,tuft.y-prev.y-u*dy)>21)continue;
      tuft.progress=(tuft.progress||0)+Math.min(40,len)*settings.sensitivity;
      touched=true;if(tuft.progress<19)continue;
      tuft.cut=true;toolSound('snip',1);
      scraps.push({fromX:tuft.x,fromY:tuft.y,x:tuft.x+(tuft.x-405)*.58,
        y:568+(scraps.length*23)%70,a:(tuft.x-405)*.003,u:Math.max(0,tuft.x-285)*1.4,
        v:Math.max(0,tuft.y-350),born:performance.now()});
      if(dailyKind!=='sheep')cue.textContent='还可以继续剪，也可以轻点落下的纸片入梦';
    }
    return touched;
  }
  function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*900/r.width,y:(e.clientY-r.top)*900/r.height}}
  canvas.onpointerdown=e=>{
    if(!active||pointer||!nap.classList.contains('dream-visible'))return;
    const p=point(e),now=performance.now();
    if(kind==='sheep'&&dailyKind!=='sheep'&&scraps.some(s=>(reduced.matches||now-s.born>730)&&Math.abs(s.x-p.x)<44&&Math.abs(s.y-p.y)<27)){enterMotif();return}
    if(kind==='board'&&(p.x<bx-8||p.x>bx+bw+8||p.y<by-8||p.y>by+bh+25))return;
    const action=kind==='paper'?planeDown(p):null;
    if(kind==='paper'&&!action)return;
    pointer={id:e.pointerId,p,start:p,at:now,remainder:0,action};cursor=p;canvas.setPointerCapture(e.pointerId);render(now);
  };
  canvas.onpointermove=e=>{
    if(!active||pointer?.id!==e.pointerId)return;
    const p=point(e),prev=pointer.p,now=performance.now();
    let touched=false;
    if(kind==='board')touched=rub(prev,p,now-pointer.at);
    else if(kind==='sheep')touched=shear(p,prev);
    else if(kind==='paper')touched=planeMove(p,prev,pointer.action);
    else if(p.x>145&&p.x<735&&p.y>235&&p.y<665){
      const d=prev.x-p.x;
      travel=Math.max(0,Math.min(480,travel+d*settings.sensitivity));touched=d!==0;
    }
    if(touched){marks.push(p);if(marks.length>120)marks.shift()}
    cursor=p;pointer.p=p;pointer.at=now;render(now);
  };
  canvas.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return;
    if(kind==='paper')planeUp(point(e),false);
    releaseTool();render(performance.now());
  };
  canvas.onlostpointercapture=()=>{
    if(!pointer)return;
    if(kind==='paper')planeUp(pointer.p,true);
    releaseTool();if(active)render(performance.now());
  };
  function startSound(){
    if(!volume)return;
    try{const A=window.AudioContext||window.webkitAudioContext;audio||=new A();audio.resume();const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),a=buffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=500;gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.025,audio.currentTime+.8);source.connect(filter).connect(gain).connect(audio.destination);source.start();ambient={source,gain};
    }catch{}
  }
  function stopSound(){if(!ambient)return;const {source,gain}=ambient;gain.gain.cancelScheduledValues(audio.currentTime);gain.gain.setTargetAtTime(0,audio.currentTime,.2);source.stop(audio.currentTime+1);ambient=null}
  function bell(){if(!volume)return;try{const A=window.AudioContext||window.webkitAudioContext;audio||=new A();audio.resume();for(let i=0;i<2;i++){const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.55;o.frequency.value=i?620:520;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.045,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.42);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.45)}}catch{}}
  const wait=ms=>new Promise(done=>setTimeout(done,ms));
  let musicFrame;
  function softenMusic(target){
    cancelAnimationFrame(musicFrame);
    const initial=music.volume,start=performance.now();
    function step(now){const t=Math.max(0,Math.min(1,(now-start)/850));music.volume=initial+(target-initial)*t;if(t<1)musicFrame=requestAnimationFrame(step)}
    musicFrame=requestAnimationFrame(step);
  }
  async function sleep(forced){
    if(active||exiting||document.querySelector('dialog[open]')||desk.classList.contains('board-view'))return;
    active=true;const session=++token;dailyKind=kinds.includes(forced)?forced:daily();
    focusBefore=document.activeElement;previousVolume=music.volume;softenMusic(previousVolume*.23);
    storyDream=desk.dataset.story==='dream';
    prepare();
    nap.classList.toggle('compelled',storyDream);
    if(storyDream){
      kind='board';
      stage='motif';
      nap.dataset.toy=kind;
      cue.textContent='试着擦掉它';
    }
    makePlate({});desk.classList.add('dozing');desk.querySelector('.pan').inert=true;
    for(const el of desk.children)if(el!==nap)el.inert=true;
    nap.hidden=false;nap.focus({preventScroll:true});startSound();
    source().then(data=>{if(active&&session===token){makePlate(data);boardWords=data.words;if(nap.classList.contains('dream-visible'))render(performance.now())}}).catch(()=>{});
    await wait(reduced.matches?0:580);if(!active||session!==token)return;
    nap.classList.add('dream-visible');render(performance.now());
    timer=setTimeout(()=>wake(true),1000*(storyDream?Math.min(12,Math.max(3,settings.duration)):Math.max(3,settings.duration||60)));
  }
  async function wake(ringing=false){
    if(!active)return;
    const sawMessage=storyDream && nap.classList.contains('dream-visible');
    active=false;exiting=true;token++;clearTimeout(timer);cancelAnimationFrame(frame);releaseTool();
    stopSound();if(ringing)bell();softenMusic(previousVolume);
    let save;
    if(marks.length){
      const residue=document.createElement('canvas');residue.width=1000;residue.height=760;
      const r=residue.getContext('2d'),last=marks.at(-1);r.translate(740,570);r.rotate(-.09);
      r.beginPath();r.moveTo(-65,-33);r.lineTo(66,-29);r.lineTo(57,21);r.lineTo(14,29);r.lineTo(-58,26);r.closePath();r.clip();
      if(kind==='paper'&&hasDoodle){
        r.drawImage(plate,-70,-36,140,72);r.drawImage(palmInk,-70,-36,140,72);
      }else r.drawImage(canvas,Math.min(740,Math.max(0,last.x-80)),Math.min(800,Math.max(0,last.y-50)),160,100,-74,-42,148,84);
      save=window.deskSketch.addDreamRemnant(residue);
    }
    nap.classList.remove('dream-visible');desk.classList.remove('dozing');
    try{await Promise.all([wait(reduced.matches?0:1120),save])}finally{
      nap.hidden=true;for(const el of desk.children)if(el!==nap)el.inert=false;
      focusBefore?.focus({preventScroll:true});exiting=false;
      if(sawMessage)desk.dispatchEvent(new Event('hall-dream-ended'));
    }
  }
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(e.key==='Escape'&&active){e.preventDefault();wake();return}
    if(e.key.toLowerCase()!=='z'||e.target.closest('input,textarea,select,[contenteditable="true"]')||document.querySelector('dialog[open]'))return;
    if(!active&&!exiting&&!desk.classList.contains('board-view')){e.preventDefault();sleep()}
  });
  $('#nap-shortcut').onclick=()=>sleep();
  $('.wake-cue').onclick=()=>wake();
  if(params.has('debug')){
    const p=$('#dream-debug');p.hidden=false;
    p.querySelector('select').onchange=e=>p.dataset.kind=e.target.value;
    p.querySelector('[data-debug-sleep]').onclick=()=>sleep(p.dataset.kind);
    p.querySelector('[data-debug-gaze]').onclick=()=>$('#look').click();
    p.querySelector('[data-debug-sound]').onchange=e=>{volume=e.target.checked;if(!volume){releaseTool();stopSound();}else if(active)startSound()};
    p.querySelector('[data-debug-speed]').oninput=e=>settings.sensitivity=Number(e.target.value);
    p.querySelector('[data-debug-duration]').oninput=e=>settings.duration=Number(e.target.value);
    p.querySelector('[data-debug-reset]').onclick=()=>{if(confirm('清除本网站的本地设置？画册和档案仍保存在浏览器中。')){for(const key of Object.keys(localStorage))if(key.startsWith('classroom.'))localStorage.removeItem(key);window.location.reload()}};
  }
})();
