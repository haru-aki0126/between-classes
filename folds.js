(() => {
  const $ = s => document.querySelector(s);
  const scene = $('.scene'), visitor = $('#visitor'), ribbon = $('#ribbon'), book = $('#fold-book'), wall = $('#wall');
  const strip = $('#strip'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
  const id = () => crypto.randomUUID();
  function dateKey(time=Date.now()) {
    const d = new Date(time);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function shiftDay(key,n) {
    const d=new Date(key+'T12:00:00'); d.setDate(d.getDate()+n); return dateKey(+d);
  }
  function stamp(type,fields={}) {return {id:id(),type,at:Date.now(),day:dateKey(),...fields};}
  const db = new Promise((resolve,reject)=>{
    const req=indexedDB.open('classroom-folds',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('entries',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
  async function entries() {
    const source=(await db).transaction('entries').objectStore('entries');
    return new Promise((resolve,reject)=>{const req=source.getAll();req.onsuccess=()=>resolve(req.result.sort((a,b)=>a.at-b.at));req.onerror=()=>reject(req.error);});
  }
  async function write(...rows) {
    const tx=(await db).transaction('entries','readwrite');
    for(const row of rows) tx.objectStore('entries').put(row);
    return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
  }
  const copy = data => structuredClone(data);
  const labels={corridor:'匿名纸条',classmate:'阿禾的纸条',arrival:'飞来的纸飞机',reply:'迟来的回信',ball:'滚来的纸团',keep:'夹进课本',send:'飞向了窗外',wall:'贴上黑板',throw:'飞向后排',sketch:'草稿本',note:'写下便签',paste:'贴进草稿本',sketchFold:'从草稿本折起'};
  let current=null,visitorRow=null,expiry=0,flight=null,looking=false,gazeSequence=0,archiveDay=dateKey();
  function paperMark(){ $('.fold-corner').classList.add('has-folds'); }
  entries().then(rows=>{if(rows.some(r=>r.data||r.type==='classmate'||r.type==='corridor'))paperMark();});
  function sound(kind) {
    try {
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio) return;
      const ac=sound.ac ||= new Audio(); ac.resume().catch(()=>{});
      const duration=kind==='wind'?1.5:.25, size=Math.ceil(ac.sampleRate*duration);
      const buffer=ac.createBuffer(1,size,ac.sampleRate), samples=buffer.getChannelData(0);
      for(let i=0;i<size;i++) samples[i]=(Math.random()*2-1);
      const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
      source.buffer=buffer;filter.type='bandpass';filter.frequency.value=kind==='wind'?1200:3400;filter.Q.value=.65;
      gain.gain.setValueAtTime(.0001,ac.currentTime);gain.gain.exponentialRampToValueAtTime(kind==='wind'?.033:.065,ac.currentTime+duration*.22);
      gain.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+duration);
      source.connect(filter).connect(gain).connect(ac.destination);
      source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();}; source.start();
    } catch {}
  }
  function breeze() {scene.classList.remove('breeze');void scene.offsetWidth;scene.classList.add('breeze');sound('wind');}
  function anim(el,frames,ms,options={}) {
    return el.animate(frames,{duration:reduced.matches?1:ms,easing:'ease-in-out',...options});
  }
  // Round each change of direction with a quadratic Bézier arc through the guide points.
  function flightFrames(guides,extent,shrink=false) {
    const samples=[guides[0]];
    let start=guides[0];
    for(let i=1;i<guides.length-1;i++){
      const control=guides[i], next=guides[i+1];
      const end=control.map((v,j)=>(v+next[j])/2);
      for(let step=1;step<=8;step++){
        const t=step/8,u=1-t;
        samples.push(start.map((v,j)=>u*u*v+2*u*t*control[j]+t*t*end[j]));
      }
      start=end;
    }
    samples.push(guides.at(-1));
    return samples.map(([x,y,angle],i)=>{
      const t=i/(samples.length-1);
      return {transform:'translate('+x*extent+'px,'+y*extent+'px) rotate('+angle+'deg) scale('+(shrink?1-.48*t:1)+')',
        opacity:shrink?Math.min(1,2.5-2.25*t):1};
    });
  }
  function hideVisitor(){
    clearTimeout(expiry);flight?.cancel();flight=null;visitor.hidden=true;visitorRow=null;
  }
  function land(row) {
    hideVisitor();paperMark();visitorRow=row;
    const ball=row.form==='ball';
    visitor.className=ball?'ball':'plane';visitor.hidden=false;
    visitor.setAttribute('aria-label',ball?'展开纸团':'展开纸飞机');
    const edge=scene.clientWidth;
    const poses=ball?[[.45,-.35,140],[.25,-.28,85],[.08,-.08,32],[0,0,0],[.008,-.008,4],[0,0,0]]:
      [[-.72,-.6,-12],[-.44,-.31,12],[-.18,-.30,-14],[-.035,-.05,7],[0,0,-3],[.005,-.012,2],[0,0,0]];
    flight=anim(visitor,flightFrames(poses,edge),1450);
    flight.onfinish=()=>{sound('paper');
      anim($('#page-dent'),[{opacity:0,transform:'scaleY(1)'},{opacity:.9,transform:'translateY(2px) scaleY(.87)'},{opacity:0,transform:'scaleY(1)'}],480);anim($('#imprint'),[{opacity:.28,transform:'scale(.75)'},{opacity:.16,transform:'scale(1.18)'},{opacity:0}],550);};

    expiry=setTimeout(()=>{if(visitorRow!==row)return;const fade=anim(visitor,[{opacity:1},{opacity:0}],650);fade.onfinish=()=>{if(visitorRow===row)hideVisitor();};},8500);
  }
  function sendFlight(form,target) {
    sound('paper');const bit=document.createElement('i');bit.className='flight-bit '+form;scene.append(bit);
    const w=scene.clientWidth, keep=target==='课本';
    const pts=keep?[[0,0,0],[.08,-.13,12],[.26,-.09,-7],[.37,.09,4]]:
      [[0,0,0],[-.12,-.24,-17],[-.31,-.27,10],[-.49,-.51,-23]];
    const last=pts.at(-1);
    const run=anim(bit,flightFrames(pts,w,true),950);
    run.onfinish=()=>{bit.remove();const trace=document.createElement('i');trace.className='impact-trace';
      trace.style.left=clamp(56+last[0]*100,4,95)+'%';trace.style.top=clamp(60+last[1]*100,4,95)+'%';scene.append(trace);
      anim(trace,[{opacity:.56},{opacity:0}],1100).onfinish=()=>trace.remove();};
  }
  // One read/write transaction also serializes arrivals from different tabs.
  async function claim(force) {
    const day=dateKey(), key='arrival:'+day, quota='classroom.fold.day';
    if(!force) try {if(localStorage.getItem(quota)===day)return null;}catch{}
    const tx=(await db).transaction('entries','readwrite'), store=tx.objectStore('entries');
    let row=null;
    const req=store.getAll();
    req.onsuccess=()=>{
      const rows=req.result;
      if(!force && rows.some(r=>r.id===key))return;
      const pending=force?null:rows.filter(r=>r.due && r.due<=day && !r.returned).sort((a,b)=>a.at-b.at)[0];
      const data=pending?copy(pending.data):{bits:[],creases:0};
      if(pending) {
        data.bits.push({k:2,x:.84,y:.52,a:-.18});pending.returned=true;store.put(pending);
      }
      row=stamp(pending?'reply':'ball',{id:force?id():key,form:'ball',data});
      store.put(row);
    };
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
    if(!force)try{localStorage.setItem(quota,day);}catch{}
    return row;
  }
  async function receive(force,seq=gazeSequence) {
    const row=await claim(force);
    if(row){paperMark();if(seq===gazeSequence && !looking)land(row);}
  }
  // A classmate's letters are read-only. The player's own strips keep their editor.
  const letter=$('#classmate'), chalk=$('#chalk-story');
  const previousLetters={
    invitation:'下课见。\n你走以后，有人把黑板上那句「画得真丑」擦掉了。\n现在那儿多了一只猫。你看，右边是不是少了三根胡子？',
    truth:'是我擦的。\n这几天，他们一看你拿起笔就喊「大画家」，昨天我也跟着笑了。我怕他们转过来笑我。对不起。\n以前咱俩上课偷偷传画，右边的胡子总是留给你画的。',
    keep:'我认得这三根胡子。以前我们传着画的时候，你总把最后一根画得特别长。\n明天他们再说，我会叫他们停下。你愿意的话，我们再一起画一页。',
    erase:'我把粉笔放回去了。今天就让黑板空着吧。\n明天他们再说，我会叫他们停下。那天我跟着笑，是我做错了。你不用急着回我。'
  };
  function drawCat(canvas,whiskers,ink){
    const pen=canvas.getContext('2d');
    pen.clearRect(0,0,420,200);
    pen.lineCap=pen.lineJoin='round';
    pen.strokeStyle=ink;pen.lineWidth=5;
    const lines=['M106 111 Q103 90 122 70 L132 22 L172 49 Q205 39 241 48 L286 22 L292 73 Q322 116 292 145 Q261 177 205 174 Q133 174 111 137 Q106 126 106 111',
      'M149 104 Q159 91 169 103 M233 102 Q244 90 255 101 M191 117 L209 117 L200 124 Z M200 124 Q187 140 177 128 M200 124 Q213 139 222 128',
      'M137 114 L73 104 M137 125 L62 129 M143 136 L79 156'];
    if(whiskers)lines.push('M267 111 L328 97 M266 124 L340 125 M262 135 Q320 151 384 168');
    for(const line of lines)pen.stroke(new Path2D(line));
  }
  function oldLetter(row){
    const pages=[previousLetters.invitation];
    if(['choose','return','reply','finished'].includes(row.step))pages.push(previousLetters.truth);
    if(row.choice)pages.push(previousLetters[row.choice]);
    paper(pages.join('\n\n'),'合上纸条',null,{cat:row.choice});
  }
  const hall=$('#hallway'), folded=$('#incoming-note'), exit=$('#door-arrow');
  const messages=[
    '大画家，今天怎么把本子藏起来了？\n大家还等着看呢。',
    '你不会真以为他们在夸你吧？',
    '就开个玩笑。\n至于一进教室就不说话吗？'
  ];
  const noticeText='这张画是从我的画本里撕下来的。画里的走廊和这里一模一样。\n只是画里的窗台上，少了一本画册。';
  const reverseText='纸背上挤着几种笔迹。\n「大画家」　「传到后排看看」\n最下面一行是熟悉的蓝墨水。\n「别传了。我放回窗台了。」';
  const bookText='封底有一行字，被橡皮擦得很淡。\n「我以为他们只是开玩笑。」';
  const confession='他们每次叫你“大画家”，我都看见你把本子合上。\n昨天，我还是把它传给了后排。我怕他们转过来笑我。\n对不起。以后我会开口叫他们停下。\n黑板上那幅画，和以前一样，给你留了最后三笔。';
  const ending={
    keep:'你添上第三根胡子。和以前一样，这一根特别长。\n阿禾把粉笔留在了你们两张课桌之间。',
    erase:'你把黑板擦干净。\n阿禾收起粉笔，把画本还给你。她没催你回答。'
  };
  const hallSteps=['door','window','page'];
  let chapter, busy=false;
  const storyReady=entries().then(rows=>{
    chapter=rows.filter(row=>row.type==='corridor').at(-1);
    updateScene();
  });
  function updateScene(){
    const step=chapter?.step;
    const canLeave=hallSteps.includes(step);
    scene.classList.toggle('overcast',!!step && step!=='finished');
    scene.classList.toggle('thawing',step==='choose');
    scene.dataset.story=step||'';
    exit.hidden=!looking||!canLeave;
    chalk.hidden=!looking||step!=='choose';
    $('#notice').classList.toggle('glint',step==='door');
    $('#sill').classList.toggle('glint',step==='window'||step==='page');
    if(step==='choose')drawCat(chalk.querySelector('canvas'),false,'#fffce6');
    const hints={unread:'展开纸条',dream:'Z  趴一会儿',choose:'↑  黑板上…'};
    $('#pencil-hint').textContent=canLeave?'↑  抬头看看':hints[step]||'';
    if(step==='unread'&&!looking && !hall.open)folded.hidden=false;
    else if(looking||step!=='unread')folded.hidden=true;
  }
  async function remember(step,extra={}){
    const next={...chapter,...extra,step};
    await write(next);
    chapter=next;
    updateScene();
    paperMark();
  }
  // Q has its own paper. It never replaces a P draft or a daily delivery.
  async function receiveAnonymous(){
    if(busy||looking||!$('#nap').hidden||document.querySelector('dialog[open]'))return;
    busy=true;
    try{
      await storyReady;
      if(!folded.hidden){openAnonymous();return}
      if(!chapter||chapter.step==='finished'){
        const first=stamp('corridor',{step:'unread',notes:[messages[0]],text:'走廊'});
        await write(first);
        chapter=first;
      }else if(chapter.step==='choose'){
        setGaze(true);return;
      }else if(chapter.notes.length<messages.length){
        await remember(chapter.step,{notes:[...chapter.notes,messages[chapter.notes.length]]});
      }
      updateScene();paperMark();sound('paper');folded.hidden=false;
      anim(folded,[{transform:'translate(280%,-180%) rotate(65deg)'},{transform:'translate(-7%,5%) rotate(-15deg)'},{transform:'rotate(-8deg)'}],750);
    }finally{busy=false}
  }
  function paper(text,label,action,{signature=false,cat=false,style=''}={}){
    letter.className=style;
    letter.querySelector('p').textContent=text;
    letter.querySelector('.signature').hidden=!signature;
    const sketch=letter.querySelector('canvas');
    sketch.hidden=!cat;
    if(cat)drawCat(sketch,cat==='keep','#516e73');
    letter.setAttribute('aria-label',signature?'阿禾的留言':'纸上的字');
    const next=letter.querySelector('.letter-action');
    next.textContent=label;
    next.onclick=async()=>{
      if(next.disabled)return;
      next.disabled=true;
      try{if(action)await action();else letter.close()}
      finally{next.disabled=false}
    };
    sound('paper');
    if(!letter.open)letter.showModal();
    letter.scrollTop=0;
  }
  async function openAnonymous(){
    if(!chapter||letter.open)return;
    if(chapter.step==='unread')await remember('dream');
    folded.hidden=true;
    paper(chapter.notes.at(-1),'折起来',null,{style:'unsigned'});
  }
  function archiveStory(row){
    const pages=[...row.notes];
    if(row.step!=='unread'&&row.step!=='dream')pages.push('下课后出来。');
    if(['window','page','choose','finished'].includes(row.step))pages.push(reverseText);
    if(['choose','finished'].includes(row.step))pages.push(confession+'\n—— 阿禾');
    if(row.choice)pages.push(ending[row.choice]);
    paper(pages.join('\n\n'),'收起这一页',null,{cat:row.choice==='keep'?'keep':false});
  }
  letter.querySelector('.letter-close').onclick=()=>letter.close();
  $('#anonymous-key').onclick=receiveAnonymous;
  folded.onclick=openAnonymous;
  scene.addEventListener('hall-dream-ended',async()=>{
    if(chapter?.step==='dream')await remember('door');
  });
  exit.onclick=()=>{
    if(!hallSteps.includes(chapter?.step)||!looking)return;
    breeze();hall.showModal();
  };
  $('#go-back').onclick=()=>hall.close();
  $('#notice').onclick=()=>{
    paper(noticeText,'掀开画纸的一角',async()=>{
      if(chapter.step==='door')await remember('window');
      paper(reverseText,'去窗边看看',null,{style:'blue-page'});
    },{style:'blue-page front-page'});
  };
  $('#sill').onclick=()=>{
    if(chapter.step==='door'){
      paper('这是我的画本。\n封面沾着一小片蓝纸，和公告栏上那张画的颜色一样。','看看公告栏');
      return;
    }
    paper(bookText,'翻到下一页',async()=>{
      await remember('page');
      paper(confession,'带画本回教室',async()=>{
        await remember('choose');
        letter.close();hall.close();setBoardClose(false);
      },{signature:true,style:'book-leaf'});
    },{style:'book-leaf'});
  };
  for(const button of chalk.querySelectorAll('[data-cat]')){
    button.onclick=async()=>{
      if(chapter?.step!=='choose'||busy)return;
      busy=true;
      try{
        const choice=button.dataset.cat;
        sound('paper');
        if(choice==='keep')drawCat(chalk.querySelector('canvas'),true,'#fffce6');
        else chalk.classList.add('erased');
        await new Promise(done=>setTimeout(done,reduced.matches?0:980));
        await remember('finished',{choice,text:choice==='keep'?'走廊 · 三根胡子':'走廊 · 留白'});
        chalk.classList.remove('erased');
        paper(ending[choice],'回座位',()=>{letter.close();setGaze(false)},{cat:choice==='keep'?'keep':false});
      }finally{busy=false}
    };
  }
  scene.addEventListener('gaze',e=>{
    const wasUp=looking;
    looking=e.detail;gazeSequence++;breeze();updateScene();
    if(looking)hideVisitor();
    else if(wasUp && (!chapter||chapter.step==='finished'))receive(false);
  });
  let callingPaper=false;
  async function callPaper(debug=false){
    if(callingPaper||looking||!$('#nap').hidden||(!debug&&visitorRow))return;
    callingPaper=true;
    try{await receive(true)}
    finally{callingPaper=false}
  }
  $('#paper-shortcut').onclick=()=>callPaper();
  document.addEventListener('keydown',async e=>{
    const plainP=e.key.toLowerCase()==='p' && !e.altKey && !e.shiftKey;
    const debugP=e.code==='KeyP' && e.altKey && e.shiftKey;
    const plainQ=e.key.toLowerCase()==='q' && !e.altKey && !e.shiftKey;
    if ((!plainP && !debugP && !plainQ) || e.ctrlKey || e.metaKey || e.repeat || e.isComposing || e.defaultPrevented) return;
    if (looking || !$('#nap').hidden || document.querySelector('dialog[open]')) return;
    if (e.target.isContentEditable || e.target.closest?.('input,textarea,select')) return;
    e.preventDefault();
    if(plainQ)await receiveAnonymous();
    else await callPaper(debugP);
  });
  visitor.onclick=()=>{const row=visitorRow;if(!row)return;hideVisitor();openStrip(row);};
  for(const d of [ribbon,book,wall])d.querySelector('.paper-close').onclick=()=>d.close();
  function clockText(at){return new Date(at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});}
  function titleOf(r){if(r.type==='classmate' && ['invitation','truth'].includes(r.step))return '没署名的纸条';return (labels[r.type]||'折痕')+(r.page?' · 第 '+r.page+' 页':'');}

  // Small cut-paper shapes are drawn by the same renderer in the editor, sketchbook and archive.
  const scraps=['开心','闷闷的','平静','心乱','格纹','波纹','细点','斜线','下课','小雨','考试','一起画','揉烂'];
  const colors=['#edbe77','#99aeb3','#aab99c','#cfa8ae','#c4b69d','#a4bcc1','#d3b990','#c5b0bb','#ebc9a8','#afc8cf','#c8c4ad','#d8bbc0','#c9ad99'];
  function chip(c,k,x,y,size,angle=0) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size/100,size/100);c.fillStyle=colors[k];c.strokeStyle='#605d54';c.lineWidth=2;c.lineCap='round';c.lineJoin='round';
    c.beginPath();
    if(k===12){const edges=[[-45,-23],[-25,-31],[-12,-22],[3,-34],[15,-26],[33,-31],[46,-14],[38,-2],[47,12],[27,26],[9,22],[-4,32],[-22,23],[-38,27],[-47,4]];edges.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();}
    else if(k<4)c.ellipse(0,0,46,36,-.08,0,Math.PI*2);
    else if(k<8){c.moveTo(-46,-28);c.lineTo(36,-33);c.lineTo(47,24);c.lineTo(-42,32);c.closePath();}
    else {c.roundRect(-49,-25,98,50,13);}
    c.fill();
    if(k<4){
      c.beginPath();c.moveTo(-14,-5);c.lineTo(-13,-3);c.moveTo(13,-5);c.lineTo(14,-3);c.stroke();
      c.beginPath();c.moveTo(-12,11);c.quadraticCurveTo(0,[25,0,12,4][k],12,11);c.stroke();
      if(k===3){c.beginPath();c.moveTo(-21,-14);c.lineTo(-9,-10);c.stroke();}
    }else if(k===12){
      for(const [a,b] of [[-44,-22],[4,-28],[31,-20],[41,14],[-15,28],[-37,16]]){c.beginPath();c.moveTo(a,b);c.lineTo(-5,3);c.strokeStyle='#967f6977';c.stroke();c.lineTo(a+3,b);c.strokeStyle='#ffecd8';c.stroke();}
    }else if(k<8){
      c.save();c.clip();c.strokeStyle='#fff8eaaa';c.fillStyle=c.strokeStyle;c.lineWidth=3;
      for(let i=-60;i<=60;i+=13){
        c.beginPath();
        if(k===4){c.moveTo(i,-40);c.lineTo(i,40);c.moveTo(-50,i);c.lineTo(50,i);}
        if(k===5){c.moveTo(-51,i);c.bezierCurveTo(-15,i-17,15,i+17,51,i);}
        if(k===6){for(let y=-32;y<33;y+=13)c.fillRect(i,y,3,3);}
        if(k===7){c.moveTo(i-35,40);c.lineTo(i+20,-40);}
        c.stroke();
      }c.restore();
    }else{c.font='18px sans-serif';c.fillStyle='#56574e';c.textAlign='center';c.textBaseline='middle';c.fillText(scraps[k],0,0);}
    c.restore();
  }
  const pictures=new Map();
  async function loadArt(src){
    if(!src)return null;
    if(!pictures.has(src)){const im=new Image();im.src=src;pictures.set(src,im.decode().then(()=>im));}
    return pictures.get(src);
  }
  function paint(canvas,data,art=null) {
    const c=canvas.getContext('2d'),w=900,h=280;
    c.save();c.scale(canvas.width/w,canvas.height/h);
    c.fillStyle='#fff8e7';c.fillRect(0,0,w,h);
    if(art){const scale=Math.min(380/art.width,225/art.height);c.drawImage(art,52,(h-art.height*scale)/2,art.width*scale,art.height*scale);}
    for(const b of data.bits)chip(c,b.k,b.x*w,b.y*h,105,b.a);
    if(data.words){
      c.fillStyle='#534e47';c.font='26px "Kaiti SC","Songti SC",serif';
      let line='',y=47;
      for(const ch of data.words){
        if(c.measureText(line+ch).width>w-72){c.fillText(line,36,y);line='';y+=36;}
        line+=ch;
      }
      c.fillText(line,36,y);
    }
    for(const mark of data.lines||[]){
      const pts=mark.points;if(!pts.length)continue;
      c.strokeStyle=c.fillStyle=mark.color;c.lineWidth=4;c.lineCap=c.lineJoin='round';
      c.beginPath();c.arc(pts[0][0]*w,pts[0][1]*h,2,0,2*Math.PI);c.fill();
      c.beginPath();c.moveTo(pts[0][0]*w,pts[0][1]*h);
      for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0]*w,pts[i][1]*h);
      c.stroke();
    }
    for(let i=0;i<data.creases;i++) {
      const x=(i*149+81)%w;c.beginPath();c.moveTo(x,0);c.lineTo(x+(i%2?66:-53),h*.48);c.lineTo(x+32,h);
      c.strokeStyle='#93856c38';c.lineWidth=2;c.stroke();c.translate(2,0);c.strokeStyle='#ffffffbb';c.stroke();c.translate(-2,0);
    }
    c.restore();
  }
  let art=null, stripRevision=0;
  const handPaper=createPlanePaper(state=>{
    if(!current)return;
    current.data.paper=state;
    current.data.creases=Math.max(current.data.creases,Math.ceil(state.scar*7));
    saveStrip();
  },ball=>{
    $('#wrinkle').disabled=ball;
    $('#wrinkle').textContent=ball?'拉开纸团后继续拼贴':'继续拼贴';
  });
  let mode='collage',color='#514d48',stroke=null;
  const words=$('#strip-words'),pens=$('#strip-pens');
  function showTools(){
    const on=strip.hidden;
    $('#strip-tools').hidden=on;words.hidden=on||mode!=='write';pens.hidden=on||mode!=='draw';
    for(const sel of ['[aria-label="素材种类"]','#scraps','#undo-scrap']) $(sel).hidden=on||mode!=='collage';
    for(const b of document.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===mode));
    strip.style.cursor=mode==='draw'?'crosshair':'default';
  }
  document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{
    finishSettle();mode=b.dataset.tool;showTools();if(mode==='write')words.focus();
  });
  words.oninput=()=>{if(current){current.data.words=words.value;pencilSound.stroke(.4,true);redraw();saveStrip();}};
  const leads=[...pens.querySelectorAll('[data-ink]')];
  for(const b of leads){
    b.style.setProperty('--lead',b.dataset.ink);
    b.setAttribute('aria-pressed',String(color===b.dataset.ink));
    b.onclick=()=>{color=b.dataset.ink;for(const lead of leads)lead.setAttribute('aria-pressed',String(lead===b));};
  }
  $('#undo-line').onclick=()=>{if(current?.data.lines?.length){current.data.lines.pop();redraw();saveStrip();}};
  strip.addEventListener('pointerdown',e=>{
    if(mode!=='draw'||!current||stroke||e.button!==0)return;
    const rect=strip.getBoundingClientRect(),point=normalized(e,rect);
    const line={color,points:[point]};(current.data.lines||=[]).push(line);
    stroke={id:e.pointerId,rect,line};strip.setPointerCapture(e.pointerId);
    pencilSound.stroke(.24);redraw();e.preventDefault();
  });
  strip.addEventListener('pointermove',e=>{
    if(stroke?.id!==e.pointerId)return;
    const p=normalized(e,stroke.rect).map(v=>clamp(v,0,1)),prev=stroke.line.points.at(-1);
    const dist=Math.hypot((p[0]-prev[0])*900,(p[1]-prev[1])*280);if(dist<1)return;
    stroke.line.points.push(p);pencilSound.stroke(dist/22);redraw();
  });
  function finishStroke(){
    if(!stroke)return;stroke=null;pencilSound.stop();saveStrip();
  }
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])strip.addEventListener(ev,e=>{if(stroke?.id===e.pointerId)finishStroke();});
  function paperMode(on){
    finishSettle();
    strip.hidden=on;
    if(on){
      handPaper.open(strip,current.data.paper);

    }else{
      handPaper.close();$('#wrinkle').disabled=false;$('#wrinkle').textContent='揉一揉';
      $('#paper-cue').textContent='点「揉一揉」，再按住纸面来回搓。';
    }
    showTools();
    if(!on){redraw();palette(0);}
  }
  function redraw(){if(current)paint(strip,current.data,art);}
  async function openStrip(row){
    if(book.open)book.close();
    current=copy(row);mode='collage';words.value=current.data.words||'';art=null;const revision=++stripRevision;
    $('#ribbon-date').textContent=row.day+'  /  '+titleOf(row);
    ribbon.querySelector('.paper-error').textContent='';
    paperMode(false);
    if(!ribbon.open)ribbon.showModal();
    const im=await loadArt(row.data.art);if(revision===stripRevision){art=im;redraw();if(current.data.paper?.ball && !strip.hidden)paperMode(true);}
  }
  function saveStrip(){return current?write(copy(current)):Promise.resolve();}
  ribbon.addEventListener('close',()=>{finishStroke();pencilSound.stop();handPaper.close();stripRevision++;current=null;});
  function thumb(data) {
    const c=document.createElement('canvas');c.width=300;c.height=94;paint(c,data);
    if(data.art)loadArt(data.art).then(im=>paint(c,data,im));return c;
  }
  function palette(group) {
    $('#scraps').replaceChildren();
    for(const b of document.querySelectorAll('[data-palette]'))b.setAttribute('aria-pressed',String(+b.dataset.palette===group));
    const options=[0,1,2,3].map(i=>group*4+i);
    if(group===1 && localStorage.getItem('classroom.torn-paper')==='1') options.push(12);
    for(const k of options){
      const b=document.createElement('button'),c=document.createElement('canvas'),label=document.createElement('span');
      c.width=100;c.height=76;chip(c.getContext('2d'),k,50,38,88);
      label.textContent=scraps[k];b.dataset.scrap=k;b.append(c,label);$('#scraps').append(b);
      b.onclick=e=>{if(e.detail===0)addBit(k,.47,.50);};
    }
  }
  document.querySelectorAll('[data-palette]').forEach(b=>b.onclick=()=>palette(+b.dataset.palette));
  function addBit(k,x,y) {
    const bits=current.data.bits;bits.push({k,x:clamp(x,.025,.975),y:clamp(y,.075,.925),a:Math.sin(bits.length*2+1)*.15});
    redraw();saveStrip();
  }
  function normalized(e,r){return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];}
  function inside(x,y){return x>=0 && x<=1 && y>=0 && y<=1;}
  let drag=null,settling=null;
  function finishSettle(){if(!settling)return;cancelAnimationFrame(settling.frame);settling.finish();settling=null;}
  function startDrag(e){
    const b=e.target.closest('[data-scrap]');if(mode!=='collage' || !current || drag || e.button!==0 || (!b && e.target!==strip))return;
    finishSettle();const rect=strip.getBoundingClientRect(),[x,y]=normalized(e,rect);
    let bit,ghost;
    if(b){ghost=document.createElement('canvas');ghost.width=100;ghost.height=76;chip(ghost.getContext('2d'),+b.dataset.scrap,50,38,88);ghost.className='scrap-ghost';ribbon.append(ghost);}
    else{
      const bits=current.data.bits;const i=bits.findLastIndex(v=>Math.abs(v.x-x)<.065 && Math.abs(v.y-y)<.16);if(i<0)return;
      bit=bits.splice(i,1)[0];bits.push(bit);
    }
    drag={id:e.pointerId,b,ghost,bit,rect,startX:e.clientX,startY:e.clientY,x,y,
      dx:bit?bit.x-x:0,dy:bit?bit.y-y:0,vx:0,vy:0,t:performance.now()};
    e.target.setPointerCapture(e.pointerId);moveDrag(e);e.preventDefault();
  }
  function moveDrag(e){
    if(drag?.id!==e.pointerId)return;
    const d=drag,[x,y]=normalized(e,d.rect),now=performance.now(),dt=Math.max(12,now-d.t);
    d.vx=(x-d.x)/dt;d.vy=(y-d.y)/dt;d.x=x;d.y=y;d.t=now;
    if(d.ghost){d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';}
    else {d.bit.x=clamp(x+d.dx,0,1);d.bit.y=clamp(y+d.dy,0,1);redraw();}
  }
  function endDrag(e){
    if(drag?.id!==e.pointerId)return;const d=drag;drag=null;d.ghost?.remove();
    if(d.b){
      const [x,y]=normalized(e,d.rect);
      if(e.type==='pointerup' && inside(x,y)) addBit(+d.b.dataset.scrap,x,y);
      else if(e.type==='pointerup' && Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<7)addBit(+d.b.dataset.scrap,.4+(current.data.bits.length%4)*.065,.5);
      return;
    }
    const {bit}=d,x=bit.x,y=bit.y;
    const tx=clamp(x+clamp(d.vx*48,-.055,.055),.025,.975),ty=clamp(y+clamp(d.vy*48,-.09,.09),.075,.925);
    const finish=()=>{bit.x=tx;bit.y=ty;redraw();saveStrip();};
    if(reduced.matches){finish();return;}
    const start=performance.now();settling={finish};
    function tick(now){const t=Math.min((now-start)/260,1),f=1-Math.exp(-5*t)*Math.cos(5*t);
      bit.x=x+(tx-x)*f;bit.y=y+(ty-y)*f;redraw();
      if(t<1)settling.frame=requestAnimationFrame(tick);else finishSettle();}
    settling.frame=requestAnimationFrame(tick);
  }
  ribbon.addEventListener('pointerdown',startDrag);ribbon.addEventListener('pointermove',moveDrag);
  ribbon.addEventListener('pointerup',endDrag);ribbon.addEventListener('pointercancel',endDrag);
  ribbon.addEventListener('cancel',()=>finishSettle());
  ribbon.querySelector('.paper-close').onclick=()=>{finishSettle();ribbon.close();};
  $('#wrinkle').onclick=()=>paperMode(!strip.hidden);
  $('#undo-scrap').onclick=()=>{finishSettle();current.data.bits.pop();redraw();saveStrip();};
  function outgoing(data,page){
    return stamp('send',{data:copy(data),page,due:shiftDay(dateKey(),1+Number(dateKey().slice(-2))%2)});
  }
  let processing=false;
  async function useStrip(action) {
    if(!current || processing)return;
    processing=true;finishSettle();
    try {
      const data=copy(current.data);
      if(action==='keep') data.creases=Math.min(32,data.creases+1);
      const event=action==='send'?outgoing(data):stamp(action,{data});
      if(action==='paste'){
        const canvas=document.createElement('canvas');canvas.width=900;canvas.height=280;
        paint(canvas,data,await loadArt(data.art));
        await saveStrip();ribbon.close();
        await window.deskSketch.paste(canvas,()=>write({...event,page:window.deskSketch.number()}));
      }else{
        await write(copy(current),event);paperMark();
        if(action==='wall'){
          ribbon.close();
          await showPinnedPaper(event.id);
        }else{
          await anim(strip.hidden?$('#hand-paper'):strip,[{transform:'scaleY(1)'},{transform:'perspective(400px) rotateX(28deg) scaleY(.35)',opacity:.55}],210).finished;
          ribbon.close();
          sendFlight('ball',action==='keep'?'课本':'窗外');
        }
      }
    }catch{ribbon.querySelector('.paper-error').textContent='纸条暂时没存好，可以再折一次。';}
    finally{processing=false;}
  }
  for(const [selector,action] of [['#keep-strip','keep'],['#send-strip','send'],['#paste-strip','paste'],['#pin-strip','wall']]){
    $(selector).onclick=()=>useStrip(action);
  }
  async function openArchive(day=dateKey()){
    archiveDay=day;const rows=await entries();if(archiveDay!==day)return;
    const records=rows.filter(r=>r.day===day),days=[...new Set([...rows.map(r=>r.day),dateKey(),day])].sort();
    $('#fold-date').textContent=day;$('#fold-date').dateTime=day;
    const n=days.indexOf(day);$('#prev-day').disabled=n===0;$('#next-day').disabled=n===days.length-1;
    $('#prev-day').onclick=()=>openArchive(days[n-1]);$('#next-day').onclick=()=>openArchive(days[n+1]);
    const count=records.reduce((v,r)=>v+(r.data?1+(r.data.creases||0):0),0);
    $('#crease-density').replaceChildren();$('#crease-density').title=count+' 道折痕';
    for(let i=0;i<Math.min(count,45);i++)$('#crease-density').append(document.createElement('i'));
    const list=$('#timeline');list.replaceChildren();
    if(!records.length)list.textContent='这一天的书页还是平的。';
    for(const r of records){
      const selectable=r.data || r.type==='sketch' || r.type==='classmate' || r.type==='corridor';
      const el=document.createElement(selectable?'button':'div');el.className='entry';
      const time=document.createElement('time');time.textContent=clockText(r.at);el.append(time);
      if(r.data)el.append(thumb(r.data));
      const label=document.createElement('span');label.textContent=titleOf(r)+(r.text?' · '+r.text:'');el.append(label);list.append(el);
      if(r.type==='classmate')el.onclick=()=>oldLetter(r);
      else if(r.type==='corridor')el.onclick=()=>archiveStory(r);
      else if(r.data)el.onclick=()=>openStrip(r);
      else if(r.type==='sketch')el.onclick=()=>{book.close();window.deskSketch.openPage(r.page);};
    }
    if(!book.open)book.showModal();
  }
  $('.fold-corner').onclick=()=>openArchive();
  async function showPinnedPaper(id){
    setGaze(true);
    await refreshBoard(id);
  }
  async function refreshBoard(newPinId) {
    const holder=$('#board-slips'), pinned=(await entries()).filter(r=>r.type==='wall').slice(-3);
    holder.replaceChildren();
    for(const row of pinned) {
      const slip=document.createElement('i');
      if(row.id===newPinId)slip.classList.add('just-pinned');
      if(row.data)slip.append(thumb(row.data));
      else slip.textContent=row.text;
      holder.append(slip);
    }
  }
  refreshBoard();
  async function openWall(){
    const list=$('#wall-notes');list.replaceChildren();
    const rows=(await entries()).filter(r=>r.type==='wall');
    if(!rows.length)list.textContent='这里可以贴下你的便签。';
    for(const r of rows){
      const note=document.createElement('div'),time=document.createElement('time');note.className='wall-note';
      time.textContent=r.day+' '+clockText(r.at);note.append(time);
      if(r.data)note.append(thumb(r.data));
      if(r.text){const p=document.createElement('p');p.textContent=r.text;note.append(p);}
      list.append(note);
    }
    if(!wall.open)wall.showModal();
  }
  $('.wall-corner').onclick=openWall;
  window.addEventListener('sketch-saved',e=>write(stamp('sketch',{id:'sketch:'+dateKey()+':'+e.detail,page:e.detail})));
  function recordNote(task){const at=task.at||Date.now();return write(stamp('note',{id:'note:'+task.id,text:task.text,at,day:dateKey(at)}));}
  window.addEventListener('note-written',e=>recordNote(e.detail));
  // Existing unfinished notes receive stable identities on their first visit.
  if(tasks.length){saveTasks();for(const t of tasks)if(t.at)recordNote(t);}
  const studio=$('#studio'),sketchDocks=$('#sketch-docks'),noteDocks=$('#note-dock');
  let chosenNote=null;
  async function foldSketch(dest){
    if(processing || $('#lift-sketch').disabled)return;processing=true;
    try{
      const snapshot=$('#paper').toDataURL('image/webp',.88);
      const data={art:snapshot,bits:[],creases:1},page=window.deskSketch.number();
      const source=stamp('sketchFold',{page,data});
      if(dest==='send')await write(source,outgoing(data,page));else await write(source);
      paperMark();studio.close();sendFlight('ball',dest==='send'?'窗外':'课本');
    }finally{processing=false;}
  }
  async function pinNote(){
    const t=tasks.find(t=>t.id===chosenNote);
    if(!t || processing)return;processing=true;
    try{
      await recordNote(t);
      const event=stamp('wall',{text:t.text});
      await write(event);
      tasks=tasks.filter(item=>item.id!==t.id);saveTasks();drawList();notes.close();
      await showPinnedPaper(event.id);
    }finally{processing=false;}
  }
  for(const b of document.querySelectorAll('[data-sketch]'))b.onclick=()=>foldSketch(b.dataset.sketch);
  $('#pin-note').onclick=pinNote;
  function foldHandle(root,selector,docks,form,select){
    let lift=null;
    function reveal(handle){
      select(handle);docks.hidden=false;sound('paper');
    }
    function activate(){
      if(!lift || lift.ghost)return;
      if(lift.handle.id==='paper' && !window.deskSketch.liftStroke(lift.id))return;
      reveal(lift.handle);
      const ghost=document.createElement('i');ghost.className='drag-paper '+form;root.append(ghost);
      lift.ghost=ghost;move(lift.x,lift.y);
    }
    function move(x,y){if(lift.ghost){lift.ghost.style.left=x+'px';lift.ghost.style.top=y+'px';}}
    root.addEventListener('pointerdown',e=>{
      const h=e.target.closest(selector);if(!h || h.disabled || e.button!==0 || lift)return;
      lift={handle:h,id:e.pointerId,x:e.clientX,y:e.clientY};h.setPointerCapture(e.pointerId);
      lift.timer=setTimeout(activate,h.id==='paper'?550:330);
    });
    root.addEventListener('pointermove',e=>{
      if(lift?.id!==e.pointerId)return;
      if(!lift.ghost && Math.hypot(e.clientX-lift.x,e.clientY-lift.y)>7){
        if(lift.handle.id==='paper'){clearTimeout(lift.timer);lift=null;return;}
        activate();
      }
      move(e.clientX,e.clientY);
    });
    function release(e){
      if(lift?.id!==e.pointerId)return;
      clearTimeout(lift.timer);
      const {ghost}=lift;ghost?.remove();lift=null;
      if(ghost && e.type==='pointerup'){
        const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sketch],#pin-note');
        if(dest && docks.contains(dest))dest.click();
      }
    }
    root.addEventListener('pointerup',release);root.addEventListener('pointercancel',release);
    root.addEventListener('click',e=>{const h=e.target.closest(selector);if(h && h.id!=='paper')reveal(h);});
    root.addEventListener('close',()=>{if(lift){clearTimeout(lift.timer);lift.ghost?.remove();lift=null;}docks.hidden=true;});
  }
  foldHandle(studio,'#lift-sketch,#paper',sketchDocks,'ball',()=>{});
  foldHandle(notes,'.note-fold',noteDocks,'flat-note',h=>{chosenNote=h.closest('.task').dataset.note;});
})();
