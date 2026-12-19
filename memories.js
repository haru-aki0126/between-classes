// The same sketchbook can be read from the corridor, the desk and the dated archive.
function createMemories({sound,anim,read,remember}) {
  const $=s=>document.querySelector(s);
  const hall=$('#hallway'), leaf=$('#recollection'), article=leaf.querySelector('article');
  const notice=$('#notice'), sill=$('#sill'), office=$('#office'), object=$('#story-object');
  const blue='#476b97',green='#467a60',gold='#ba7734';
  const tag=(x,y,t,ink=blue,size=23)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${ink}" stroke="none">${t}</text>`;
  const frame=art=>`<svg viewBox="0 0 520 204" aria-hidden="true" fill="none" stroke="#56535b" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
  const pencil=(x,y,a,ink)=>`<g transform="translate(${x} ${y}) rotate(${a})">
    <path fill="#ffdfa8" d="M0 0l28 -9v18Z"/><path fill="${ink}" d="M0 0l10 -3v6Z M28 -9h156v18H28q-6 -4 0 -9q-6 -5 0 -9"/>
    <path stroke="#fffce7" stroke-opacity=".66" d="M34 -4h142"/><path fill="#e3c9a7" d="M184 -9h12V9h-12Z"/><path fill="#e5a7a0" d="M196 -9q17 -2 15 10q0 10 -15 8Z"/></g>`;
  const slip=(x,y,a,color,content,w=205,h=112)=>`<g transform="translate(${x} ${y}) rotate(${a})">
    <path fill="#77534122" stroke="none" d="M2 7h${w}v${h}H2Z"/>
    <path fill="${color}" stroke="#877863" stroke-width="1.2" d="M0 0H${w}l-2 ${h}H1Z"/>${content}</g>`;
  const milk=`<g transform="translate(186 13) rotate(-5 65 90)">
    <path fill="#a79678" opacity=".21" stroke="none" d="M0 161l128 -14 51 16 -55 22 -124 -4Z"/>
    <path fill="#fff9e3" d="M3 52L22 15V3h110v14l12 27v119l-37 17 -104 -6Z"/>
    <path fill="#b5cbd4" d="M3 52l104 2 25 -37 -110 -2Z M107 54l37 -10v119l-37 17Z"/>
    <path fill="#759dbe" stroke="none" d="M4 144q24 -21 49 -6t53 0v40L4 173Z"/>
    <path d="M22 8h108M120 50l10 -14 12 7M118 66v78m6 -80v78" stroke-width="1.3"/>
    <path fill="#ffdc89" d="M54 69c-8 13 -15 19 -15 28a16 16 0 1 0 32 0q-1 -10 -17 -28Z"/>
    ${tag(23,163,'纯牛奶','#fffdee',19)}</g>`;
  const leaves=Array.from({length:9},(_,i)=>`<path d="M${64+i*45} 0q30 35 0 40q-20 -18 0 -40" fill="#9eb58a" stroke="none"/>`).join('');
  const summer=`<rect width="520" height="204" fill="#c7dedd" stroke="none"/><circle cx="350" cy="76" r="42" fill="#fff3af" stroke="none"/>
    <path d="M0 104Q61 58 150 91T294 103T520 96V204H0Z" fill="#a2beb0" stroke="none"/>
    <path d="M0 150h520v54H0Z" fill="#f8e6bb"/><path d="M0 142h520v10H0Z" fill="#fffbeb"/>
    <path d="M54 0v142m12 -142v142M392 0v142m12 -142v142M0 34h520" stroke="#687879"/>
    <path d="M58 153l-58 48m400 -48l-74 51M201 153l-77 51" stroke="#ebc5a2" stroke-width="10"/>
    ${leaves}<path d="M0 0h127Q82 92 157 119Q112 167 17 142L0 158Z" fill="#fff9e3"/><path d="M95 0Q36 131 123 131M60 0Q-4 126 84 138" stroke="#c9c7b2"/>
    <path d="M244 70l81 16 -44 33 -5 -21Z" fill="#fff9e4"/><path d="M325 86l-49 12 -11 14 15 -5" fill="#bdd3da"/>
    <path stroke-dasharray="3 6" d="M272 106Q200 184 165 112Q151 70 196 87Q218 100 176 119" stroke="#627ba2"/>`;
  const draft=`<rect width="520" height="204" fill="#fff8e5" stroke="none"/><g stroke="${blue}" stroke-width="1.6"><path d="M18 157L490 144M60 8l5 165M403 2l-6 162M13 39l500 -5M65 3Q-2 132 114 147M331 86l-94 -22 46 58Z M329 88l-57 12 -10 10M338 51q30 -23 73 -20l-13 -7m13 7l-15 10"/><path stroke-dasharray="6 6" d="M180 0l142 204M117 176L366 6"/></g>
    ${tag(66,186,'飞机再往右一点？',blue,20)}${pencil(289,169,-13,blue)}`;
  const doodle=`<g stroke="${blue}" stroke-width="2.7" transform="translate(45 5)">
    <path fill="#fff4d5" d="M46 193Q58 144 94 139L92 116Q49 94 75 52Q113 26 155 54L166 91L182 106L162 109Q166 142 125 137L130 146Q171 144 184 193"/>
    <path fill="#7895b2" d="M65 110Q22 26 103 18Q164 7 173 68Q135 72 108 50Q114 83 91 100L94 148Q59 156 44 132Z"/>
    <path d="M134 80l18 -4m-17 8 18 3m-37 37q14 5 33 -6M90 145l18 26 22 -26M75 148l14 45m54 -45 14 45"/>
    <path d="M169 23q31 -13 21 11l-12 22 24 -13m-3 12 18 3m-10 -31 7 -9"/>
    <path fill="#fffdf5" d="M244 24q164 -32 164 49q2 79 -157 55l-35 8 13 -18q-45 -66 15 -94Z"/></g>`;
  const buds=`<path d="M21 194C20 -22 183 -6 173 72C160 170 9 34 108 139C155 185 343 60 366 165Q378 197 479 177" stroke="#897e72" stroke-width="5"/><path d="M21 194C20 -22 183 -6 173 72C160 170 9 34 108 139C155 185 343 60 366 165Q378 197 479 177" stroke="#fff9e8" stroke-width="3"/>
    <g fill="#ffffef"><path d="M147 76a23 23 0 1 1 34 -14l-3 41 -13 -1 -2 -26Z"/><path d="M379 158a23 23 0 1 0 -34 -14l13 33 12 -3 -5 -17Z"/></g>
    <path d="M148 46l-2 15m7 -13 -1 11M371 126l5 13m-10 -10 5 11"/>`;
  const officeArt=`<rect width="520" height="204" fill="#c2d2c9" stroke="none"/><path fill="#f9efd4" d="M157 0h213v204H157Z"/><path fill="#e7c6a7" d="M162 0h201v204H162Z"/><path fill="#b4c9cd" d="M180 0h162v87H180Z"/><path stroke="#e0eadc" stroke-width="7" d="M197 83l65 -79m-20 79l61 -79"/><circle cx="330" cy="139" r="10" fill="#f8e7bc"/><path d="M331 138h-29" stroke-width="6"/>${slip(208,99,0,'#fff7e7',tag(18,24,'办公室','#646461',19),100,34)}<path d="M0 153h156m215 0h149M16 61h127v80H16Z" stroke="#869b8e"/>`;
  const art={
    prize:[summer+'<path d="M474 204l46 -41v41" fill="#fbf2d5" stroke="#ad926d"/><path d="M474 204l3 -40 43 -1Z" fill="#fffbe8" stroke="#ad926d"/><path stroke="#52769c" d="M494 201l22 -4m-8 -13 10 4"/>',draft],
    friend:[buds,slip(205,32,4,'#d8e6f1',tag(22,43,'她笑了吗？')+tag(22,79,'还给她。'),258,126)],
    rival:[pencil(66,148,-19,gold)+pencil(456,64,160,green),slip(136,16,3,'#e1edd7',tag(24,47,'藤黄 ＋ 一点点橙',green)+tag(24,87,'再试一遍。',green),253,125)],
    cartoon:[doodle+pencil(244,173,-4,blue),doodle],
    missing:[doodle,slip(143,25,-4,'#e3ebd4',tag(22,48,'这张画，我拿走了。',green)+tag(196,96,'D',green),257,119)],
    door:[officeArt,slip(106,46,-2,'#e6ecf2',tag(24,46,'「我们」？')+tag(24,84,'她说她没参与。'),307,114)],
    letter:[slip(67,56,-4,'#dee7f2',tag(21,56,'原来你当时觉得这样不好啊。',blue,24),391,88),
      pencil(200,169,-7,blue)+tag(39,74,'我还以为，咱俩早就不用比了。',blue,25)+tag(39,119,'连谁是好人，你也要赢啊。',blue,25)],
    breakfast:[milk,slip(113,48,-3,'#e2ebf5',tag(21,50,'只剩原味的了。')+tag(20,85,'吸管在下面。'),290,107)],
    crowd:[slip(52,37,-4,'#d4e2ef',tag(18,56,'她觉得这样不好。'),244,91)+slip(264,74,7,'#f9e4bf',tag(18,52,'「这样不好。」','#94625a'),217,84),
      tag(33,77,'以前她替我问过他们，',blue,25)+tag(83,134,'“人家觉得好笑了吗？”',blue,30)],
    truth:[slip(74,36,-4,'#fff2c8',tag(18,44,'我没动笔。',gold)+tag(18,88,'我觉得这样不太好。',gold),363,132),
      slip(83,30,3,'#fff2c8',tag(18,44,'我笑了。',gold)+tag(18,88,'那句台词，是我想的。',gold),363,132)],
    boundary:[pencil(58,140,-16,green)+pencil(463,72,164,gold),slip(138,31,2,'#dcead6',tag(25,49,'我的画，我自己画。',green)+tag(25,91,'你的笔，还给你。',green),253,119)],
    quiet:[summer,draft]
  };
  // [illustration, location, heading, before, gesture, after, way out]
  const pages=[
    ['prize','走廊  /  美术社作品展','《午后》　一等奖 · C',
      '那是我的画。那次我和 D 都入选了，B 的名字没在名单上。\n右下角翘起来了，底下透出几道蓝线。',
      '向左掀开画纸',
      '交稿前那晚，B 把自己的画推到一边，陪我改了三遍构图。\n放榜那天，她跑得比我还快。隔着半条走廊喊，“C！快来看！你第一！”',
      '去窗台找画本'],
    ['friend','窗台  /  画本扉页','一人一只耳机',
      '我们三个总在同一张参赛名单上。后来 B 和我开始合画一本漫画。\n“以后咱俩不比了。”她把左边那只耳机塞给我，“咱俩一队。”',
      '抽出夹在扉页的蓝纸',
      '有次后排抢了我的画本，边传边笑。我也跟着笑，想等他们玩够了。\nB 站起来把本子抢了回来。她一直比我敢说。'],
    ['rival','画本  /  颁奖那天','两支削过的铅笔',
      'D 坐到我旁边。\n“你拿了第一，我还真有点不开心。”\n我攥着笔，问她是不是讨厌我了。',
      '翻看绿色的试色纸',
      '“啊？为什么？我也想拿第一呀。”\n她把纸往我这边挪了一寸。\n“你那片阳光怎么调的？我一画就脏。”'],
    ['cartoon','画本  /  上周三','空着的那一格',
      'B 学着 D 跟老师说话的样子，画了一张漫画。我笑了。我没那么讨厌 D，只是每回 B 一扭头，找的都是我。\n“给她加一句‘我都没怎么练呢’。” 我说。\nB 递过笔。“那你写。”',
      '把蓝笔推回去',
      '“算了吧，万一被发现呢。你自己写。”\n我真的觉得有点过了。也怕别人认出我的字。\nB 把笔帽扣上了。我的那一格，到底还是空着。'],
    ['missing','画本  /  上周四','被抽走的一页',
      '那张画传到了 D 的桌上。她看了很久，问 B，“你对我有什么意见吗？”\n“我们就开个玩笑。”',
      '抽走那页漫画',
      '“可我不喜欢。以后别这样画我了。”\nD 拿着画去了办公室。\n第二节课后，老师把我和 B 分开叫了进去。',
      '去走廊尽头的办公室'],
    ['answer','办公室  /  先进去的人','“你也参与了吗？”',
      '桌上只有两行空白。如果是你，会先说哪两句？', '拼好两句话',
      '我当时说的是，“她让我写字，但我觉得这样不太好，就没写。”\n老师点点头。“那就好。下次也提醒一下你的朋友。”'],
    ['door','办公室  /  门的另一边','轮到 B 了',
      '我站在门口没走远。\n“老师，我们当时真的只是……”\n老师打断了她。',
      '把门推开一点',
      '“人家 C 觉得这样不好，都没参与。你也应该多考虑一下别人的感受。”\n过了好一会儿，里面才传来挪椅子的声音。'],
    ['letter','那天的课间  /  蓝色笔迹','是 B 的字',
      '“你有跟老师说，你也笑了吗？”\n“……老师又没问我这个。”\n她没再说话。过了一会儿，那张纸条推了过来。',
      '翻到纸条背面',
      '“你连台词都想好了，怎么就我一个人成了坏人？”\n我想解释。可一张嘴，还是那句，“我确实没画啊。”',
      '回座位，看看桌上'],
    ['breakfast','第二天  /  早自习','还是温的',
      '我的桌上放了一盒牛奶。她每次去小卖部都会帮我带一盒。\n纸盒底下压着一角蓝色。',
      '拿起牛奶',
      'B 正在补作业，头也没抬。看我找不到吸管，她伸手指了指盒底。\n我以为我们和好了。'],
    ['crowd','接下来的几天  /  后排','又是那句“这样不好”',
      '周一，有人叫我一起画板报，B 说，“别叫她啊，人家觉得这样不好。”\n周三，我刚举手，后排就有人学起了她的腔调。',
      '移开叠在一起的纸条',
      '我终于跟 B 说，“能不能别再说了？我真的觉得不好笑。”\n她看了我一眼。\n“你当时不也笑了吗？”'],
    ['truth','今天  /  美术课前','D 把椅子挪了过来',
      '“那天，谢谢你没跟她一起画。”\nD 把绿色的笔放在桌上。我盯着那两行写给老师的话。\n还有两句，我一直没说。',
      '把没说的两句推给 D',
      'D 读完，把纸翻过去，又翻了回来。\n“所以，你们俩是一起笑我的啊。”\n“嗯。”\n“我还以为……算了。让我自己坐一会儿吧。”'],
    ['boundary','今天  /  下课铃响了','两张画纸',
      '放学前，我问 D 还要不要一起画。\n“那张漫画的事，我还在生气。今天想自己画。”\n她把借去试色的黄铅笔放回了我的桌上。',
      '收回自己的笔',
      '后排又有人拖长了声音学我说话。\nD 抬起头。“她笑过我的事，我自己会跟她说。你们别天天拿这个逗她。”\n她转回去，继续削那支绿铅笔。'],
    ['quiet','课间  /  我的画本','空白还在',
      '窗外起风了。B 坐在自己的位置上。D 又试了一遍那片黄色。\n我的笔停在纸上。',
      '再看一眼那幅画',
      '我掀起画纸。那条蓝线还在。\n我把画本摊开，往旁边挪了挪，给自己的手腕留出一点地方。','回到书桌']
  ];
  const start=kind=>pages.findIndex(page=>page[0]===kind);
  const windowStart=start('friend'), officeStart=start('answer'), deskStart=start('breakfast');
  const lines=['我没动笔。','我笑了。','我觉得这样不太好。','那句话是我想的。'];
  const progress=()=>read()?.beat??0;
  const resting=()=>progress()>=pages.length;
  let archive=null,busy=false;
  const deskHints=['桌上的牛奶','两张纸条','绿色铅笔','看看铅笔','翻开画本'];
  function hint(){
    if(resting())return '翻看旧画本';
    return progress()<deskStart?'↑  走廊':deskHints[progress()-deskStart];
  }
  function mark(canLeave,looking){
    const n=progress(), location=n<windowStart?notice:n<officeStart?sill:n<deskStart?office:null;
    for(const target of [notice,sill,office]){
      target.classList.toggle('glint',location===target);
      target.disabled=target===sill&&n<windowStart;
    }
    office.hidden=n<officeStart;
    $('#hall-hint').textContent=location===notice?'左边的参赛作品':location===sill?'窗台上的画本':location===office?'尽头的办公室':resting()?'':'回座位，低头看看';
    $('#anonymous-key').lastChild.textContent=resting()?' 旧画本':n>=deskStart?' 看桌上':' 匿名纸条';
    object.hidden=!canLeave||looking||n<deskStart||resting();
    if(!object.hidden){
      object.setAttribute('aria-label',hint());
      const artOnDesk=[milk,art.crowd[0],pencil(145,150,-30,green),pencil(145,150,-30,gold),art.truth[0]];
      object.innerHTML=frame(artOnDesk[n-deskStart]);
    }
  }
  function fromDesk(){
    if(progress()<deskStart)return false;
    if(resting())revisit(read());else show(progress());
    return true;
  }
  object.onclick=fromDesk;
  notice.onclick=()=>show(0);
  sill.onclick=()=>show(Math.max(windowStart,Math.min(progress(),officeStart-1)));
  office.onclick=()=>show(Math.min(progress(),deskStart-1));
  leaf.querySelector('.memory-close').onclick=()=>leaf.close();
  leaf.addEventListener('close',()=>{if(!leaf.open){archive=null;article.replaceChildren()}});
  function revisit(row){archive=row;show(0)}
  function fill(el,words){
    el.textContent=words;
    anim(el,[{opacity:.12,transform:'translateY(5px)'},{opacity:1,transform:'none'}],380);
  }
  function show(n){
    const [kind,place,title,first,gesture,after,way]=pages[n];
    const row=archive||read(), limit=archive?row.beat:pages.length;
    const answered=kind==='answer', viewed=n<row.beat;
    const home=n===deskStart-1;
    const changePlace=!archive && way && n+1>=row.beat;
    leaf.dataset.kind=kind;
    leaf.style.setProperty('--ink', ['rival','missing','truth','boundary'].includes(kind)?green:kind==='quiet'?gold:blue);
    article.innerHTML=`<header><small>${place}</small><h2 id="memory-title">${title}</h2></header>
      <div class="memory-stage"></div><div class="memory-lines" aria-live="polite"></div>
      <footer><button class="mem-prev" aria-label="翻回上一页">‹ 上一页</button>
      <button class="mem-action"></button></footer>`;
    const stage=article.querySelector('.memory-stage'),copy=article.querySelector('.memory-lines');
    const prev=article.querySelector('.mem-prev'),next=article.querySelector('.mem-action');
    prev.disabled=!n;
    prev.onclick=()=>{if(!busy&&n)show(n-1)};
    next.textContent=gesture;
    fill(copy,first);sound('paper');
    if(!leaf.open)leaf.showModal();
    else leaf.scrollTop=0;
    leaf.querySelector('h2').setAttribute('tabindex','-1');
    leaf.querySelector('h2').focus({preventScroll:true});
    const onward=async()=>{
      if(busy||!leaf.open)return;
      busy=true;
      try{
        if(!archive&&!viewed){
          const fields={beat:n+1};
          if(answered)fields.picked=chosen;
          await remember(n+1<officeStart?'window':'page',fields);
        }
        if(!leaf.open)return;
        if(n+1>=limit||changePlace){
          leaf.close();
          if(!archive&&home&&hall.open){hall.close();setGaze(false)}
        }else show(n+1);
      }finally{busy=false}
    };
    let flipped=false;
    const chosen=viewed?[...(row.picked||[0,2])]:[];
    function flip(){
      if(flipped||busy||!leaf.open)return;
      flipped=true;sound('paper');
      stage.classList.add('flipped');
      fill(copy,after);
      if(answered){
        stage.querySelectorAll('button').forEach(b=>b.disabled=true);
        stage.querySelector('.memo-instruction').textContent='你拼的两句 ↑　　那天我说的 ↓';
      }
      next.textContent=n+1>=limit?(archive?'合上画本':'回到书桌'):(changePlace?way:'翻一页　›');
      next.onclick=onward;
    }
    if(answered){
      stage.innerHTML='<div class="answer-sheet" aria-label="情况说明"></div><small class="memo-instruction"></small><div class="loose-lines"></div>';
      const answer=stage.querySelector('.answer-sheet'), tray=stage.querySelector('.loose-lines');
      const instruction=stage.querySelector('.memo-instruction');
      instruction.textContent=viewed?'那时你拼的两句话':'点选或拖入两句，再点一次可以取下';
      function arrange(){
        answer.replaceChildren();tray.replaceChildren();
        for(const i of [...chosen,...lines.map((_,j)=>j).filter(j=>!chosen.includes(j))]){
          const b=document.createElement('button'),on=chosen.includes(i);
          b.textContent=lines[i];b.disabled=viewed;
          b.setAttribute('aria-pressed',String(on));
          b.onclick=()=>{
            if(flipped||viewed)return;
            if(on)chosen.splice(chosen.indexOf(i),1);
            else if(chosen.length<2)chosen.push(i);
            else return;
            sound('paper');arrange();
          };
          if(!viewed)pull(b,(dx,dy)=>b.style.transform='translate('+dx+'px,'+dy+'px) rotate(-3deg)',
            (dx,dy)=>{b.style.transform='';if(on?dy>18:dy< -18)b.click()});
          (on?answer:tray).append(b);
        }
        next.disabled=chosen.length!==2;next.textContent=next.disabled?'还差'+(2-chosen.length)+'句':'听听我当时怎么答的';
      }
      arrange();next.onclick=flip;
    }else{
      stage.innerHTML=`<button class="leaf-art" aria-label="${gesture}"><span>${frame(art[kind][1])}</span><span class="top-sheet">${frame(art[kind][0])}</span></button>`;
      const flap=stage.firstChild,top=flap.lastChild;
      const reveal=()=>{
        if(flipped||busy)return;
        top.style.transform='';flap.disabled=true;flip();
      };
      pull(flap,dx=>{
        if(flipped)return;
        const pct=Math.min(100,Math.abs(dx)*100/flap.clientWidth);
        top.style.transform='translateX(-'+pct+'%) rotate('+(-pct*.04)+'deg)';
        pencilSound.stroke(pct/90);
      },dx=>{top.style.transform='';if(Math.abs(dx)>flap.clientWidth*.23)reveal()});
      flap.onclick=next.onclick=reveal;
    }
  }
  // Taps and keyboard activation remain available alongside short paper drags.
  function pull(el,move,end){
    let start;
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      el.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY];
    };
    el.onpointermove=e=>{
      if(start&&e.isPrimary)move(e.clientX-start[0],e.clientY-start[1]);
    };
    el.onpointercancel=()=>{start=null;end(0,0)};
    el.onpointerup=e=>{
      if(!start||!e.isPrimary)return;
      const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
      if(Math.hypot(dx,dy)>7){
        const skip=event=>{if(event.isTrusted&&event.detail){event.stopImmediatePropagation();event.preventDefault();el.removeEventListener('click',skip,true)}};
        el.addEventListener('click',skip,true);setTimeout(()=>el.removeEventListener('click',skip,true),350);
      }
      end(dx,dy);
    };
  }
  return {mark,hint,resting,fromDesk,revisit};
}
