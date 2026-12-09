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
  let active=false, exiting=false, frame=0, timer, entryTime, kind, token=0, focusBefore;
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
  function drawToy(){
    if(kind==='sheep'){sheep();for(const s of scraps){c.save();c.translate(s.x,s.y);c.rotate(s.a);c.drawImage(plate,s.u,s.v,94,46,-39,-17,78,34);c.restore()}}
    if(kind==='board'){
      c.fillStyle='#b9aa88';c.fillRect(169,284,562,334);
      c.drawImage(plate,180,296,540,310);c.drawImage(veil,180,296,540,310);
    }
    if(kind==='paper'){
      const t=Math.min(1,travel/380),x=308+t*158,y=322+200*t-60*Math.sin(Math.PI*t);
      c.save();c.translate(x,y);c.rotate(-.26+.44*t);
      const outline='M-126 0 L128 -45 L32 74 L5 29 L-22 36Z';
      c.save();c.clip(new Path2D(outline));c.drawImage(plate,-128,-46,260,125);c.restore();
      path(outline,null,'#ad9e87');path('M-126 0 L5 29 L128 -45 L-22 36Z','#e5d9bc','#b7aa94');c.restore();
      path('M650 773 Q568 694 493 640 Q457 631 425 602 Q399 575 413 571 Q428 570 465 591 Q389 544 407 536 Q417 532 439 547 L489 572 Q465 549 479 544 Q490 542 523 568 Q554 589 568 616 L703 713Z','#e9cdb3','#bda794');
    }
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
    if(!active)return;
    const age=now-entryTime;world();c.lineCap=c.lineJoin='round';
    const blend=kind==='sheep'?1:Math.min(1,Math.max(0,(age-1700)/950));
    if(blend<1){c.save();c.globalAlpha=1-blend;sheep();c.restore()}
    c.save();c.globalAlpha=blend;drawToy();c.restore();
    cancelAnimationFrame(frame);if(age<2750)frame=requestAnimationFrame(render);
  }
  function prepare(){
    pointer=null;travel=0;marks=[];scraps=[];fleece=[];
    for(let row=-2;row<=2;row++)for(let col=-4;col<=4;col++)if(col*col/21+row*row/6<=1){
      fleece.push({x:408+col*30+(row%2)*6,y:426+row*30,cut:false})}
    veil=document.createElement('canvas');veil.width=540;veil.height=310;
    const v=veil.getContext('2d');v.fillStyle='#829784';v.fillRect(0,0,540,310);v.strokeStyle='#92a391';v.lineWidth=2;
    for(let i=0;i<80;i++){const x=(i*173)%525,y=(i*79)%310;v.beginPath();v.moveTo(x,y);v.lineTo(x+12,y+1);v.stroke()}
  }
  function interact(p,prev){
    const distance=Math.hypot(p.x-prev.x,p.y-prev.y)*settings.sensitivity;
    if(distance<1)return;
    if(kind==='sheep'){
      const t=fleece.find(f=>!f.cut&&Math.hypot(p.x-f.x,p.y-f.y)<33);if(!t)return;t.cut=true;
      scraps.push({x:t.x+(t.x-405)*.58,y:560+(scraps.length*23)%90,a:(t.x-405)*.003,u:Math.max(0,t.x-285)*1.4,v:Math.max(0,t.y-350)});
    }else if(kind==='board'){
      if(p.x<180||p.x>720||p.y<296||p.y>606)return;
      const v=veil.getContext('2d');v.globalCompositeOperation='destination-out';v.lineWidth=42;v.lineCap='round';v.beginPath();v.moveTo(prev.x-180,prev.y-296);v.lineTo(p.x-180,p.y-296);v.stroke();
    }else{
      if(p.x<145||p.x>735||p.y<235||p.y>665)return;
      travel=Math.max(0,Math.min(480,travel+(kind==='photo'?prev.x-p.x:distance*.65)));
    }
    marks.push(p);if(marks.length>120)marks.shift();render(performance.now());
  }
  function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*900/r.width,y:(e.clientY-r.top)*900/r.height}}
  canvas.onpointerdown=e=>{if(!active||pointer)return;pointer={id:e.pointerId,p:point(e)};canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(!active||pointer?.id!==e.pointerId)return;const p=point(e);if(kind==='sheep'||performance.now()-entryTime>1750)interact(p,pointer.p);pointer.p=p};
  canvas.onlostpointercapture=()=>{pointer=null};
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
    active=true;const session=++token;kind=kinds.includes(forced)?forced:daily();
    focusBefore=document.activeElement;previousVolume=music.volume;softenMusic(previousVolume*.23);
    prepare();makePlate({});desk.classList.add('dozing');desk.querySelector('.pan').inert=true;
    for(const el of desk.children)if(el!==nap)el.inert=true;
    nap.hidden=false;nap.focus({preventScroll:true});startSound();
    source().then(data=>{if(active&&session===token){makePlate(data);if(nap.classList.contains('dream-visible'))render(performance.now())}}).catch(()=>{});
    await wait(reduced.matches?0:580);if(!active||session!==token)return;
    entryTime=performance.now();nap.classList.add('dream-visible');render(entryTime);
    timer=setTimeout(()=>wake(true),Math.max(3,settings.duration||60)*1000);
  }
  async function wake(ringing=false){
    if(!active)return;
    active=false;exiting=true;token++;clearTimeout(timer);cancelAnimationFrame(frame);pointer=null;
    stopSound();if(ringing)bell();softenMusic(previousVolume);
    let save;
    if(marks.length){
      const residue=document.createElement('canvas');residue.width=1000;residue.height=760;
      const r=residue.getContext('2d'),last=marks.at(-1);r.translate(740,570);r.rotate(-.09);
      r.beginPath();r.moveTo(-65,-33);r.lineTo(66,-29);r.lineTo(57,21);r.lineTo(14,29);r.lineTo(-58,26);r.closePath();r.clip();
      r.drawImage(canvas,Math.min(740,Math.max(0,last.x-80)),Math.min(800,Math.max(0,last.y-50)),160,100,-74,-42,148,84);
      save=window.deskSketch.addDreamRemnant(residue);
    }
    nap.classList.remove('dream-visible');desk.classList.remove('dozing');
    try{await Promise.all([wait(reduced.matches?0:1120),save])}finally{
      nap.hidden=true;for(const el of desk.children)if(el!==nap)el.inert=false;
      focusBefore?.focus({preventScroll:true});exiting=false;
    }
  }
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(e.key==='Escape'&&active){e.preventDefault();wake();return}
    if(e.key.toLowerCase()!=='z'||e.target.closest('input,textarea,select,[contenteditable="true"]')||document.querySelector('dialog[open]'))return;
    if(!active&&!exiting&&!desk.classList.contains('board-view')){e.preventDefault();sleep()}
  });
  if(params.has('debug')){
    const p=$('#dream-debug');p.hidden=false;
    p.querySelector('select').onchange=e=>p.dataset.kind=e.target.value;
    p.querySelector('[data-debug-sleep]').onclick=()=>sleep(p.dataset.kind);
    p.querySelector('[data-debug-gaze]').onclick=()=>$('#look').click();
    p.querySelector('[data-debug-sound]').onchange=e=>{volume=e.target.checked;if(!volume)stopSound();else if(active)startSound()};
    p.querySelector('[data-debug-speed]').oninput=e=>settings.sensitivity=Number(e.target.value);
    p.querySelector('[data-debug-duration]').oninput=e=>settings.duration=Number(e.target.value);
    p.querySelector('[data-debug-reset]').onclick=()=>{if(confirm('清除本网站的本地设置？画册和档案仍保存在浏览器中。')){for(const key of Object.keys(localStorage))if(key.startsWith('classroom.'))localStorage.removeItem(key);window.location.reload()}};
  }
})();
