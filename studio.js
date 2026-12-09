(() => {
  const $ = selector => document.querySelector(selector);
  const studio = $('#studio'), album = $('#album'), pouch = $('#pouch');
  const paper = $('#paper'), ctx = paper.getContext('2d');
  const width = paper.width, height = paper.height;
  const backing = document.createElement('canvas');
  backing.width = width;
  backing.height = height;
  const base = backing.getContext('2d');
  const marks = backing.cloneNode();
  const ink = marks.getContext('2d');
  base.fillStyle = '#fffaf0';
  base.fillRect(0, 0, width, height);
  ink.strokeStyle = '#cec4b4';
  function drawStarter() {
    ink.beginPath();
    ink.moveTo(42, 87); ink.lineTo(118, 74); ink.lineTo(82, 32); ink.closePath(); ink.stroke();
  }
  const highlight = marks.cloneNode();
  const high = highlight.getContext('2d');

  const pens = [
    ['黑色中性笔', '#35383c', 6, 12.2], ['红色中性笔', '#aa5048', 6, 20.5],
    ['蓝色中性笔', '#486780', 6, 28.8], ['铅笔', '#848078', 6, 36.6],
    ['墨绿笔', '#49765e', 8, 43.7], ['紫色笔', '#826593', 8, 52.4],
    ['柠檬黄荧光标记笔', '#f4d73d', 36, 62, true],
    ['薄荷绿荧光标记笔', '#7ccba0', 36, 72.5, true],
    ['蜜桃粉荧光标记笔', '#ef9ba9', 36, 83, true]
  ];
  let pen = pens[3], piece = null, gesture = null, cropStart = null, crop;
  let erasing = false, eraserWidth = 48;
  const ring = $('#rubber-ring');
  function updateBrush() {
    ring.style.width = eraserWidth / width * 100 + '%';
    ring.style.height = eraserWidth / height * 100 + '%';
    ring.hidden = true;
    paper.style.cursor = erasing ? 'none' : 'crosshair';
    const size = erasing ? eraserWidth : pen[2];
    $('#brush-width').value = size;
    $('#brush-value').value = size;
    $('#erase-mode').hidden = !erasing;
    $('#eraser').setAttribute('aria-pressed', String(erasing));
    $('#pen-name').textContent = erasing ? '橡皮擦' : pen[0];
    $('#pen-name').style.color = erasing ? '' : pen[1];
  }
  $('#brush-width').oninput = event => {
    const size = Number(event.target.value);
    if (erasing) eraserWidth = size;
    else pen[2] = size;
    updateBrush();
  };
  $('#eraser').onclick = () => { erasing = true; updateBrush(); };
  updateBrush();
  const history = [], gallery = $('#photos'), source = $('#crop-area img');
  let db, pageNumber=1, pageCount=1, switching=false;
  const pageKey = n => n===1 ? 'first' : 'sketch-'+n;
  function pageControls() {
    $('#sketch-number').textContent=pageNumber+' / '+pageCount;
    $('#prev-sketch').disabled=switching || !!piece || pageNumber===1;
    $('#next-sketch').disabled=switching || !!piece || pageNumber===pageCount;
    $('#new-sketch').disabled=$('#lift-sketch').disabled=switching || !!piece;
  }
  async function paintPage(page) {
    const layers = typeof page==='string' ? [await imageFrom(page)] :
      page ? await Promise.all([imageFrom(page.base),imageFrom(page.marks)]) : [];
    base.fillStyle='#fffaf0'; base.fillRect(0,0,width,height);
    ink.clearRect(0,0,width,height);
    if(layers[0]) base.drawImage(layers[0],0,0);
    if(layers[1]) ink.drawImage(layers[1],0,0);
  }
  function warn(dialog, message) { dialog.querySelector('.feedback').textContent = message; }
  function store(name, mode) { return db.transaction(name, mode).objectStore(name); }
  function read(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  function put(name, value, key) {
    return new Promise((resolve, reject) => {
      const target = store(name, 'readwrite');
      target.transaction.oncomplete = resolve;
      target.transaction.onabort = () => reject(target.transaction.error);
      target.put(value, key);
    });
  }
  function imageFrom(url) {
    const img = new Image();
    img.src = url;
    return img.decode().then(() => img);
  }
  function addPhoto(url) {
    const button = document.createElement('button');
    const img = new Image();
    img.src = url;
    img.alt = '裁剪照片 ' + (gallery.children.length + 1);
    button.append(img);
    button.onclick = async () => {
      source.src = url;
      try {
        await source.decode();
        selectCropMode(false);
        $('#library').hidden = true;
        $('#cut').hidden = false;
      } catch { warn(album, '这张照片暂时无法打开。'); }
    };
    gallery.append(button);
  }
  const ready = (async () => {
    try {
      const request = indexedDB.open('classroom-art', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('photos', {autoIncrement:true});
        request.result.createObjectStore('pages');
      };
      db = await read(request);
      const [page, photos] = await Promise.all([read(store('pages').get('first')), read(store('photos').getAll())]);
      const keys=await read(store('pages').getAllKeys());
      for(const key of keys) if(/^sketch-[0-9]+$/.test(key)) pageCount=Math.max(pageCount, Number(key.slice(7)));
      await paintPage(page); pageControls();
      if (!page) drawStarter();
      photos.forEach(addPhoto);
    } catch {
      warn(studio, '无法读取本机作品。');
      warn(album, '无法读取本机相册。');
    }
    render();
  })();
  function save() {
    const number=pageNumber;
    if(new Date().getHours()<12){try{const day=new Date().toLocaleDateString('en-CA');localStorage.setItem('classroom.morning.sketch.'+day,paper.toDataURL('image/webp',.7));}catch{}}
    return put('pages', {base:backing.toDataURL(), marks:marks.toDataURL()}, pageKey(number)).then(()=>
      window.dispatchEvent(new CustomEvent('sketch-saved',{detail:number}))).catch(() => warn(studio, '本机保存失败，请保持本页打开。'));
  }
  async function turnPage(number,create=false) {
    await ready;
    if(switching || gesture || piece || number<1 || number>pageCount+(create?1:0)) return;
    switching=true; pageControls();
    try {
      const page=await read(store('pages').get(pageKey(number)));
      await paintPage(page);
      pageNumber=number; pageCount=Math.max(pageCount,number);
      history.length=0; $('#undo').disabled=true; render();
      if(create) await save();
    } finally { switching=false; pageControls(); }
  }
  $('#prev-sketch').onclick=()=>turnPage(pageNumber-1);
  $('#next-sketch').onclick=()=>turnPage(pageNumber+1);
  $('#new-sketch').onclick=()=>turnPage(pageCount+1,true);
  window.deskSketch={
    number:()=>pageNumber,
    addDreamRemnant:async image=>{await ready;checkpoint(true);base.drawImage(image,0,0);render();await save();},

    liftStroke(pointerId) {
      if (!gesture || gesture.id!==pointerId || piece || erasing || !history.length) return false;
      for (const brush of gesture.contexts) brush.restore();
      const before=history.pop();
      ink.putImageData(before.marks,0,0);
      gesture=null; $('#undo').disabled=!history.length;
      render();
      return true;
    },
    openPage:async n=>{await openBook();await turnPage(n);},
    paste:async (image,onStick)=>{await openBook();
      $('#piece-size').value=75;
      setPiece({image,onStick,x:0,y:0,w:1,h:1}); sizePiece();
      positionPiece((width-piece.w)/2,(height-piece.h)/2);render();}
  };
  function checkpoint(withBase = false) {
    if (history.length >= 12) history.shift();
    history.push({marks:ink.getImageData(0, 0, width, height), base:withBase ? base.getImageData(0,0,width,height) : null});
    $('#undo').disabled = false;
  }
  function render() {
    ctx.drawImage(backing, 0, 0);
    ctx.drawImage(marks, 0, 0);
    if (gesture?.marker) {
      ctx.save(); ctx.globalAlpha = .42; ctx.drawImage(highlight,0,0); ctx.restore();
    }
    if (piece) ctx.drawImage(piece.image, piece.x, piece.y, piece.w, piece.h);
  }
  function setPiece(value) {
    piece = value; pageControls();
    gesture = null;
    $('#erase-mode').hidden = !!piece || !erasing;
    $('.paste-tools').hidden = !piece;
    $('#clear-page').disabled = $('#eraser').disabled = $('#brush-width').disabled = $('#inks').disabled = $('#pick-photo').disabled = $('#stickers').disabled = !!piece;
    $('#undo').disabled = !!piece || !history.length;
    paper.style.cursor = piece ? 'move' : erasing ? 'none' : 'crosshair';
    ring.hidden = true;
    render();
  }
  async function openBook() {
    await ready;
    if (!studio.open) studio.showModal();
  }
  async function openAlbum() {
    await ready;
    $('#cut').hidden = true;
    $('#library').hidden = false;
    album.showModal();
  }
  $('.book-entry').onclick = openBook;
  $('.album-entry').onclick = $('#pick-photo').onclick = openAlbum;
  [studio, album].forEach(dialog => dialog.querySelector('.shut').onclick = () => dialog.close());
  studio.addEventListener('close', () => setPiece(null));
  $('#inks').onclick = () => pouch.showModal();
  const decor=$('#decor');
  $('#stickers').onclick=()=>decor.showModal();
  $('#close-decor').onclick=()=>decor.close();
  const decorations=['米色格纹胶带','粉色圆点胶带','星星贴纸','花朵贴纸','爱心贴纸'];
  const stationery=new Image();
  stationery.src='stationery.png';
  for(const [index,label] of decorations.entries()){
    const button=document.createElement('button');
    button.type='button';button.className='decor-choice';button.setAttribute('aria-label',label);button.title=label;
    const preview=document.createElement('canvas');preview.width=216;preview.height=160;
    const draw=()=>{
      const itemWidth=stationery.naturalWidth/5;
      preview.getContext('2d').drawImage(stationery,index*itemWidth,stationery.naturalHeight*.24,itemWidth,stationery.naturalHeight*.52,0,0,preview.width,preview.height);
    };
    if(stationery.complete && stationery.naturalWidth)draw();
    else stationery.addEventListener('load',draw,{once:true});
    button.append(preview);
    button.onclick=()=>{
      if(!stationery.naturalWidth)return;
      const image=document.createElement('canvas');image.width=preview.width;image.height=preview.height;
      image.getContext('2d').drawImage(preview,0,0);
      decor.close();$('#piece-size').value=index<2?38:20;
      setPiece({image,x:0,y:0,w:1,h:1});sizePiece();positionPiece((width-piece.w)/2,(height-piece.h)/2);render();
    };
    $('#decor-options').append(button);
  }
  const music=$('#music'),player=$('#music-player');let musicUrl;
  $('.music-entry').onclick=()=>music.showModal();
  $('#close-music').onclick=()=>music.close();
  $('#music-file').onchange=e=>{const file=e.target.files[0];if(!file)return;if(musicUrl)URL.revokeObjectURL(musicUrl);musicUrl=URL.createObjectURL(file);player.src=musicUrl;player.play().catch(()=>{});};

  pens.forEach(choice => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ink-hit';
    button.style.left = choice[3] + '%';
    button.style.width = choice[4] ? '9.8%' : '7%';
    $('.pouch-art').append(button);
    button.setAttribute('aria-label', '取' + choice[0]);
    button.title = choice[0];
    button.onclick = async () => {
      pen = choice;
      erasing = false;
      updateBrush();
      pouch.close();
      await openBook();
    };

  });

  function point(e, element) {
    const rect = element.getBoundingClientRect();
    const limit = n => Math.max(0, Math.min(1, n));
    return [limit((e.clientX - rect.left) / rect.width), limit((e.clientY - rect.top) / rect.height)];
  }
  function positionPiece(x, y) {
    piece.x = Math.max(0, Math.min(width - piece.w, x));
    piece.y = Math.max(0, Math.min(height - piece.h, y));
  }
  function showRing(e) {
    if (!erasing || piece) return;
    const [x,y] = point(e,paper);
    ring.style.left = x*100+'%';
    ring.style.top = y*100+'%';
    ring.hidden = false;
  }
  paper.onpointerleave = () => { ring.hidden = true; };
  paper.onpointerdown = e => {
    showRing(e);
    if (switching || gesture || e.button !== 0) return;
    const [u,v] = point(e, paper), x = u * width, y = v * height;
    paper.setPointerCapture(e.pointerId);
    gesture = {id:e.pointerId, x, y};
    if (piece) {
      gesture.dx = x - piece.x;
      gesture.dy = y - piece.y;
    } else {
      if(!erasing)pencilSound.stroke(.25);
      gesture.eraseBase = erasing && !$('#protect-photo').checked;
      gesture.marker = !erasing && !!pen[4];
      checkpoint(gesture.eraseBase);
      gesture.contexts = gesture.marker ? [high] : gesture.eraseBase ? [ink,base] : [ink];
      if (gesture.marker) high.clearRect(0,0,width,height);
      for (const brush of gesture.contexts) {
        brush.save();
        brush.fillStyle = brush.strokeStyle = brush === base ? '#fffaf0' : pen[1];
        brush.globalCompositeOperation = erasing && brush === ink ? 'destination-out' : 'source-over';
        brush.lineWidth = erasing ? eraserWidth : pen[2];
        brush.lineCap = 'round';
        brush.beginPath(); brush.arc(x,y,brush.lineWidth/2,0,2*Math.PI); brush.fill();
      }
    }
    render();
  };
  paper.onpointermove = e => {
    showRing(e);
    if (gesture?.id !== e.pointerId) return;
    const [u,v] = point(e, paper), x = u * width, y = v * height;
    if(!piece && !erasing)pencilSound.stroke(Math.min(1,Math.hypot(x-gesture.x,y-gesture.y)/24));
    if (piece) positionPiece(x - gesture.dx, y - gesture.dy);
    else for (const brush of gesture.contexts) {
      brush.beginPath(); brush.moveTo(gesture.x,gesture.y); brush.lineTo(x,y); brush.stroke();
    }
    gesture.x = x;
    gesture.y = y;
    render();
  };
  paper.onpointerup = paper.onpointercancel = paper.onlostpointercapture = e => {
    if (gesture?.id !== e.pointerId) return;
    pencilSound.stop();
    if (e.pointerType !== 'mouse') ring.hidden = true;
    if (!piece) {
      for (const brush of gesture.contexts) brush.restore();
      if (gesture.marker) {
        ink.save(); ink.globalAlpha = .42; ink.drawImage(highlight,0,0); ink.restore();
      }
      save();
    }
    gesture = null;
    render();
  };
  $('#clear-page').onclick = () => {
    if (gesture || piece) return;
    checkpoint(true);
    ink.clearRect(0,0,width,height);
    base.fillStyle = '#fffaf0';
    base.fillRect(0,0,width,height);
    render();
    save();
  };
  $('#undo').onclick = () => {
    if (!history.length || piece) return;
    const previous = history.pop();
    ink.putImageData(previous.marks, 0, 0);
    if (previous.base) base.putImageData(previous.base, 0, 0);
    $('#undo').disabled = !history.length;
    render(); save();
  };

  $('#import').onclick = () => $('#files').click();
  $('#files').onchange = async e => {
    const files = Array.from(e.target.files);
    e.target.value = '';
    $('#import').disabled = true;
    try {
      for (const file of files) {
        const url = URL.createObjectURL(file);
        try {
          const original = await imageFrom(url);
          const ratio = Math.min(1, 1800 / Math.max(original.width,original.height));
          const copy = document.createElement('canvas');
          copy.width = Math.max(1,Math.round(original.width * ratio));
          copy.height = Math.max(1,Math.round(original.height * ratio));
          copy.getContext('2d').drawImage(original,0,0,copy.width,copy.height);
          const photo = copy.toDataURL('image/webp',.90);
          await put('photos',photo);
          addPhoto(photo);
        } catch { warn(album, '有照片未能导入。请检查本机空间，或换用 JPG、PNG 图片。'); }
        finally { URL.revokeObjectURL(url); }
      }
    } finally { $('#import').disabled = false; }
  };
  const area = $('#crop-area');
  function setCrop(x,y,w,h) {
    crop = {x,y,w,h};
    Object.assign($('#crop-box').style, {left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
    $('#save-crop').disabled = $('#cut-out').disabled = w < .005 || h < .005;
  }
  let freehand = false, points = [];
  function selectCropMode(usePen) {
    freehand = usePen;
    cropStart = null;
    points = [];
    $('#outline path').removeAttribute('d');
    $('#crop-box').hidden = usePen;
    $('#outline').toggleAttribute('hidden', !usePen);
    $('#leaf-cut').setAttribute('aria-pressed',String(usePen));
    $('#rect-cut').setAttribute('aria-pressed',String(!usePen));
    $('#crop-hint').textContent = usePen ? '沿照片轮廓画一圈，松开闭合。再画一次可重选。' : '拖出想剪下的部分';
    setCrop(0,0,usePen ? 0 : 1,usePen ? 0 : 1);
  }
  $('#rect-cut').onclick = $('#whole').onclick = () => selectCropMode(false);
  $('#leaf-cut').onclick = () => selectCropMode(true);
  function trace(p) {
    const previous = points[points.length-1];
    if (previous && p[0] === previous[0] && p[1] === previous[1]) return;
    points.push(p);
    const path = points.map(([x,y],i) => (i ? 'L' : 'M') + (x*1000).toFixed(1) + ' ' + (y*1000).toFixed(1));
    $('#outline path').setAttribute('d',path.join(' ') + ' Z');
  }
  function updateSelection(e) {
    const p = point(e,area);
    if (freehand) { trace(p); return; }
    const [x,y] = p, [a,b] = cropStart.p;
    setCrop(Math.min(a,x),Math.min(b,y),Math.abs(x-a),Math.abs(y-b));
  }
  area.onpointerdown = e => {
    if (e.button !== 0 || cropStart) return;
    area.setPointerCapture(e.pointerId);
    cropStart = {p:point(e,area), id:e.pointerId};
    points = [];
    setCrop(...cropStart.p,0,0);
    updateSelection(e);
  };
  area.onpointermove = e => {
    if (cropStart?.id === e.pointerId) updateSelection(e);
  };
  area.onpointerup = e => {
    if (cropStart?.id !== e.pointerId) return;
    updateSelection(e);
    cropStart = null;
    if (!freehand) {
      if ($('#cut-out').disabled) setCrop(0,0,1,1);
      return;
    }
    let left=1, top=1, right=0, bottom=0, twiceArea=0;
    points.forEach(([x,y],i) => {
      const [nx,ny] = points[(i+1)%points.length];
      twiceArea += x*ny - nx*y;
      left=Math.min(left,x); top=Math.min(top,y);
      right=Math.max(right,x); bottom=Math.max(bottom,y);
    });
    if (Math.abs(twiceArea) > .00005) setCrop(left,top,right-left,bottom-top);
  };
  area.onpointercancel = () => selectCropMode(freehand);
  $('#back').onclick = () => { $('#library').hidden = false; $('#cut').hidden = true; };
  function sizePiece() {
    const max = Number($('#piece-size').value) / 100;
    const scale = Math.min(width * max / piece.image.width,height * max / piece.image.height);
    piece.w = piece.image.width * scale;
    piece.h = piece.image.height * scale;
    positionPiece(piece.x, piece.y);
    render();
  }
  function croppedPhoto() {
    const cut = document.createElement('canvas');
    cut.width = Math.max(1, Math.round(source.naturalWidth * crop.w));
    cut.height = Math.max(1, Math.round(source.naturalHeight * crop.h));
    const painter = cut.getContext('2d');
    if (freehand) {
      painter.beginPath();
      points.forEach(([x,y],i) => {
        const px = (x-crop.x)*cut.width/crop.w, py = (y-crop.y)*cut.height/crop.h;
        if (i === 0) painter.moveTo(px,py);
        else painter.lineTo(px,py);
      });
      painter.closePath();
      painter.clip();
    }
    painter.drawImage(source,crop.x*source.naturalWidth,crop.y*source.naturalHeight,source.naturalWidth*crop.w,source.naturalHeight*crop.h,0,0,cut.width,cut.height);
    return cut;
  }
  $('#save-crop').onclick = async () => {
    const photo = croppedPhoto().toDataURL(freehand ? 'image/png' : 'image/webp', .94);
    $('#save-crop').disabled = true;
    try {
      await put('photos', photo);
      addPhoto(photo);
      $('#back').click();
    } catch { warn(album, '裁剪副本保存失败，请检查本机空间。'); }
    finally { $('#save-crop').disabled = false; }
  };
  $('#cut-out').onclick = async () => {
    const cut = croppedPhoto();
    album.close();
    await openBook();
    $('#piece-size').value = 42;
    setPiece({image:cut,x:0,y:0,w:1,h:1});
    sizePiece();
    positionPiece((width-piece.w)/2,(height-piece.h)/2);
    render();
  };
  $('#piece-size').oninput = sizePiece;
  $('#discard').onclick = () => setPiece(null);
  $('#stick').onclick = () => {
    checkpoint(true);
    // Opaque parts of the new clipping cover existing marks at the same position.
    const args = [piece.image,piece.x,piece.y,piece.w,piece.h];
    base.drawImage(...args);
    ink.save();
    ink.globalCompositeOperation = 'destination-out';
    ink.drawImage(...args);
    ink.restore();
    const onStick=piece.onStick;
    setPiece(null);
    save().then(()=>onStick?.());
  };
})();
