function createPlanePaper(onSave,onFormChange) {
  const pad=document.querySelector('#hand-paper');
  const cue=document.querySelector('#paper-cue'), ctx=pad.getContext('2d');
  const sheet=document.createElement('canvas');
  sheet.width=420; sheet.height=286;
  const cols=6, rows=5, clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const ballThreshold=.79;
  let active=false, state, hand, frame, cx, cy, visual, squeeze, touchDent, tearInk, fx, fy, lastFrame;
  let audio, noise, friction, lastRustle=0;
  function wakeSound(){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      if(!audio){
        audio=new Audio();noise=audio.createBuffer(1,Math.round(audio.sampleRate*.24),audio.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1);
      }
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  const voices=new Set();
  function rustle(speed,mode='rub'){
    if(!audio || audio.state!=='running')return;
    const now=performance.now(),strength=clamp(speed,0,1);
    if(mode==='rub' && now-lastRustle>0 && now-lastRustle<105-strength*72)return;
    lastRustle=now;
    const node=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    const t=audio.currentTime, duration=mode==='open'?.32:mode==='pinch'?.18:.14;
    node.buffer=noise;node.loop=true;node.playbackRate.value=.8+Math.random()*.4;
    filter.type='bandpass';filter.Q.value=.7;filter.frequency.value=(mode==='pinch'?2700:1400)+strength*1500+Math.random()*280;
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime((.02+.055*strength)*(.88+Math.random()*.24),t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    node.connect(filter).connect(gain).connect(audio.destination);voices.add(node);
    node.onended=()=>{voices.delete(node);node.disconnect();filter.disconnect();gain.disconnect();};
    node.start(t,Math.random()*noise.duration);node.stop(t+duration+.01);
  }
  // A continuous filtered rustle follows the stroke; short crackles ride on the folds.
  function brushSound(speed,pressure){
    if(!audio || !noise)return;
    if(!friction){
      const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
      source.buffer=noise;source.loop=true;filter.type='bandpass';filter.Q.value=.82;
      gain.gain.value=0;source.connect(filter).connect(gain).connect(audio.destination);
      source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
      source.start();friction={source,filter,gain};
    }
    const {source,filter,gain}=friction,t=audio.currentTime;
    const level=.035+.19*speed+.025*pressure;
    source.playbackRate.setTargetAtTime(.7+.75*speed,t,.025);
    filter.frequency.setTargetAtTime(1000+speed*2250+pressure*350-visual*450,t,.055);
    holdGain(gain.gain,t);
    gain.gain.setTargetAtTime(level,t,.025);
    gain.gain.setTargetAtTime(0,t+.095,.095);
  }
  function holdGain(param,t){
    if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);
    else {const level=param.value;param.cancelScheduledValues(t);param.setValueAtTime(level,t);}
  }
  function stopFriction(){
    if(!friction)return;
    const {source,gain}=friction,t=audio.currentTime;
    holdGain(gain.gain,t);gain.gain.setTargetAtTime(0,t,.085);
    source.stop(t+.48);friction=null;
  }
  function hush(){stopFriction();for(const n of voices)try{n.stop();}catch{}}
  function metrics(){
    const w=pad.clientWidth,h=pad.clientHeight;
    return {w,h,pw:Math.min(w*.90,h*2.8)};
  }
  // Triangles share vertices: pencil marks and printed lines bend with the same sheet.
  function triangle(a,b,c){
    const ux=b.u-a.u,uy=b.v-a.v,vx=c.u-a.u,vy=c.v-a.v,det=ux*vy-uy*vx;
    const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
    const A=(dx*vy-ex*uy)/det,B=(dy*vy-ey*uy)/det,C=(ex*ux-dx*vx)/det,D=(ey*ux-dy*vx)/det;
    ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.clip();
    ctx.transform(A,B,C,D,a.x-A*a.u-C*a.v,a.y-B*a.u-D*a.v);
    ctx.drawImage(sheet,0,0);ctx.restore();
  }
  function geometry(){
    const {w,h,pw}=metrics(),ph=pw*sheet.height/sheet.width;
    const z=visual,fw=pw*(1-.77*z),fh=ph*(1-.41*z);
    const verts=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,x=u*2-1,y=v*2-1,n=Math.sin(i*18.2+j*8.4);
      const local=Math.exp(-((u-fx)**2+(v-fy)**2)*8);
      const scar=state.scar*pw*.012*Math.sin(i*4+j*2);
      verts.push({u:u*sheet.width,v:v*sheet.height,
        x:cx*w+x*fw*.5*Math.sqrt(1-.48*z*y*y)+n*z*fw*.066+scar+(fx-u)*squeeze*local*fw*.47,
        y:cy*h+y*fh*.5*Math.sqrt(1-.48*z*x*x)+Math.cos(i*6+j*2)*z*fh*.08+scar+(fy-v)*squeeze*local*fh*.54});
    }
    return {verts,fw,fh};
  }
  function draw(){
    const {w,h}=metrics(),ratio=Math.min(devicePixelRatio||1,2);
    const ww=Math.round(w*ratio),hh=Math.round(h*ratio);
    if(pad.width!==ww || pad.height!==hh){pad.width=ww;pad.height=hh;}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const {verts,fw,fh}=geometry();
    ctx.fillStyle='#806d5420';ctx.beginPath();ctx.ellipse(cx*w+2,cy*h+fh*.47,fw*.47,Math.max(3,fh*.07),0,0,Math.PI*2);ctx.fill();
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=verts[j*(cols+1)+i],b=verts[j*(cols+1)+i+1],c=verts[(j+1)*(cols+1)+i],d=verts[(j+1)*(cols+1)+i+1];
      triangle(a,b,d);triangle(a,d,c);
      const ink=Math.sin(i*7+j*13);
      const fold=visual*.27+state.scar*.085+squeeze*.14*Math.exp(-6*((i/cols-fx)**2+(j/rows-fy)**2));
      ctx.fillStyle=ink>0?'rgba(104,78,65,'+fold*Math.abs(ink)+')':'rgba(255,249,225,'+fold*Math.abs(ink)+')';
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(d.x,d.y);ctx.lineTo(c.x,c.y);ctx.fill();
      if(tearInk>.004 && (i+j*2)%9===3){
        ctx.strokeStyle='rgba(255,246,224,'+tearInk+')';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo((a.x+d.x)/2+2,(a.y+d.y)/2);ctx.lineTo(d.x,d.y);ctx.stroke();
      }
    }
  }
  function sync(){
    pad.dataset.form=state.ball?'ball':'sheet';
    cue.textContent=state.ball?(state.torn && !state.loosened?'捏一捏纸团，向外拉两次展开':'捏一捏纸团，向外拉开纸角'):'按住纸角来回搓动，松手看看折痕';
    onFormChange(state.ball);
  }
  function save(){if(active)onSave({...state});}
  function render(t){
    frame=0;if(!active)return;
    const dt=Math.min(48,Math.max(1,t-lastFrame));lastFrame=t;
    if(hand?.mode==='pinch'){
      const strength=clamp((t-hand.start-100)/850,0,1);
      const compression=Math.max(0,strength-hand.lastPinch);
      if(compression>.0001)brushSound(clamp(compression*1000/dt*.32,0,1),strength);
      hand.lastPinch=strength;
      touchDent=Math.max(touchDent,.2+.58*strength);
      if(strength>.1){
        state.z=Math.max(state.z,hand.initial+(1-hand.initial)*strength);
        if(strength>.78 && !state.torn){
          state.torn=true;state.loosened=false;state.scar=Math.max(.75,state.scar);
          try{localStorage.setItem('classroom.torn-paper','1');}catch{}
          rustle(strength,'pinch');sync();save();
        }
      }
    }
    squeeze+=(touchDent-squeeze)*(1-Math.exp(-dt/(hand?75:150)));
    touchDent*=Math.exp(-dt/(hand?160:90));
    visual+=(state.z-visual)*(1-Math.exp(-dt/(hand?95:180)));
    const tearTarget=state.torn?1:0;
    tearInk+=(tearTarget-tearInk)*(1-Math.exp(-dt/170));
    draw();if(hand || Math.abs(visual-state.z)>.001 || squeeze>.004 || Math.abs(tearTarget-tearInk)>.004)request();
  }
  function request(){if(!frame)frame=requestAnimationFrame(render);}
  function openPaper(face,saved){
    active=true;wakeSound();
    state={z:0,scar:0,ball:false,torn:false,loosened:false,...saved};
    visual=state.z;squeeze=touchDent=0;tearInk=state.torn?1:0;fx=.84;fy=.16;cx=.5;cy=.5;hand=null;
    sheet.width=face.width;sheet.height=face.height;sheet.getContext('2d').drawImage(face,0,0);
    pad.hidden=false;
    lastFrame=performance.now();sync();draw();
  }
  function local(e){
    const r=pad.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];
  }
  function begin(e){
    if(hand || !active || !(e.buttons & 1))return;
    const [x,y]=local(e),{w,h,pw}=metrics(),{fw,fh}=geometry();
    if(Math.abs(x-cx*w)>fw*.55+8 || Math.abs(y-cy*h)>fh*.55+8)return;
    wakeSound();pad.setPointerCapture(e.pointerId);
    fx=clamp((x-cx*w)/fw+.5,0,1);fy=clamp((y-cy*h)/fh+.5,0,1);
    hand={id:e.pointerId,x,y,startX:x,startY:y,start:performance.now(),time:performance.now(),initial:state.z,
      mode:state.ball?'pinch':'move',axisX:x,axisY:y,axisTime:e.timeStamp,lastPinch:0,dirX:0,dirY:0,length:0,trail:[[x,y]],rubSpeed:0};
    if(state.ball){touchDent=.24;brushSound(.19,.35);rustle(.3,'pinch');}
    request();e.preventDefault();
  }
  function move(e){
    if(hand?.id!==e.pointerId)return;
    const g=hand,[x,y]=local(e),dx=x-g.x,dy=y-g.y,len=Math.hypot(dx,dy),now=performance.now(),{w,h,pw}=metrics();
    const speed=clamp(len/Math.max(6,now-g.time)/1.4,0,1),pressure=e.pressure||.5;
    if(g.mode!=='pulled'){
      const fw=pw*(1-.77*visual), fh=pw*sheet.height/sheet.width*(1-.41*visual);
      fx=clamp(.5+(x-cx*w)/fw,0,1);fy=clamp(.5+(y-cy*h)/fh,0,1);
      if(len>.6){
        brushSound(speed,pressure);
        touchDent=Math.max(touchDent,.13+.28*speed);
      }
    }
    if(g.mode==='pinch'){
      if(Math.hypot(x-g.startX,y-g.startY)>Math.min(65,pw*.26)){
        g.mode='pulled';touchDent=0;
        if(state.torn && !state.loosened){state.loosened=true;state.z=.72;rustle(.8,'pinch');}
        else{state.ball=false;state.z=.11;state.scar=Math.max(state.scar,.23);state.loosened=false;rustle(.78,'open');}
        sync();save();
      }
    }else if(g.mode==='move'){
      const gain=.28-visual*.14;
      cx=clamp(cx+dx/w*gain,.18,.82);cy=clamp(cy+dy/h*gain,.19,.8);
      const sx=x-g.axisX,sy=y-g.axisY,step=Math.hypot(sx,sy);
      if(step>=4){
        // Measure paper widths travelled per second. A pause contributes no folds.
        const elapsed=Math.max(1,e.timeStamp-g.axisTime);
        const rate=Math.min(2,1000*step/(pw*elapsed));
        g.rubSpeed+=(rate-g.rubSpeed)*(1-Math.exp(-elapsed/65));
        g.axisTime=e.timeStamp;
        // A tight circular rub also gathers paper, even without an abrupt reversal.
        g.trail.push([x,y]);
        if(g.trail.length>16)g.trail.shift();
        let path=0;
        for(let i=1;i<g.trail.length;i++)path+=Math.hypot(g.trail[i][0]-g.trail[i-1][0],g.trail[i][1]-g.trail[i-1][1]);
        const chord=Math.hypot(x-g.trail[0][0],y-g.trail[0][1]);
        let fold=path>30 && path<pw*.85 && chord<path*.48 ? step/pw : 0;
        const nx=sx/step,ny=sy/step,dot=nx*g.dirX+ny*g.dirY;
        if(dot<-.48 && g.length>=7 && g.length<=pw*.55){
          fold=Math.max(fold,Math.min(.13,g.length/pw));
          touchDent=Math.max(touchDent,.23);
          rustle(.65,'rub');
        }
        const resistance=1-clamp((state.z-.58)/.42,0,1)*.88;
        state.z=Math.min(1,state.z+fold*(.22+.43*g.rubSpeed)*(.85+.3*pressure)*resistance);
        state.scar=Math.max(state.scar,state.z*.4);
        if(dot<.35)g.length=0;
        g.length+=step;g.dirX=nx;g.dirY=ny;g.axisX=x;g.axisY=y;
      }
      if(len>1 && state.z>.12)rustle(speed*state.z);
      if(!state.ball && state.z>=ballThreshold){state.ball=true;sync();save();}
    }
    g.x=x;g.y=y;g.time=now;request();
  }
  function release(e){
    if(!hand || (e && e.pointerId!==hand.id))return;
    if(hand.mode==='move' && !state.ball)state.z=Math.max(state.scar*.18,state.z*.90);
    hand=null;stopFriction();save();request();
  }
  function closePaper(){
    if(!active)return;
    release();hush();cancelAnimationFrame(frame);frame=0;active=false;pad.hidden=true;
  }
  pad.addEventListener('pointerdown',e=>begin(e));
  pad.addEventListener('pointermove',move);
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(ev,release);
  window.addEventListener('pagehide',()=>{if(active){release();save();}});
  window.addEventListener('blur',()=>release());
  window.addEventListener('resize',()=>{if(active)request();});
  return {open:openPaper,close:closePaper};
}
