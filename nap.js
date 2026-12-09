(()=>{
  const $=s=>document.querySelector(s), nap=$('#nap'), canvas=$('#dream-canvas'), c=canvas.getContext('2d');
  const kinds=['sheep','board','paper','photo'], params=new URLSearchParams(window.location.search);
  const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  let active=false,stage='entry',kind,records=[],art=null,marks=[],pointer=null,timer,transitionTimer,audio,ambient,previousVolume,volume=true;
  const settings={sensitivity:1,duration:60};
  const image=url=>new Promise(resolve=>{if(!url)return resolve(null);const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=url});
  async function morning(){
    try{
      const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('classroom-folds',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
      const rows=await new Promise((resolve,reject)=>{const r=db.transaction('entries').objectStore('entries').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
      db.close();return rows.filter(r=>r.day===day()&&new Date(r.at).getHours()<12).sort((a,b)=>b.at-a.at);
    }catch{return []}
  }
  function text(){return records.map(r=>r.text||r.data?.words).find(Boolean)||''}
  function sheep(){
    c.fillStyle='#fbf6e7';c.beginPath();c.ellipse(400,330,145,95,0,0,7);c.fill();
    for(let i=0;i<13;i++){let a=i*Math.PI*2/13;c.beginPath();c.arc(400+118*Math.cos(a),330+66*Math.sin(a),31,0,7);c.fill()}
    c.fillStyle='#9aa497';c.beginPath();c.ellipse(530,323,46,53,0,0,7);c.fill();c.fillStyle='#59685d';c.beginPath();c.arc(546,313,3,0,7);c.fill();
    c.strokeStyle='#9aa497';c.lineWidth=8;for(let x of [330,372,440,480]){c.beginPath();c.moveTo(x,398);c.lineTo(x,433);c.stroke()}
  }
  function render(){
    c.clearRect(0,0,900,560);c.fillStyle='#e4e7d9';c.fillRect(0,0,900,560);c.fillStyle='#cbd9ca';c.fillRect(0,0,900,300);
    c.fillStyle='#e5d5b8';c.beginPath();c.ellipse(460,530,490,130,0,0,7);c.fill();
    if(stage==='entry'||kind==='sheep')sheep();
    if(stage==='dream'&&kind==='board'){
      c.fillStyle='#738a78';c.fillRect(160,115,580,320);c.strokeStyle='#d5b995';c.lineWidth=14;c.strokeRect(160,115,580,320);
      c.fillStyle='#f5edda';c.font='28px serif';c.textAlign='center';c.fillText(text().slice(0,22)||' ',450,280);
      c.fillStyle='#91a192';for(let x=200;x<700;x+=40)c.fillRect(x,230,28,95);
    }
    if(stage==='dream'&&kind==='photo'){
      c.save();c.translate(450,275);c.rotate(-.08);c.fillStyle='#fbf6e8';c.fillRect(-180,-165,360,330);
      if(art){c.globalAlpha=.45;c.drawImage(art,-160,-145,320,250);c.globalAlpha=1}else{c.fillStyle='#c8d2c8';c.fillRect(-160,-145,320,250)}
      c.restore();
    }
    if(stage==='dream'&&kind==='paper'){
      c.fillStyle='#eee7d5';c.beginPath();c.moveTo(280,315);c.lineTo(630,175);c.lineTo(500,395);c.lineTo(450,320);c.closePath();c.fill();c.strokeStyle='#a89e8d';c.lineWidth=2;c.stroke();
    }
    if(stage==='dream'&&kind==='sheep'&&art){c.save();c.globalAlpha=.18;c.drawImage(art,300,260,200,120);c.restore()}
    for(const m of marks){
      c.save();c.translate(m.x,m.y);c.rotate(m.angle);
      if(m.type==='erase'){c.fillStyle='#738a78';c.fillRect(-24,-19,48,38);c.fillStyle='#f4ecda';c.font='15px serif';c.textAlign='center';c.fillText(text().slice(0,8)||'☁',0,5)}
      else if(m.type==='fold'){c.fillStyle='#f8f0db';c.beginPath();c.moveTo(-28,7);c.lineTo(30,-12);c.lineTo(5,22);c.closePath();c.fill()}
      else{c.fillStyle=m.color;c.fillRect(-m.w/2,-m.h/2,m.w,m.h);c.strokeStyle='#a99f91';c.lineWidth=1;c.strokeRect(-m.w/2,-m.h/2,m.w,m.h);c.fillStyle='#938b7e';c.font='9px sans-serif';c.fillText(m.text||'· · ·',-m.w/2+3,3)}
      c.restore();
    }
  }
  function startSound(){
    if(!volume)return;
    try{const A=window.AudioContext||window.webkitAudioContext;audio||=new A();audio.resume();const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),a=buffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=500;gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.025,audio.currentTime+.8);source.connect(filter).connect(gain).connect(audio.destination);source.start();ambient={source,gain};
    }catch{}
  }
  function stopSound(){if(!ambient)return;const {source,gain}=ambient;gain.gain.cancelScheduledValues(audio.currentTime);gain.gain.setTargetAtTime(0,audio.currentTime,.2);source.stop(audio.currentTime+1);ambient=null}
  function bell(){if(!volume)return;try{const A=window.AudioContext||window.webkitAudioContext;audio||=new A();audio.resume();for(let i=0;i<2;i++){const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.55;o.frequency.value=i?620:520;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.045,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.42);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.45)}}catch{}}
  async function wake(ringing=false){
    if(!active)return;active=false;clearTimeout(timer);clearTimeout(transitionTimer);stopSound();if(ringing)bell();
    const music=$('#music-player');if(previousVolume!==undefined)music.volume=previousVolume;
    const residue=document.createElement('canvas');residue.width=1000;residue.height=760;const ctx=residue.getContext('2d');
    marks.slice(-12).forEach((m,i)=>{ctx.save();ctx.translate(670+(i%4)*55,510+Math.floor(i/4)*45);ctx.rotate(m.angle);ctx.fillStyle=m.color||'#e7ddc6';ctx.fillRect(-20,-10,40,20);ctx.restore()});
    nap.classList.remove('sleeping');nap.close();
    if(marks.length)await window.deskSketch.addDreamRemnant(residue);
  }
  async function sleep(forced){
    if(active||document.querySelector('dialog[open]'))return;
    active=true;marks=[];records=await morning();
    const key='classroom.dream.'+day();let selected=localStorage.getItem(key);
    if(!kinds.includes(selected)){selected=kinds[Math.floor(Math.random()*kinds.length)];localStorage.setItem(key,selected)}
    kind=kinds.includes(forced)?forced:selected;stage='entry';
    art=await image(localStorage.getItem('classroom.morning.sketch.'+day())||records.find(r=>r.data?.art)?.data.art);
    previousVolume=$('#music-player').volume;$('#music-player').volume=previousVolume*.25;
    nap.showModal();nap.classList.add('sleeping');render();startSound();
    timer=setTimeout(()=>wake(true),settings.duration*1000);
  }
  function location(e){let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*900/r.width,y:(e.clientY-r.top)*560/r.height}}
  canvas.addEventListener('pointerdown',e=>{
    if(!active)return;canvas.setPointerCapture(e.pointerId);pointer=location(e);
    if(stage==='entry'){stage='dream';render();return}
    mark(pointer);
  });
  function mark(p){
    const chars=text();marks.push({x:p.x,y:p.y,type:kind==='board'?'erase':kind==='paper'?'fold':'scrap',w:kind==='sheep'?48:70,h:kind==='sheep'?25:42,angle:(Math.random()-.5)*.45,color:['#f1e5d0','#d9cbb8','#cedbce'][marks.length%3],text:chars.slice(0,5)});
    if(marks.length>150)marks.shift();render();
  }
  canvas.addEventListener('pointermove',e=>{if(!pointer||stage!=='dream')return;const p=location(e);if(Math.hypot(p.x-pointer.x,p.y-pointer.y)>32/settings.sensitivity){pointer=p;mark(p)}});
  for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,()=>pointer=null);
  $('#rest').onclick=()=>sleep();$('#wake').onclick=()=>wake();nap.addEventListener('cancel',e=>{e.preventDefault();wake()});
  if(params.has('debug')){
    const p=$('#dream-debug');p.hidden=false;
    p.querySelector('select').onchange=e=>p.dataset.kind=e.target.value;
    p.querySelector('[data-debug-sleep]').onclick=()=>sleep(p.dataset.kind);
    p.querySelector('[data-debug-gaze]').onclick=()=>$('#look').click();
    p.querySelector('[data-debug-sound]').onchange=e=>{volume=e.target.checked;if(!volume)stopSound();else if(active)startSound()};
    p.querySelector('[data-debug-speed]').oninput=e=>settings.sensitivity=Number(e.target.value);
    p.querySelector('[data-debug-duration]').oninput=e=>settings.duration=Number(e.target.value);
    p.querySelector('[data-debug-reset]').onclick=()=>{if(confirm('清除本网站的本地设置？画册和档案仍保存在浏览器中。')){localStorage.clear();window.location.reload()}};
  }
})();
