(() => {
  const byId = id => document.getElementById(id);
  const modal = byId('workshop');
  const art = byId('treeArt');
  const snowGlow=byId('snowGlow').getContext('2d');
  const preview = byId('treePreview');
  const hint = byId('treeHint');
  const undo = byId('treeUndo');
  const paint = byId('treeColor');
  const sizeInput=byId('treeSize');
  const size=()=>Number(sizeInput.value)/100;
  sizeInput.oninput=()=>{
    byId('treePercent').value=sizeInput.value+'%';
    if(section==='Toppers' && topper)topper={...topper,size:size()};
  };
  let bend=0, velocity=0, cursor=null;
  const clippings=[];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const leaves = document.createElement('canvas');
  leaves.width = 480;
  leaves.height = 520;
  const fir = leaves.getContext('2d', {willReadFrequently:true});
  const history = [];
  let ornaments = [], tool = 'Ball', drag = null, changed = false;

  function oval(c, x, y, w, h, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,Math.PI*2);
    c.fill();
  }

  function shape(c, path, color) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }

  function grow() {
    fir.clearRect(0,0,480,520);
    // Overlapping skirts of branches, each with its own scalloped fringe.
    for (let i=4; i>=0; i--) {
      const w=74+i*32, y=152+i*69;
      fir.save();
      fir.translate(240,y);
      const branch = new Path2D();
      branch.moveTo(0,-137);
      branch.bezierCurveTo(19,-117,w*.59,-34,w,-15);
      const count=5+i*2;
      for (let j=0;j<count;j++) {
        const x=w-2*w*j/count, next=x-2*w/count;
        const end=16-31*(next/w)**2;
        branch.quadraticCurveTo((x+next)/2+7,end+27,next,end);
      }
      branch.bezierCurveTo(-w*.59,-34,-19,-117,0,-137);
      fir.translate(0,7);
      fir.fillStyle='#07554a';
      fir.fill(branch);
      fir.translate(0,-7);
      const green=fir.createLinearGradient(-w,0,w,65);
      green.addColorStop(0,'#37cb81');
      green.addColorStop(.49,'#0fa56a');
      green.addColorStop(1,'#08705a');
      fir.fillStyle=green;
      fir.fill(branch);
      fir.clip(branch);
      for(let j=-i-1;j<=i+1;j++) {
        fir.save();
        fir.translate(j*29,-22-Math.abs(j)*3);
        fir.rotate(-j*.12);
        shape(fir,'M-11 -9Q0 6 11 -9Q0 20 -11 -9','#00534438');
        fir.restore();
      }
      fir.restore();
    }
    strands=[];
    topper=null;
    clippings.length=0;
    bend=velocity=0;
    ornaments=[];
    changed=false;
  }

  function ornament(c, kind, color) {
    c.save();
    c.shadowColor='#04264644';
    c.shadowOffsetY=3;
    if(symbols[kind]) symbol(c,symbols[kind],36);
    else if(kind==='Ball') {
      oval(c,0,0,18,18,color);
      c.shadowColor='transparent';
      shape(c,'M-17 3Q4 20 16 -8A18 18 0 0 1 -17 3','#06184030');
      oval(c,-6,-7,5,4,'#ffffffba');
      c.fillStyle='#ffcb57';
      c.fillRect(-6,-21,12,6);
    } else if(kind==='Star'||kind==='Gold') {
      shape(c,'M0 -22L6 -8L21 -6L10 5L13 20L0 13L-13 20L-10 5L-21 -6L-6 -8Z',kind==='Gold'?'#ffc737':color);
      shape(c,'M0 -22L0 0L-21 -6L-6 -8Z','#ffffff70');
      shape(c,'M0 0L13 20L0 13L-13 20Z','#03124124');
    } else if(kind==='Bell') {
      oval(c,0,13,6,6,'#f59528');
      shape(c,'M-19 12Q-13 6 -13 -4A13 13 0 1 1 13 -4Q13 6 19 12Q0 18 -19 12Z',color);
      shape(c,'M-9 3Q-11 -12 -3 -12L-5 3Z','#ffffff88');
      c.fillStyle='#ffcc4f';
      c.fillRect(-19,9,38,4);
    } else {
      c.rotate(.33);
      const cane=new Path2D('M-6 19V-9A9 9 0 1 1 12 -9');
      c.lineWidth=10;
      c.lineCap='round';
      c.strokeStyle='white';
      c.stroke(cane);
      c.lineCap='butt';
      c.strokeStyle=color;
      c.setLineDash([6,6]);
      c.stroke(cane);
    }
    c.restore();
  }

  const groups = {
    Lights: ['Rainbow','Candle','Ice','Stars','Holly','Custom'],
    Ornaments: ['Ball','Star','Bell','Cane','Cookie','Stocking','CustomCharm'],
    Garlands: ['Tinsel','Ribbon','Pearls','Popcorn','Berries','Bows','CustomChain'],
    Toppers: ['Gold','Angel','Snowman','Bow','Comet','Santa','CustomTop'],
    Tools: ['Spray','Trim','Grow','Clean','Frost','Glitter','Flakes','Stamp','Erase','Maker']
  };
  const symbols = {Cookie:'🍪', Stocking:'🧦', Angel:'👼', Snowman:'⛄', Bow:'🎀', Comet:'☄️', Santa:'🎅',
    Frost:'❄️', Glitter:'✨', Erase:'🧽', Grow:'🌱', Clean:'🫧', Flakes:'❅', Stamp:'⭐'};
  const rainbow=['#ff4462','#ffe04b','#4dffb8','#63baff','#ff87de'];
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let section='Lights', strands=[], topper=null;
  const isStrand = kind => groups.Lights.includes(kind) || groups.Garlands.includes(kind);

  function symbol(c, text, size) {
    c.font=size+'px system-ui';
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillText(text,0,0);
  }

  const holly=['#ff3450','#59ff88','#ffe08c'];
  const patterns={
    Twinkle:(t,i)=>.22+.78*Math.pow(.5+.5*Math.sin(t*(2.6+Math.sin(i*4.2))+i*9.73),2),
    Stagger:(t,i)=>.57+.43*Math.sin(t*4+i*Math.PI),
    Chase:(t,i)=>.18+.82*Math.max(0,Math.cos(i*1.2-t*4)),
    Pulse:t=>.62+.38*Math.sin(t*2.3)
  };
  let pattern='Twinkle';
  function setPattern(name) {
    pattern=Object.hasOwn(patterns,name)?name:'Twinkle';
    for(const button of byId('treePatterns').children)
      button.setAttribute('aria-pressed',button.textContent===pattern);
  }
  for(const button of byId('treePatterns').children) {
    button.onclick=()=>setPattern(button.textContent);
  }
  setPattern(pattern);

  const editor=byId('decEditor');
  const rate=byId('lightRate');
  const photos=new Map();
  const templates={};
  const customKinds={Tools:'Maker',Lights:'Custom',Garlands:'CustomChain',Toppers:'CustomTop',Ornaments:'CustomCharm'};
  const isCustom=kind=>Object.values(customKinds).includes(kind);
  const isLight=s=>groups.Lights.includes(s.kind);
  const isChain=s=>isLight(s)||s.kind==='CustomChain';
  let draft, targetObject, chosen=0, uploadVersion=0;
  rate.oninput=()=>{byId('lightRateValue').value=rate.value+'×';};
  function pieceCount(s) {
    return s.parts?.length ?? Math.max(2,1+Math.round(Math.hypot(s.endX-s.x,s.endY-s.y)/23));
  }
  function drawPiece(c,p,width) {
    const image=photos.get(p.photo);
    if(image) {
      const scale=width/Math.max(image.width,image.height);
      const w=image.width*scale,h=image.height*scale;
      c.drawImage(image,-w/2,-h/2,w,h);
    } else {
      c.save();
      c.scale(width/40,width/40);
      ornament(c,p.shape,p.color);
      c.restore();
    }
  }
  function savedPhotos(objects=[...strands,...ornaments,topper]) {
    const used={};
    for(const obj of objects) {
      for(const p of obj?.parts||[]) {
        if(photos.has(p.photo))used[p.photo]=photos.get(p.photo).src;
      }
    }
    return used;
  }
  async function loadPhoto(id,src) {
    if(!src.startsWith('data:image/png;base64,'))return;
    const image=new Image();
    image.src=src;
    await image.decode();
    photos.set(id,image);
  }
  const shelf=byId('decShelf');
  const shelfKey='rou.decorations.v1';
  const typeLabels={Custom:'Lights',CustomChain:'Garland',CustomCharm:'Ornament',CustomTop:'Topper'};
  const newId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  let editingId=null;
  function duplicateSaved(list,id) {
    const copy=structuredClone(list.find(item=>item.id===id));
    copy.id=newId();
    const base=copy.name.replace(/ \(copy(?: \d+)?\)$/,'');
    let number=1;
    do {
      const suffix=number===1?' (copy)':' (copy '+number+')';
      copy.name=base.slice(0,40-suffix.length).trimEnd()+suffix;
      number++;
    } while(list.some(item=>item.name===copy.name));
    list.unshift(copy);
    return copy;
  }
  function readShelf() {
    const data=JSON.parse(localStorage.getItem(shelfKey)||'{"designs":[],"photos":{}}');
    data.designs.forEach((d,i)=>{d.id??='legacy-'+i;});
    return data;
  }
  function writeShelf(data) {
    const referenced=new Set(data.designs.flatMap(d=>d.parts.map(p=>p.photo)));
    for(const id of Object.keys(data.photos))if(!referenced.has(id))delete data.photos[id];
    localStorage.setItem(shelfKey,JSON.stringify(data));
  }
  // Reusing an unchanged design should not add another copy to the shelf.
  function sameDesign(data,design) {
    const content=({id,name,...rest})=>JSON.stringify(rest);
    const key=content(design);
    return data.designs.find(item=>content(item)===key);
  }
  byId('decSave').onclick=()=>saveDecoration(false);
  function saveDecoration(auto) {
    try {
      const data=readShelf();
      const kind=isLight(draft)?'Custom':draft.kind;
      const label=typeLabels[kind];
      const number=data.designs.filter(d=>d.kind===kind).length+1;
      const name=byId('decName').value.trim()||label+' '+number;
      const design={...draft,kind,name,id:editingId||newId()};
      if(auto && !editingId) {
        const match=sameDesign(data,design);
        if(match && (!byId('decName').value.trim()||match.name===name))return match;
      }
      if(editingId) {
        const index=data.designs.findIndex(d=>d.id===editingId);
        if(index<0) {
          byId('decMessage').textContent='That design was deleted. Reopen My Decorations.';
          return;
        }
        data.designs[index]=design;
      } else data.designs.unshift(design);
      Object.assign(data.photos,savedPhotos([design]));
      writeShelf(data);
      editingId=design.id;
      byId('decName').value=name;
      byId('decSave').textContent='Save changes';
      if(shelf.open) {
        editor.close();
        showShelf();
        return;
      }
      byId('decMessage').textContent='Saved “'+name+'” to My Decorations.';
      return design;
    } catch {
      byId('decMessage').textContent='Couldn’t save this design. Check browser storage or free up space.';
    }
  };
  function useDesign(design) {
    const category=Object.keys(customKinds).find(key=>customKinds[key]===design.kind);
    templates[design.kind]=design;
    if(isLight(design)) {
      setPattern(design.pattern);
      rate.value=design.rate;
      rate.oninput();
    }
    if(design.kind!=='CustomChain') {
      sizeInput.value=design.size*100;
      byId('treePercent').value=sizeInput.value+'%';
    }
    openSection(category);
    select(design.kind);
    colorChanged();
    if(category==='Toppers')attachTop(design.kind);
  }
  async function importPicture(file) {
    const url=URL.createObjectURL(file);
    try {
      const image=new Image();
      image.src=url;
      await image.decode();
      const thumbnail=document.createElement('canvas');
      const scale=Math.min(1,144/Math.max(image.width,image.height));
      thumbnail.width=Math.max(1,Math.round(image.width*scale));
      thumbnail.height=Math.max(1,Math.round(image.height*scale));
      thumbnail.getContext('2d').drawImage(image,0,0,thumbnail.width,thumbnail.height);
      const id='pic-'+newId();
      await loadPhoto(id,thumbnail.toDataURL('image/png'));
      return id;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const studio=byId('brushStudio');
  const pad=byId('brushPad');
  const brushOptions={
    Snowflake:['6 arms','8 arms','12 arms'],
    Glitter:['Sparkles','Diamonds','Confetti','Images'],
    Paint:['Blend','Stripes','Soft mist','Custom pattern']
  };
  let recipe, drawing, samples=[], brushId;
  function starter(mode) {
    return {kind:'Maker',mode,parts:[],size:size(),first:mode==='Snowflake'?'#ffffff':paint.value,
      last:mode==='Snowflake'?'#69dbff':'#ffcf47',style:brushOptions[mode][0],
      opacity:90,amount:mode==='Snowflake'?4:7,
      strokes:mode==='Snowflake'?[[[0,0],[0,-19]],[[0,-11],[6,-16]],[[0,-6],[4,-9]]]:[]};
  }
  const tilePad=byId('tilePad');
  const tileCache=new WeakMap();
  const tileUndo=[];
  let ink=1, lastCell=null;
  function presetTile(name) {
    return Array.from({length:64},(_,i)=>{
      const x=i%8,y=Math.floor(i/8);
      if(name==='Checks')return 1+((x>>1)+(y>>1))%2;
      if(name==='Dots')return (x%4-1)**2+(y%4-1)**2<=1?2:1;
      if(name==='Candy')return (x+y)%8<4?1:2;
      return 0;
    });
  }
  function tileFor(b) {
    if(tileCache.has(b))return tileCache.get(b);
    const tile=document.createElement('canvas');
    tile.width=tile.height=128;
    const c=tile.getContext('2d');
    const picture=photos.get(b.parts[0]?.photo);
    if(picture) {
      const k=128/Math.max(picture.width,picture.height);
      c.drawImage(picture,(128-picture.width*k)/2,(128-picture.height*k)/2,picture.width*k,picture.height*k);
    }
    b.tile.forEach((cell,i)=>{
      if(!cell)return;
      c.fillStyle=cell===1?b.first:b.last;
      c.fillRect((i%8)*16,Math.floor(i/8)*16,16,16);
    });
    tileCache.set(b,tile);
    return tile;
  }
  function showTile() {
    const active=recipe.style==='Custom pattern';
    byId('paintTile').hidden=!active;
    const height=active?210:420;
    if(pad.height!==height)pad.height=height;
    if(recipe.mode==='Paint')byId('brushTip').textContent=active?'Draw on the grid or import a picture. Test the repeat above.':'Drag on the preview to test your brush.';
    if(!active)return;
    recipe.tile??=presetTile('Candy');
    recipe.repeat??=28;
    tileCache.delete(recipe);
    const c=tilePad.getContext('2d');
    c.clearRect(0,0,256,256);
    c.drawImage(tileFor(recipe),0,0,256,256);
    c.strokeStyle='#123e5755';
    for(let i=0;i<8;i++)for(let j=0;j<8;j++)c.strokeRect(i*32,j*32,32,32);
    byId('tileRepeat').value=recipe.repeat;
    byId('tileUndo').disabled=!tileUndo.length;
    byId('tileRemove').hidden=!recipe.parts.length;
    for(const button of byId('tileInks').children) {
      const value=Number(button.dataset.ink);
      button.setAttribute('aria-pressed',value===ink);
      button.style.borderBottomColor=[null,recipe.first,recipe.last][value]||'#b4c8d1';
    }
  }
  function rememberTile() {
    tileUndo.push({tile:recipe.tile.slice(),parts:recipe.parts.slice()});
    if(tileUndo.length>30)tileUndo.shift();
  }
  function updateTile(){showTile();renderPad();}
  for(const button of byId('tileInks').children)button.onclick=()=>{
    ink=Number(button.dataset.ink);
    showTile();
  };
  for(const button of byId('tilePresets').children)button.onclick=()=>{
    rememberTile();
    recipe.parts=[];
    recipe.tile=presetTile(button.textContent);
    updateTile();
  };
  byId('tileUndo').onclick=()=>{Object.assign(recipe,tileUndo.pop());updateTile();};
  byId('tileRepeat').oninput=e=>{recipe.repeat=Number(e.target.value);renderPad();};
  function paintCell(e) {
    const r=tilePad.getBoundingClientRect();
    const x=clamp(Math.floor((e.clientX-r.left)*8/r.width),0,7);
    const y=clamp(Math.floor((e.clientY-r.top)*8/r.height),0,7);
    const [a,b]=lastCell||[x,y];
    const n=Math.max(1,Math.abs(x-a),Math.abs(y-b));
    for(let i=1;i<=n;i++)recipe.tile[Math.round(a+(x-a)*i/n)+8*Math.round(b+(y-b)*i/n)]=ink;
    lastCell=[x,y];
    updateTile();
  }
  tilePad.onpointerdown=e=>{
    if(!e.isPrimary)return;
    rememberTile();
    tilePad.setPointerCapture(e.pointerId);
    lastCell=null;
    paintCell(e);
  };
  tilePad.onpointermove=e=>{if(tilePad.hasPointerCapture(e.pointerId))paintCell(e);};
  byId('tileRemove').onclick=()=>{rememberTile();recipe.parts=[];updateTile();};
  byId('tileImport').onclick=()=>byId('tileFile').click();
  byId('tileFile').onchange=async e=>{
    const file=e.target.files[0], current=recipe;
    if(!file)return;
    e.target.value='';
    glitterBusy(true);
    try {
      const photo=await importPicture(file);
      if(recipe!==current||!studio.open||recipe.style!=='Custom pattern')return;
      rememberTile();
      recipe.parts=[{photo}];
      recipe.tile=presetTile('Blank');
      updateTile();
    } catch {
      byId('brushStatus').textContent='Couldn’t open this picture. Try PNG or JPEG.';
    } finally {if(current===recipe)glitterBusy(false);}
  };
  function dab(c,b,originX=0,originY=0) {
    c.save();
    c.globalAlpha=b.opacity/100;
    const gradient=c.createLinearGradient(-16,-12,16,12);
    gradient.addColorStop(0,b.first);
    gradient.addColorStop(1,b.last);
    if(b.mode==='Snowflake') {
      const arms=parseInt(b.style,10);
      c.strokeStyle=gradient;
      c.lineWidth=.4+b.amount*.38;
      c.lineCap=c.lineJoin='round';
      c.beginPath();
      for(let i=0;i<arms;i++) {
        for(const sign of [-1,1]) {
          for(const path of b.strokes) {
            c.moveTo(sign*path[0][0],path[0][1]);
            for(const [x,y] of path)c.lineTo(sign*x,y);
          }
        }
        c.rotate(2*Math.PI/arms);
      }
      c.stroke();
    } else if(b.mode==='Glitter') {
      const images=b.style==='Images' && b.parts.length;
      for(let j=0;j<(images?Math.ceil(b.amount/3):b.amount*2);j++) {
        const angle=Math.random()*Math.PI*2,r=20*Math.sqrt(Math.random());
        c.save();
        c.translate(Math.sin(angle)*r,Math.cos(angle)*r);
        const k=.35+Math.random()*.7;
        c.scale(k,k);
        c.fillStyle=j%2?b.first:b.last;
        if(images) {
          c.rotate((Math.random()-.5)*1.2);
          drawPiece(c,b.parts[Math.floor(Math.random()*b.parts.length)],b.imageSize||16);
        } else if(b.style==='Confetti') {
          c.rotate(angle);
          c.fillRect(-1,-3,2,6);
        } else shape(c,b.style==='Diamonds'?'M0 -4L3 0L0 4L-3 0Z':'M0 -5L1 -1L4 0L1 1L0 5L-1 1L-4 0L-1 -1Z',c.fillStyle);
        c.restore();
      }
    } else {
      const radius=6+b.amount*1.35;
      c.beginPath();
      c.arc(0,0,radius,0,Math.PI*2);
      c.clip();
      if(b.style==='Custom pattern') {
        // Keep each dab aligned to the same grid throughout the stroke.
        const pattern=c.createPattern(tileFor(b),'repeat');
        pattern.setTransform(new DOMMatrix().translate(-originX,-originY).scale(b.repeat/128));
        c.fillStyle=pattern;
        c.fillRect(-23,-23,46,46);
      } else if(b.style==='Stripes') {
        c.rotate(-.65);
        for(let i=-6;i<6;i++) {
          c.fillStyle=i%2?b.first:b.last;
          c.fillRect(i*4,-24,4,48);
        }
      } else if(b.style==='Soft mist') {
        const mist=c.createRadialGradient(0,0,0,0,0,radius);
        mist.addColorStop(0,b.first);
        mist.addColorStop(.55,b.last+'88');
        mist.addColorStop(1,b.last+'00');
        c.fillStyle=mist;
        c.fillRect(-23,-23,46,46);
      } else {
        c.fillStyle=gradient;
        c.fillRect(-23,-23,46,46);
      }
    }
    c.restore();
  }
  function renderPad() {
    const c=pad.getContext('2d');
    c.setTransform(2,0,0,2,420,pad.height/2);
    c.clearRect(-210,-105,420,210);
    if(recipe.mode==='Snowflake') {
      c.scale(4.5,4.5);
      c.strokeStyle='#ffffff38';
      c.lineWidth=.3;
      c.beginPath();
      c.arc(0,0,21,0,2*Math.PI);
      c.stroke();
      dab(c,recipe);
    } else {
      const paths=samples.length?samples:[Array.from({length:68},(_,i)=>[i*5-168,Math.sin(i*.1)*32])];
      for(const path of paths)for(const [x,y] of path) {
        c.save();
        c.translate(x,y);
        dab(c,recipe,x,y);
        c.restore();
      }
    }
  }
  function refreshGlitterFiles() {
    byId('glitterFiles').hidden=recipe.mode!=='Glitter';
    const thumbs=byId('glitterThumbs');
    thumbs.replaceChildren();
    if(recipe.mode!=='Glitter')return;
    byId('glitterSize').value=recipe.imageSize||16;
    byId('glitterSize').disabled=recipe.style!=='Images';
    if(recipe.style==='Images')byId('brushTip').textContent='Add one or more pictures. Select a thumbnail to remove it.';
    else byId('brushTip').textContent='Drag to test your glitter or add images to make picture glitter.';
    recipe.parts.forEach((part,i)=>{
      const button=document.createElement('button');
      button.title='Remove image '+(i+1);
      const img=new Image();
      img.src=photos.get(part.photo).src;
      img.alt=button.title;
      button.append(img,'×');
      button.onclick=()=>{
        recipe.parts.splice(i,1);
        if(!recipe.parts.length)recipe.style=byId('brushStyle').value='Sparkles';
        refreshGlitterFiles();
        renderPad();
      };
      thumbs.append(button);
    });
  }
  byId('glitterSize').oninput=e=>{recipe.imageSize=Number(e.target.value);renderPad();};
  byId('glitterAdd').onclick=()=>byId('glitterInput').click();
  function glitterBusy(busy) {
    for(const key of ['brushSave','brushUse','glitterAdd'])byId(key).disabled=busy;
  }
  byId('glitterInput').onchange=async e=>{
    const files=Array.from(e.target.files);
    e.target.value='';
    if(!files.length)return;
    const current=recipe;
    glitterBusy(true);
    let count=0;
    for(const file of files) {
      try {
        const photo=await importPicture(file);
        if(current!==recipe || !studio.open)return;
        current.parts.push({photo});
        count++;
      } catch { /* Continue with other selected files. */ }
    }
    if(current!==recipe || !studio.open)return;
    if(count)recipe.style=byId('brushStyle').value='Images';
    byId('brushStatus').textContent=count===files.length?'Images added. Save the brush to reuse them.':'Some images couldn’t be read. Try PNG, JPEG or WebP.';
    glitterBusy(false);
    refreshGlitterFiles();
    renderPad();
  };
  function configureBrush(b) {
    glitterBusy(false);
    recipe=b;
    tileUndo.length=0;
    samples=[];
    for(const button of byId('brushModes').children)button.setAttribute('aria-pressed',button.textContent===b.mode);
    byId('brushStyle').replaceChildren(...brushOptions[b.mode].map(s=>new Option(s,s)));
    for(const key of ['first','last','style','amount','opacity']) {
      const input=byId('brush'+key[0].toUpperCase()+key.slice(1));
      input.value=b[key];
      input.oninput=()=>{
        recipe[key]=input.type==='range'?Number(input.value):input.value;
        if(key==='style')refreshGlitterFiles();
        showTile();
        renderPad();
      };
    }
    byId('brushAmountLabel').textContent={Snowflake:'Line width',Glitter:'Density',Paint:'Radius'}[b.mode];
    byId('brushTip').textContent=b.mode==='Snowflake'?'Draw inside the circle. Each stroke mirrors around the centre.':'Drag on the preview to test your brush.';
    refreshGlitterFiles();
    showTile();
    renderPad();
  }
  function openMaker(saved=null) {
    brushId=saved?.id;
    byId('brushName').value=saved?.name||'';
    byId('brushSave').textContent=saved?'Save changes':'Save to My Decorations';
    byId('brushUse').hidden=!!saved;
    byId('brushStatus').textContent='';
    configureBrush(structuredClone(saved||templates.Maker||starter('Snowflake')));
    studio.showModal();
  }
  for(const b of byId('brushModes').children)b.onclick=()=>{
    if(recipe.mode!==b.textContent)configureBrush(starter(b.textContent));
  };
  function brushPaths(){return recipe.mode==='Snowflake'?recipe.strokes:samples;}
  function padPoint(e) {
    const rect=pad.getBoundingClientRect(),k=recipe.mode==='Snowflake'?4.5:1;
    return [((e.clientX-rect.left)*420/rect.width-210)/k,((e.clientY-rect.top)/rect.height-.5)*pad.height/(2*k)];
  }
  pad.onpointerdown=e=>{
    if(drawing)return;
    const point=padPoint(e);
    if(recipe.mode==='Snowflake'&&Math.hypot(...point)>21)return;
    pad.setPointerCapture(e.pointerId);
    drawing=[point];
    brushPaths().push(drawing);
    renderPad();
  };
  pad.onpointermove=e=>{
    if(!drawing||!pad.hasPointerCapture(e.pointerId))return;
    const [x,y]=padPoint(e);
    const [a,b]=drawing.at(-1);
    const distance=Math.hypot(x-a,y-b);
    if(recipe.mode==='Snowflake') {
      if(Math.hypot(x,y)>21||distance<.5)return;
      drawing.push([x,y]);
    } else {
      const n=Math.floor(distance/5);
      if(!n)return;
      for(let i=1;i<=n;i++)drawing.push([a+(x-a)*i/n,b+(y-b)*i/n]);
    }
    renderPad();
  };
  pad.onlostpointercapture=()=>{drawing=null;};
  byId('brushClear').onclick=()=>{brushPaths().length=0;renderPad();};
  byId('brushUndo').onclick=()=>{brushPaths().pop();renderPad();};
  byId('brushDefault').onclick=()=>configureBrush(starter(recipe.mode));
  byId('brushClose').onclick=byId('brushCancel').onclick=()=>studio.close();
  function validBrush() {
    if(recipe.style==='Custom pattern'&&!recipe.parts.length&&!recipe.tile.some(Boolean)) {
      byId('brushStatus').textContent='Draw a tile or add a picture first.';
      return false;
    }
    if(recipe.style==='Images'&&!recipe.parts.length) {
      byId('brushStatus').textContent='Add a picture first.';
      return false;
    }
    if(recipe.mode!=='Snowflake'||recipe.strokes.some(path=>path.length>1))return true;
    byId('brushStatus').textContent='Draw at least one line to make a snowflake.';
    return false;
  }
  byId('brushUse').onclick=()=>{
    const design=saveBrush(true);
    if(!design)return;
    useDesign(design);
    studio.close();
    savedNotice('Brush saved');
  };
  byId('brushSave').onclick=()=>saveBrush(false);
  function saveBrush(auto) {
    if(!validBrush())return;
    try {
      const data=readShelf();
      const name=byId('brushName').value.trim()||recipe.mode+' brush';
      const design={...recipe,name,id:brushId||newId()};
      if(auto && !brushId) {
        const match=sameDesign(data,design);
        if(match && (!byId('brushName').value.trim()||match.name===name))return match;
      }
      if(brushId) {
        const index=data.designs.findIndex(d=>d.id===brushId);
        if(index<0)throw new Error('Missing brush');
        data.designs[index]=design;
      } else data.designs.unshift(design);
      Object.assign(data.photos,savedPhotos([design]));
      writeShelf(data);
      brushId=design.id;
      byId('brushName').value=name;
      byId('brushSave').textContent='Save changes';
      byId('brushStatus').textContent='Saved to My Decorations.';
      if(shelf.open){studio.close();showShelf();}
      return design;
    } catch {byId('brushStatus').textContent='Couldn’t save this brush. Check browser storage.';}
  };

  function designCard(design) {
    const card=document.createElement('article');
    card.innerHTML='<button class="saved-preview"><canvas width="400" height="168"></canvas><strong></strong><small></small></button><div><button>Edit</button><button>Duplicate</button><button>Delete</button></div>';
    card.querySelector('strong').textContent=design.name;
    card.querySelector('small').textContent=design.kind==='Maker'?design.mode+' brush':isLight(design)?design.pattern+' · '+design.rate+'×':typeLabels[design.kind];
    const c=card.querySelector('canvas').getContext('2d');
    c.setTransform(2,0,0,2,200,84);
    if(design.kind==='Maker') {
      c.scale(1.65,1.65);
      dab(c,design);
    } else if(isChain(design)) {
      const half=Math.max(120,11*design.parts.length);
      c.scale(85/half,85/half);
      drawStrand(c,{...design,x:-half,y:-19,endX:half,endY:-19,color:'#ffdc73'},0);
    } else drawPiece(c,design.parts[0],62);
    const [use,edit,duplicate,remove]=card.querySelectorAll('button');
    const editDesign=item=>item.kind==='Maker'?openMaker(item):openEditor(item.kind,null,0,item);
    edit.onclick=()=>editDesign(design);
    duplicate.onclick=async()=>{
      try {
        const data=readShelf();
        const copy=duplicateSaved(data.designs,design.id);
        writeShelf(data);
        await showShelf();
        editDesign(copy);
      } catch {
        byId('decShelfStatus').textContent='Couldn’t duplicate this design. Check browser storage.';
      }
    };
    use.setAttribute('aria-label','Use '+design.name);
    use.onclick=()=>{shelf.close();useDesign(design);};
    remove.onclick=()=>{
      if(remove.textContent==='Delete') {
        remove.textContent='Confirm';
        remove.onblur=()=>{remove.textContent='Delete';};
        return;
      }
      try {
        const data=readShelf();
        const index=data.designs.findIndex(d=>d.id===design.id);
        if(index!==-1)data.designs.splice(index,1);
        writeShelf(data);
        showShelf();
      } catch {
        byId('decShelfStatus').textContent='Couldn’t remove the design from browser storage.';
      }
    };
    return card;
  }
  async function showShelf() {
    const list=byId('decList'), status=byId('decShelfStatus');
    list.replaceChildren();
    if(!shelf.open)shelf.showModal();
    try {
      const data=readShelf();
      status.textContent=data.designs.length?'Click a decoration to use it, or choose Edit to change its name or design.':'Open any Custom editor and choose Save to My Decorations to start your collection.';
      await Promise.all(Object.entries(data.photos).map(([id,src])=>photos.has(id)?null:loadPhoto(id,src)));
      list.replaceChildren(...data.designs.map(designCard));
    } catch {
      status.textContent='Couldn’t load your decorations. Check browser storage.';
    }
  }
  byId('decShelfClose').onclick=()=>shelf.close();
  byId('decShelfOpen').onclick=showShelf;

  function openEditor(kind,existing=null,index=0,savedDesign=null) {
    let linked=savedDesign;
    if(existing?.designId) {
      try { linked=readShelf().designs.find(d=>d.id===existing.designId); }
      catch { /* The save action reports unavailable storage. */ }
    }
    editingId=linked?.id||null;
    byId('decName').value=linked?.name||'';
    byId('decSave').textContent=linked?'Save changes':'Save to My Decorations';
    byId('decApply').hidden=!!savedDesign;
    targetObject=existing;
    const source=savedDesign||existing||templates[kind];
    draft={kind,pattern:source?.pattern||pattern,rate:source?.rate||Number(rate.value),
      size:savedDesign?.size??(existing?existing.size||1:size())};
    const lights=isLight(draft), chain=isChain(draft);
    const count=source?pieceCount(source):lights?10:chain?7:1;
    draft.parts=source?.parts?.map(p=>({...p}))||Array.from({length:count},(_,i)=>({
      color:existing?bulb(existing,i,0).glow:rainbow[i%rainbow.length],
      shape:kind==='Stars'?'Star':kind==='Ice'?'Ice':kind==='CustomTop'?'Star':'Ball'
    }));
    chosen=clamp(index,0,draft.parts.length-1);
    byId('decTitle').textContent=lights?'Light studio':chain?'Garland studio':kind==='CustomTop'?'Topper studio':'Ornament studio';
    byId('decMotion').hidden=byId('decSizes').hidden=!lights;
    byId('stringSize').value=Math.round(draft.size*100);
    byId('stringPercent').value=byId('stringSize').value+'%';
    byId('decSequence').hidden=!chain;
    byId('decPreview').style.cursor=chain?'pointer':'default';
    byId('decPattern').value=draft.pattern;
    byId('decSpeed').value=draft.rate;
    byId('decRate').value=draft.rate+'×';
    byId('decShape').replaceChildren();
    for(const shape of lights?['Ball','Star','Ice','Bell']:['Ball','Star','Bell','Cane'])
      byId('decShape').add(new Option(shape,shape));
    byId('decApply').textContent=existing?'Apply changes':'Use design';
    byId('decMessage').textContent=chain?'Tap the preview or a number to edit one piece. Images stay in this browser.':'Add a picture or choose a shape. Images stay in this browser.';
    refreshEditor();
    editor.showModal();
  }
  byId('stringSize').oninput=e=>{
    draft.size=Number(e.target.value)/100;
    byId('stringPercent').value=e.target.value+'%';
  };
  byId('bulbSize').oninput=e=>{
    draft.parts[chosen].scale=Number(e.target.value)/100;
    byId('bulbPercent').value=e.target.value+'%';
  };
  function bulbScale(strand,i) {
    return (strand.size||1)*(strand.parts?.[i]?.scale||1);
  }
  function refreshEditor() {
    const piece=draft.parts[chosen];
    byId('bulbSize').value=Math.round((piece.scale||1)*100);
    byId('bulbPercent').value=byId('bulbSize').value+'%';
    byId('decTint').value=piece.color;
    byId('decShape').value=piece.shape;
    byId('decRemove').hidden=!piece.photo;
    byId('decIndex').textContent=(isLight(draft)?'Bulb ':'Piece ')+(chosen+1)+' of '+draft.parts.length;
    byId('decMinus').disabled=draft.parts.length<=2;
    byId('decPlus').disabled=draft.parts.length>=24;
    const list=byId('decPieces');
    list.replaceChildren();
    draft.parts.forEach((part,i)=>{
      const b=document.createElement('button');
      b.textContent=i+1;
      b.style.backgroundColor=part.color;
      if(photos.has(part.photo))b.style.backgroundImage='url('+photos.get(part.photo).src+')';
      b.setAttribute('aria-pressed',i===chosen);
      b.onclick=()=>{chosen=i;refreshEditor();list.children[i].focus();};
      list.append(b);
    });
    for(const b of byId('decSwatches').children)b.setAttribute('aria-pressed',b.dataset.color===piece.color);
  }
  const previewHalfWidth=()=>Math.min(213,(draft.parts.length-1)*26);
  byId('decPreview').onclick=e=>{
    if(!isChain(draft))return;
    const rect=e.currentTarget.getBoundingClientRect();
    const x=(e.clientX-rect.left)*480/rect.width-240;
    const t=clamp(.5+x/(2*previewHalfWidth()),0,1);
    chosen=Math.round(t*(draft.parts.length-1));
    refreshEditor();
  };
  function renderEditor(time) {
    const c=byId('decPreview').getContext('2d');
    c.setTransform(2,0,0,2,480,116);
    c.clearRect(-240,-58,480,116);
    if(isChain(draft)) {
      const half=previewHalfWidth();
      const k=isLight(draft)?bulbScale(draft,chosen):1;
      drawStrand(c,{...draft,color:'#ffd684',x:-half,y:-24,endX:half,endY:-24},time);
      const t=chosen/(draft.parts.length-1);
      c.translate(half*(2*t-1),-24+4*Math.min(42,half*.3)*t*(1-t)+(isLight(draft)?8*k:0));
      c.strokeStyle='#fff';
      c.lineWidth=1.5;
      c.setLineDash([3,3]);
      c.beginPath();
      c.arc(0,0,Math.max(10,14*k),0,2*Math.PI);
      c.stroke();
    } else drawPiece(c,draft.parts[0],88);
  }
  byId('decPattern').onchange=e=>{draft.pattern=e.target.value;};
  byId('decSpeed').oninput=e=>{
    draft.rate=Number(e.target.value);
    byId('decRate').value=draft.rate+'×';
  };
  byId('decPlus').onclick=()=>{
    draft.parts.splice(chosen+1,0,{...draft.parts[chosen]});
    chosen++;
    refreshEditor();
  };
  byId('decMinus').onclick=()=>{
    draft.parts.splice(chosen,1);
    chosen=Math.min(chosen,draft.parts.length-1);
    refreshEditor();
  };
  byId('decAll').onclick=()=>{
    const piece=draft.parts[chosen];
    draft.parts=draft.parts.map(()=>({...piece}));
    refreshEditor();
  };
  byId('decShape').onchange=e=>{
    draft.parts[chosen].shape=e.target.value;
    delete draft.parts[chosen].photo;
    refreshEditor();
  };
  byId('decTint').oninput=e=>{draft.parts[chosen].color=e.target.value;refreshEditor();};
  byId('decRemove').onclick=()=>{delete draft.parts[chosen].photo;refreshEditor();};
  byId('decUpload').onclick=()=>byId('decFile').click();
  byId('decFile').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    e.target.value='';
    const piece=draft.parts[chosen], version=++uploadVersion;
    byId('decSave').disabled=byId('decApply').disabled=true;
    try {
      const id=await importPicture(file);
      if(version!==uploadVersion)return;
      piece.photo=id;
      byId('decMessage').textContent='Picture added. Choose a shape to replace it.';
      refreshEditor();
    } catch {
      if(version===uploadVersion)byId('decMessage').textContent='Couldn’t read that image. Try a PNG, JPEG or WebP file.';
    } finally {
      if(version===uploadVersion)byId('decSave').disabled=byId('decApply').disabled=false;
    }
  };
  editor.onclose=()=>{uploadVersion++;byId('decSave').disabled=byId('decApply').disabled=false;};
  byId('decCancel').onclick=byId('decClose').onclick=()=>editor.close();
  byId('decApply').onclick=()=>{
    const design=saveDecoration(true);
    if(!design)return;
    if(targetObject) {
      remember();
      Object.assign(targetObject,draft,{designId:design.id});
      changed=true;
      autoSaveTree();
    } else {
      useDesign(design);
      if(design.kind!=='CustomTop')savedNotice('Design saved');
    }
    editor.close();
  };

  function findDecoration(x,y) {
    if(section==='Ornaments') {
      const o=ornaments.findLast(o=>o.parts && distanceToItem(o,x,y)<22*o.size);
      if(o && tool==='CustomCharm')return {object:o,index:0};
    }
    if(section==='Toppers' && tool==='CustomTop' && topper?.parts &&
       Math.hypot(x-topper.x,y-Math.max(36*topper.size,topper.y))<34*topper.size)
      return {object:topper,index:0};
    if(section!=='Lights' && section!=='Garlands')return;
    let closest=14, result;
    for(const s of strands) {
      if(!isChain(s)||isLight(s)!==(section==='Lights'))continue;
      const dx=s.endX-s.x,dy=s.endY-s.y,sag=Math.min(42,Math.hypot(dx,dy)*.15);
      const steps=Math.max(48,pieceCount(s)*3);
      for(let i=0;i<=steps;i++){
        const t=i/steps;
        const offset=isLight(s)?8*bulbScale(s,Math.round(t*(pieceCount(s)-1))):0;
        const distance=Math.hypot(x-s.x-dx*t,y-s.y-dy*t-4*sag*t*(1-t)-offset);
        if(distance<closest) {
          closest=distance;
          result={object:s,index:Math.round(t*(pieceCount(s)-1))};
        }
      }
    }
    return result;
  }

  function bulb(strand,i,time) {
    const {kind,color}=strand;
    const part=strand.parts?.[i];
    const glow=kind==='Custom'?color:kind==='Candle'?'#ffce68':kind==='Ice'?'#89edff':
      kind==='Stars'?'#ffefab':kind==='Holly'?holly[i%holly.length]:rainbow[i%rainbow.length];
    const run=Object.hasOwn(patterns,strand.pattern)?patterns[strand.pattern]:patterns.Twinkle;
    return {glow:part?.color||glow,strength:time?run(time*(strand.rate||1),i):1};
  }

  // Reuse the exact bulb positions and pulse phases for both reflected light passes.
  function castLights(c,time,ground,strings=strands) {
    c.save();
    c.globalCompositeOperation=ground?'screen':'source-atop';
    for(const s of strings) {
      if(!groups.Lights.includes(s.kind))continue;
      const dx=s.endX-s.x,dy=s.endY-s.y;
      const span=Math.hypot(dx,dy);
      const count=pieceCount(s)-1;
      for(let i=0;i<=count;i++) {
        const t=i/count;
        const k=bulbScale(s,i);
        const x=s.x+dx*t, y=s.y+dy*t+4*Math.min(42,span*.15)*t*(1-t)+8*k;
        const {glow,strength}=bulb(s,i,time);
        c.save();
        if(ground) {
          // Higher bulbs light a wider, fainter patch on the snow.
          const height=clamp((480-y)/460,0,1);
          const spread=58+height*44;
          c.translate(240+(x-240)*1.32+(460-y)*bend,488-height*14);
          c.scale(spread,31+height*10);
          c.globalAlpha=strength*.83/(1+height*5);
        } else {
          c.translate(x,y);
          c.scale(43*Math.sqrt(k),55*Math.sqrt(k));
          c.globalAlpha=strength*.64;
        }
        const light=c.createRadialGradient(0,0,0,0,0,1);
        light.addColorStop(0,glow);
        light.addColorStop(.48,glow+'66');
        light.addColorStop(1,glow+'00');
        c.fillStyle=light;
        c.fillRect(-1,-1,2,2);
        c.restore();
      }
    }
    c.restore();
  }

  function drawStrand(c, strand, time) {
    const {x,y,endX,endY,kind,color}=strand;
    const span=Math.hypot(endX-x,endY-y);
    const lights=groups.Lights.includes(kind);
    const spacing=lights ? 23 : kind==='Bows' ? 36 : 10;
    const count=isChain(strand)?pieceCount(strand)-1:Math.max(1,Math.round(span/spacing));
    const sag=Math.min(42,span*.15);
    const middle=(y+endY)/2+2*sag;
    c.save();
    c.beginPath();
    c.moveTo(x,y);
    c.quadraticCurveTo((x+endX)/2,middle,endX,endY);
    c.lineCap='round';
    c.lineWidth=kind==='Ribbon'?13:kind==='Tinsel'?8:2;
    c.strokeStyle=lights?'#123b42':color;
    c.stroke();
    if(kind==='Ribbon') {
      c.setLineDash([7,10]);
      c.strokeStyle='#ffedac';
      c.lineWidth=3;
      c.stroke();
    } else for(let i=0;i<=count;i++) {
      const t=i/count;
      c.save();
      c.translate(x+(endX-x)*t,y+(endY-y)*t+4*sag*t*(1-t));
      if(lights) {
        const {glow,strength}=bulb(strand,i,time);
        const k=bulbScale(strand,i);
        c.scale(k,k);
        c.rotate(time?.08*Math.sin(time*2+i):0);
        c.fillStyle='#18463f';
        c.fillRect(-3,-2,6,6);
        c.globalAlpha=strength;
        const halo=c.createRadialGradient(0,8,1,0,8,21);
        halo.addColorStop(0,glow);
        halo.addColorStop(1,glow+'00');
        oval(c,0,8,21,21,halo);
        const part=strand.parts?.[i];
        const style=part?.shape||kind;
        if(part?.photo || style==='Bell') {
          c.translate(0,9);
          drawPiece(c,part,19);
        } else if(style==='Ice') {
          const length=15+(i%3)*5;
          shape(c,'M-5 3H5L0 '+length+'Z',glow);
          shape(c,'M-3 4H0V15Z','white');
        } else if(style==='Stars'||style==='Star') {
          shape(c,'M0 -3L3 5L11 8L3 11L0 19L-3 11L-11 8L-3 5Z',glow);
        } else {
          oval(c,0,8,6,7,glow);
          oval(c,-1,6,2.5,3,'#fffbdc');
        }
      } else if(kind==='CustomChain') {
        drawPiece(c,strand.parts[i],22);
      } else if(kind==='Bows') symbol(c,'🎀',23);
      else if(kind==='Tinsel') {
        for(let j=0;j<8;j++) {
          c.rotate(.78);
          c.fillStyle=j%3?color:'#fff9';
          c.fillRect(-1,0,2,8+3*Math.sin(i+j));
        }
      } else {
        const bead=kind==='Popcorn'?'#fff1bf':kind==='Berries'?'#e22242':'#fbfbff';
        if(kind==='Popcorn')oval(c,2,3,5,5,bead);
        if(kind==='Berries')oval(c,-3,-4,4,6,'#69ce73');
        oval(c,0,0,5,5,bead);
        oval(c,-1,-2,2,1.5,'#ffffffbb');
      }
      c.restore();
    }
    c.restore();
  }

  // A tap drapes one strand across the continuous patch of foliage under it.
  function drape(x,y) {
    const row=fir.getImageData(0,Math.floor(y),480,1).data;
    let left=Math.floor(x), right=left;
    while(left>0 && row[4*(left-1)+3]>120)left--;
    while(right<479 && row[4*(right+1)+3]>120)right++;
    const inset=Math.min(7,Math.floor((right-left)/4));
    return {x:left+inset,y,endX:right-inset,endY:y,kind:tool,color:paint.value,
      designId:templates[tool]?.id,parts:templates[tool]?.parts,pattern,rate:Number(rate.value),size:section==='Lights'?size():1};
  }
  function attachTop(kind) {
    remember();
    placeTop(kind);
    nudge(.12);
  }
  function placeTop(kind) {
    const pixels=fir.getImageData(0,0,480,520).data;
    for(let y=0;y<520;y++) {
      for(let offset=0;offset<480;offset++) {
        const x=240+(offset%2?1:-1)*Math.ceil(offset/2);
        if(x<480 && pixels[(y*480+x)*4+3]>120) {
          topper={kind,x,y,size:size(),designId:templates[kind]?.id,parts:templates[kind]?.parts};
          changed=true;
          autoSaveTree();
          return;
        }
      }
    }
    hint.textContent='Reset the tree to grow some new branches first.';
  }

  function draw(target, time=0, saved=null) {
    const foliage=saved?.foliage||leaves;
    const strings=saved?.strands||strands;
    const crown=saved?saved.topper:topper;
    const c=target.getContext('2d');
    const scale=target.width/480;
    c.setTransform(scale,0,0,scale,0,0);
    c.clearRect(0,0,480,520);
    const lean=saved?0:bend;
    const night=target===art && modal.classList.contains('night');
    if(night) {
      // Project the trimmed silhouette across the snow, away from the moonlight.
      c.save();
      c.setTransform(scale*.54,0,-scale*.46,scale*.19,scale*340,scale*401);
      c.transform(1,0,-lean,1,460*lean,0);
      c.drawImage(foliage,0,0);
      c.restore();
      c.globalCompositeOperation='source-in';
      c.fillStyle='#101e526b';
      c.fillRect(0,0,480,520);
      c.globalCompositeOperation='source-over';
    }
    oval(c,240,497,133,14,night?'#06133066':'#16446222');
    if(night) {
      // The snow extends beyond the tree canvas, even on a wide display.
      snowGlow.setTransform(2,0,0,2,320,-816);
      snowGlow.clearRect(-160,408,800,112);
      castLights(snowGlow,time,true);
    }
    c.save();
    c.transform(1,0,-lean,1,460*lean,0);
    c.fillStyle='#91442c';
    c.fillRect(219,360,42,125);
    c.restore();
    shape(c,'M179 458H301L290 499Q240 510 190 499Z','#bb2940');
    shape(c,'M174 452H306V467H174Z','#fc4b52');
    c.save();
    c.transform(1,0,-lean,1,460*lean,0);
    c.drawImage(foliage,0,0);
    if(night) {
      c.save();
      c.globalCompositeOperation='source-atop';
      const shade=c.createLinearGradient(65,130,395,355);
      shade.addColorStop(0,'#99e4ff30');
      shade.addColorStop(.43,'#06234455');
      shade.addColorStop(1,'#041536b3');
      c.fillStyle=shade;
      c.fillRect(0,0,480,520);
      c.restore();
    }
    if(night || target!==art)castLights(c,time,false,strings);
    for(const strand of strings) drawStrand(c,strand,time);
    if(crown) {
      c.save();
      const k=crown.size||1;
      c.translate(crown.x,Math.max(36*k,crown.y));
      c.scale(1.55*k,1.55*k);
      if(crown.parts)drawPiece(c,crown.parts[0],42);
      else ornament(c,crown.kind,'#ffc737');
      c.restore();
    }
    c.restore();
    for(const o of saved?.items||ornaments) {
      c.save();
      c.translate(o.x+(460-o.y)*lean,o.y);
      c.scale(o.size||1,o.size||1);
      c.rotate(o.angle);
      c.fillStyle='#ffdf8a';
      c.fillRect(-1,0,2,24);
      c.translate(0,33);
      if(o.parts)drawPiece(c,o.parts[0],40);
      else ornament(c,o.kind,o.color);
      c.restore();
    }
    if(target!==art)return;
    for(const chip of clippings) {
      c.save();
      c.translate(chip.x,chip.y);
      c.rotate(chip.spin*chip.age);
      shape(c,'M-2 0L0 -9L2 0L5 -4L0 5L-5 -4Z',chip.color);
      c.restore();
    }
    if(cursor && section==='Tools') {
      c.save();
      c.translate(cursor.x,cursor.y);
      c.scale(size(),size());
      c.beginPath();
      if(tool==='Trim') {
        c.rotate(trimAngle(cursor.x,cursor.y));
        for(let j=-21;j<21;j+=6) {
          c.moveTo(j,-3);
          c.lineTo(j+3,3);
          c.lineTo(j+6,-3);
        }
      } else c.arc(0,0,tool==='Spray'?29:22,0,Math.PI*2);
      c.strokeStyle='#123e57';
      c.lineWidth=3/size();
      c.stroke();
      c.lineWidth=1.5/size();
      c.strokeStyle='white';
      c.stroke();
      c.restore();
    }
  }

  const hints={
    CustomCharm:'Tap a branch to hang your design. Tap it again to edit.',
    CustomChain:'Tap or drag to hang your garland. Tap the garland to edit.',
    CustomTop:'Your topper is attached. Tap it to edit.',
    Ball:'Tap a branch to hang a bauble. Drag it off the tree to remove it.',
    Spray:'Pick a colour, then drag across the branches to spray.',
    Trim:'Drag along the outline to shear the sides or shorten the top.',
    Maker:'Drag to use your custom brush. Click Maker to change the design.',
    Grow:'Brush over trimmed edges to grow the branches back.',
    Clean:'Wash away paint and glitter without regrowing trimmed branches.',
    Flakes:'Pick a colour and stamp a trail of snowflakes.',
    Stamp:'Pick a colour and stamp a trail of stars.',
    Frost:'Brush snowy patches onto the branches.',
    Glitter:'Choose a colour and dust the tree with glitter.',
    Erase:'Tap a decoration, strand or topper to remove it.'
  };
  const selected={};
  function select(name) {
    tool=name;
    byId('treeSizeRow').hidden=section==='Garlands';
    selected[section]=name;
    hint.textContent=section==='Lights'?'Tap a branch to add lights or tap a string to edit it.':hints[name] || (isStrand(name)
      ? (['Custom','Ribbon','Tinsel'].includes(name)?'Pick a colour. ':'')+'Tap for a full row or drag between two branches.'
      : section==='Toppers'?'Choose a topper to put it on the tree.'
      :'Tap to hang a decoration. Drag it to move it.');
    for(const button of byId('treeTools').children)
      button.setAttribute('aria-pressed',button.dataset.tool===name);
  }
  function openSection(name) {
    section=name;
    byId('treePatterns').hidden=byId('lightRateRow').hidden=name!=='Lights';
    for(const button of byId('treeSections').children)
      button.setAttribute('aria-pressed',button.textContent===name);
    const tools=byId('treeTools');
    tools.replaceChildren();
    tools.classList.toggle('brushes',name==='Tools');
    for(const item of groups[name]) {
      const button=document.createElement('button');
      button.dataset.tool=item;
      if(isCustom(item))button.dataset.custom='';
      button.innerHTML='<canvas width="112" height="112"></canvas>'+(isCustom(item)&&item!=='Maker'?'Custom':item);
      button.onclick=()=>{
        if(item==='Maker')return openMaker();
        if(isCustom(item))return openEditor(item);
        select(item);
        if(name==='Toppers')attachTop(item);
      };
      tools.append(button);
    }
    colorChanged();
    select(selected[name]||groups[name][0]);
  }
  for(const name of Object.keys(groups)) {
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>openSection(name);
    byId('treeSections').append(button);
  }
  byId('treeNight').onclick=()=>{
    const night=modal.classList.toggle('night');
    byId('treeNight').textContent=night?'☀ Day':'☾ Night';
  };
  function colorChanged() {
    for(const button of byId('treeColors').querySelectorAll('[data-color]'))
      button.setAttribute('aria-pressed',button.dataset.color===paint.value);
    for(const canvas of byId('treeTools').querySelectorAll('canvas')) {
      const c=canvas.getContext('2d');
      c.setTransform(2,0,0,2,56,56);
      c.clearRect(-28,-28,56,56);
      const name=canvas.parentNode.dataset.tool;
      if(isCustom(name)) {
        if(name==='Maker' && templates.Maker)dab(c,templates.Maker);
        else if(templates[name])drawPiece(c,templates[name].parts[0],38);
        else symbol(c,'🎨',32);
      } else if(isStrand(name)) {
        c.scale(.51,.51);
        drawStrand(c,{x:-40,y:-16,endX:40,endY:-16,kind:name,color:paint.value},0);
      } else if(name==='Spray') {
        c.fillStyle='#29475b';
        c.fillRect(-5,-22,11,7);
        c.fillStyle='#93cddd';
        c.fillRect(-11,-16,22,37);
        c.fillStyle=paint.value;
        c.fillRect(-11,-10,22,24);
        for(let i=0;i<3;i++) oval(c,14+i*4,-18+i*3,1.7,1.7,paint.value);
        oval(c,0,2,5,6,'#fff9');
      } else if(name==='Trim') {
        c.fillStyle='#284961';
        c.fillRect(-14,-21,28,9);
        for(let x=-12;x<14;x+=5)c.fillRect(x,-24,3,4);
        shape(c,'M-14 -12H14L9 19Q0 26 -9 19Z','#ee4459');
        oval(c,0,0,5,6,'#fff');
      } else ornament(c,name,paint.value);
    }
  }
  for(const [name,color] of Object.entries({Red:'#f03958',Gold:'#ffbd24',Mint:'#53edba',Blue:'#3288ff',Purple:'#a76aff',Pink:'#ff87d0',Snow:'#ffffff'})) {
    const button=document.createElement('button');
    button.dataset.color=color;
    button.style.background=color;
    button.setAttribute('aria-label',name);
    button.onclick=()=>{ paint.value=color; colorChanged(); };
    byId('treeColors').insertBefore(button,paint.parentNode);
    const swatch=button.cloneNode();
    swatch.onclick=()=>{draft.parts[chosen].color=color;refreshEditor();};
    byId('decSwatches').append(swatch);
  }
  paint.oninput=colorChanged;
  openSection('Lights');
  grow();
  const originalFir=document.createElement('canvas');
  originalFir.width=480;
  originalFir.height=520;
  originalFir.getContext('2d').drawImage(leaves,0,0);
  const saveKey='rou.christmasTree.v1';
  function updatePreview() {
    draw(preview,reducedMotion.matches?0:performance.now()/1000);
    byId('treeLabel').textContent=changed?'Looking festive! Click to keep decorating.':'This tree looks a little bland. Click to decorate!';
  }

  const treeDialog=byId('treesDialog');
  const treeName=byId('treeName');
  const treeStatus=byId('treeStatus');
  let activeTree=null;
  function readTrees() {
    const saved=JSON.parse(localStorage.getItem(saveKey));
    if(!saved)return {active:null,trees:[]};
    if(saved.trees)return saved;
    // The original format contained just the currently displayed tree.
    return {active:'original',trees:[{...saved,id:'original',name:'My Christmas tree'}]};
  }
  let noticeTimer;
  function savedNotice(text,failed=false) {
    const notice=byId('treeSaveStatus');
    notice.textContent=text;
    notice.classList.toggle('failed',failed);
    clearTimeout(noticeTimer);
    if(!failed)noticeTimer=setTimeout(()=>{notice.textContent='';},1800);
  }
  function autoSaveTree() {
    if(!activeTree && !changed)return;
    try {
      saveTree();
      savedNotice('Tree saved');
    } catch {
      savedNotice('Tree not saved. Check browser storage.',true);
    }
  }
  sizeInput.onchange=()=>{
    if(section==='Toppers' && topper)autoSaveTree();
  };
  function saveTree(name=treeName.value.trim()) {
    const collection=readTrees();
    const id=activeTree||newId();
    const index=collection.trees.findIndex(t=>t.id===id);
    if(!name) {
      name='My Christmas tree';
      let number=2;
      while(collection.trees.some(t=>t.id!==id && t.name===name))name='My Christmas tree '+number++;
    }
    const tree={
      id,name,changed,
      image:leaves.toDataURL('image/png'),strands,topper,pattern,photos:savedPhotos(),
      items:ornaments.filter(o=>!o.falling)
    };
    if(index<0)collection.trees.unshift(tree);
    else collection.trees[index]=tree;
    // Saving edits never replaces the chosen display tree.
    if(!collection.active)collection.active=id;
    localStorage.setItem(saveKey,JSON.stringify(collection));
    activeTree=id;
    treeName.value=tree.name;
  }
  async function decodeTree(saved) {
    const image=new Image();
    image.src=saved.image;
    await image.decode();
    await Promise.all(Object.entries(saved.photos||{}).map(([id,src])=>loadPhoto(id,src)));
    const fallback=saved.pattern ?? (saved.strands.some(s=>s.kind==='Chase')?'Chase':'Twinkle');
    for(const strand of saved.strands) {
      strand.pattern??=fallback;
      strand.rate??=1;
      if(strand.kind==='Twinkle')strand.kind='Stars';
      if(strand.kind==='Chase')strand.kind='Rainbow';
    }
    return {...saved,pattern:fallback,foliage:image};
  }
  async function loadTree(tree) {
    const saved=await decodeTree(tree);
    fir.clearRect(0,0,480,520);
    fir.drawImage(saved.foliage,0,0);
    ornaments=saved.items;
    strands=saved.strands;
    setPattern(saved.pattern);
    topper=saved.topper;
    changed=saved.changed??true;
    activeTree=saved.id;
    treeName.value=saved.name;
    history.length=clippings.length=0;
    undo.disabled=true;
    bend=velocity=0;
    updatePreview();
  }
  async function restoreTree() {
    const button=byId('tree');
    try {
      const collection=readTrees();
      const saved=collection.trees.find(t=>t.id===collection.active);
      if(!saved)return;
      button.disabled=true;
      await loadTree(saved);
    } catch {
      grow();
      updatePreview();
      byId('treeLabel').textContent='Couldn’t load a saved tree. Click to decorate!';
    } finally {
      button.disabled=false;
    }
  }
  function showTrees(message='Click a tree to open it and show it on the Christmas page. Choose Edit to work on it without changing the displayed tree.') {
    treeStatus.textContent=message;
    if(!treeDialog.open)treeDialog.showModal();
    const list=byId('treeList');
    list.replaceChildren();
    try {
      const collection=readTrees();
      for(const tree of collection.trees) {
        const row=document.createElement('article');
        const title=document.createElement('strong');
        title.textContent=tree.name+(tree.id===activeTree?' • Editing':'');
        const thumbnail=document.createElement('canvas');
        thumbnail.width=240;
        thumbnail.height=260;
        thumbnail.setAttribute('aria-label',tree.name+' preview');
        decodeTree(tree).then(saved=>{
          if(thumbnail.isConnected)draw(thumbnail,0,saved);
        }).catch(()=>{thumbnail.replaceWith('Preview unavailable');});
        const feature=document.createElement('button');
        feature.className='tree-feature';
        feature.disabled=tree.id===collection.active;
        feature.textContent=feature.disabled?'✓ On Christmas page':'Show on Christmas page';
        feature.onclick=()=>{
          try {
            const data=readTrees();
            data.active=tree.id;
            localStorage.setItem(saveKey,JSON.stringify(data));
            showTrees('“'+tree.name+'” will appear on the Christmas page.');
          } catch {treeStatus.textContent='Couldn’t save your choice. Check browser storage.';}
        };
        const edit=document.createElement('button');
        edit.textContent='Edit';
        const openTree=async(showOnPage)=>{
          try {
            if(activeTree!==tree.id) {
              if(activeTree||changed)saveTree();
              await loadTree(tree);
            }
            if(showOnPage) {
              const data=readTrees();
              data.active=tree.id;
              localStorage.setItem(saveKey,JSON.stringify(data));
            }
            treeDialog.close();
            hint.textContent='Editing '+tree.name+'. Changes save automatically.';
          } catch {treeStatus.textContent='Couldn’t switch trees. Check browser storage.';}
        };
        const rename=document.createElement('button');
        rename.textContent='Rename';
        rename.onclick=()=>{
          const input=document.createElement('input');
          input.setAttribute('aria-label','Rename tree');
          input.maxLength=40;
          input.value=tree.name;
          const save=document.createElement('button');
          save.textContent='Save name';
          save.onclick=()=>{
            if(!input.value.trim())return input.focus();
            try {
              const data=readTrees();
              const item=data.trees.find(t=>t.id===tree.id);
              item.name=input.value.trim();
              localStorage.setItem(saveKey,JSON.stringify(data));
              if(activeTree===item.id)treeName.value=item.name;
              showTrees('Tree renamed.');
            } catch {treeStatus.textContent='Couldn’t rename this tree.';}
          };
          const cancel=document.createElement('button');
          cancel.textContent='Cancel';
          cancel.onclick=()=>showTrees();
          input.onkeydown=e=>{
            if(e.key==='Enter')save.click();
          };
          row.replaceChildren(thumbnail,input,save,cancel);
          input.select();
        };
        const remove=document.createElement('button');
        remove.textContent='Delete';
        remove.onclick=()=>{
          if(remove.textContent==='Delete') {
            remove.textContent='Confirm';
            remove.onblur=()=>{remove.textContent='Delete';};
            return;
          }
          try {
            const data=readTrees();
            data.trees=data.trees.filter(t=>t.id!==tree.id);
            if(data.active===tree.id)data.active=data.trees[0]?.id||null;
            localStorage.setItem(saveKey,JSON.stringify(data));
            if(activeTree===tree.id)startTree();
            showTrees('Tree deleted.');
          } catch {treeStatus.textContent='Couldn’t delete this tree.';}
        };
        const actions=document.createElement('div');
        const duplicate=document.createElement('button');
        duplicate.textContent='Duplicate';
        duplicate.onclick=async()=>{
          try {
            if(activeTree||changed)saveTree();
            const data=readTrees();
            const copy=duplicateSaved(data.trees,tree.id);
            // Editing a copied ornament should leave the original shelf design alone.
            for(const item of [...copy.items,...copy.strands,copy.topper]) {
              if(item)delete item.designId;
            }
            localStorage.setItem(saveKey,JSON.stringify(data));
            await loadTree(copy);
            treeDialog.close();
            hint.textContent='Editing '+copy.name+'. The original is unchanged.';
          } catch {
            treeStatus.textContent='Couldn’t open a copy. Check browser storage or free up space.';
          }
        };
        actions.append(edit,rename,duplicate,remove);
        const preview=document.createElement('button');
        preview.className='saved-preview';
        preview.setAttribute('aria-label','Use '+tree.name);
        preview.append(thumbnail,title);
        preview.onclick=()=>openTree(true);
        edit.onclick=()=>openTree(false);
        row.append(preview,feature,actions);
        list.append(row);
      }
    } catch {treeStatus.textContent='Couldn’t read trees from browser storage.';}
  }
  function startTree() {
    activeTree=null;
    treeName.value='';
    grow();
    history.length=0;
    undo.disabled=true;
    updatePreview();
  }
  byId('treesOpen').onclick=()=>showTrees();
  byId('treesClose').onclick=()=>treeDialog.close();
  byId('treeUpdate').onclick=()=>{
    try {
      saveTree();
      showTrees('Saved “'+treeName.value+'”.');
    } catch {treeStatus.textContent='Couldn’t save. Check browser storage or free up space.';}
  };
  byId('treeNew').onclick=()=>{
    try {
      if(activeTree||changed)saveTree();
      startTree();
      treeDialog.close();
      hint.textContent='New tree. Your first decoration saves it automatically.';
    } catch {treeStatus.textContent='Couldn’t save your current tree. Check browser storage.';}
  };
  updatePreview();
  restoreTree();

  function remember() {
    history.push({image:fir.getImageData(0,0,480,520), changed,
      topper:topper && {...topper}, strands:strands.map(s=>({...s})),
      items:ornaments.filter(o=>!o.falling).map(o=>({...o}))});
    if(history.length>16) history.shift();
    undo.disabled=false;
  }
  undo.onclick=()=>{
    const state=history.pop();
    if(!state)return;
    fir.putImageData(state.image,0,0);
    clippings.length=0;
    ornaments=state.items;
    strands=state.strands;
    topper=state.topper;
    changed=state.changed;
    undo.disabled=!history.length;
    autoSaveTree();
  };
  byId('treeReset').onclick=()=>{
    remember();
    grow();
    select(tool);
    autoSaveTree();
  };

  function onBranch(x,y) {
    return x>=0 && y>=0 && x<480 && y<520 && fir.getImageData(x,y,1,1).data[3]>120;
  }
  function trimAngle(x,y) {
    if(y<110 && Math.abs(x-240)<45)return 0;
    return x<240?-Math.PI/2:Math.PI/2;
  }

  // A hedge trimmer cuts from the blade out to the silhouette, leaving short needles.
  function shear(x,y,k) {
    const angle=trimAngle(x,y);
    const nx=Math.sin(angle),ny=-Math.cos(angle);
    const width=21*k;
    const depth=angle===0?y:Math.min(x,480-x);
    if(depth<=0)return;
    const px=clamp(Math.floor(x),0,479),py=clamp(Math.floor(y),0,519);
    const strip=angle===0?fir.getImageData(px,0,1,py+1):
      fir.getImageData(nx<0?0:px,py,nx<0?px+1:480-px,1);
    if(!reducedMotion.matches && clippings.length<120) {
      for(let j=0;j<strip.data.length;j+=24) {
        if(strip.data[j+3]<120)continue;
        const t=j/4;
        clippings.push({
          x:angle===0?x:nx<0?t:x+t,y:angle===0?t:y,
          vx:nx*55+Math.random()*90-45,vy:-Math.random()*85,
          spin:Math.random()*16-8,age:0,
          color:'rgb('+strip.data.slice(j,j+3).join(',')+')'
        });
        if(clippings.length>=120)break;
      }
    }
    fir.translate(x,y);
    fir.rotate(angle);
    fir.globalCompositeOperation='destination-out';
    fir.beginPath();
    fir.moveTo(-width,-depth-2);
    fir.lineTo(-width,-3*k);
    for(let j=-21;j<21;j+=6) {
      fir.lineTo((j+3)*k,(2+Math.sin(j))*k);
      fir.lineTo((j+6)*k,-3*k);
    }
    fir.lineTo(width,-depth-2);
    fir.closePath();
    fir.fillStyle='#000';
    fir.fill();
  }

  function brush(x,y) {
    fir.save();
    if(tool==='Trim') {
      shear(x,y,size());
      fir.restore();
      return;
    }
    if(tool==='Grow'||tool==='Clean') {
      fir.beginPath();
      fir.arc(x,y,22*size(),0,2*Math.PI);
      fir.clip();
      fir.globalCompositeOperation=tool==='Grow'?'destination-over':'source-atop';
      fir.drawImage(originalFir,0,0);
      fir.restore();
      return;
    }
    const originX=x/size(), originY=y/size();
    fir.translate(x,y);
    fir.scale(size(),size());
    x=y=0;
    if(tool==='Maker') {
      fir.globalCompositeOperation='source-atop';
      dab(fir,templates.Maker,originX,originY);
    } else if(tool==='Flakes'||tool==='Stamp') {
      fir.globalCompositeOperation='source-atop';
      if(tool==='Stamp') {
        shape(fir,'M0 -22L6 -8L21 -6L10 5L13 20L0 13L-13 20L-10 5L-21 -6L-6 -8Z',paint.value);
      } else {
        fir.strokeStyle=paint.value;
        fir.lineWidth=2.5;
        fir.lineCap='round';
        for(let j=0;j<6;j++) {
          fir.stroke(new Path2D('M0 0V-20M-5 -15L0 -10L5 -15'));
          fir.rotate(Math.PI/3);
        }
      }
    } else if(tool==='Frost'||tool==='Glitter') {
      fir.globalCompositeOperation='source-atop';
      for(let i=0;i<12;i++) {
        const a=Math.random()*6.28,r=Math.random()*22;
        const px=x+r*Math.cos(a),py=y+r*Math.sin(a);
        if(tool==='Frost')oval(fir,px,py,5,4,'#f0fbffba');
        else {
          fir.fillStyle=i%3?paint.value:'#ffffff';
          fir.fillRect(px-2,py,5,1);
          fir.fillRect(px,py-2,1,5);
        }
      }
    } else {
      fir.globalCompositeOperation='source-atop';
      const mist=fir.createRadialGradient(x,y,0,x,y,29);
      mist.addColorStop(0,paint.value+'99');
      mist.addColorStop(1,paint.value+'00');
      fir.fillStyle=mist;
      fir.fillRect(x-29,y-29,58,58);
      for(let i=0;i<32;i++) {
        const angle=Math.random()*Math.PI*2, r=Math.random()*32;
        oval(fir,x+Math.cos(angle)*r,y+Math.sin(angle)*r,1,1,paint.value);
      }
    }
    fir.restore();
  }
  function checkBranches() {
    strands=strands.filter(s=>onBranch(s.x,s.y)&&onBranch(s.endX,s.endY));
    if(topper && !onBranch(topper.x,topper.y))topper=null;
    for(const o of ornaments) if(!onBranch(o.x,o.y))o.falling=true;
  }
  function point(e) {
    const box=art.getBoundingClientRect();
    const y=(e.clientY-box.top)*520/box.height;
    return {x:(e.clientX-box.left)*480/box.width-(460-y)*bend,y};
  }
  function distanceToItem(o,x,y) {
    const length=33*(o.size||1);
    return Math.hypot(x-o.x+length*Math.sin(o.angle),y-o.y-length*Math.cos(o.angle));
  }
  function nudge(amount) {
    if(!reducedMotion.matches)velocity=clamp(velocity+amount,-.74,.74);
  }
  byId('treeShake').onclick=()=>{
    nudge(velocity>0?-.72:.72);
    for(const o of ornaments) o.speed+=Math.random()*6-3;
  }
  art.onpointerdown=e=>{
    if(drag || e.button!==0)return;
    const {x,y}=point(e);
    const hit=findDecoration(x,y);
    if(hit) {
      openEditor(hit.object.kind,hit.object,hit.index);
      return;
    }
    select(tool);
    if(section!=='Tools' && onBranch(x,y))nudge(x<240?.17:-.17);
    art.setPointerCapture(e.pointerId);
    remember();
    drag={id:e.pointerId,x,y};
    if(isStrand(tool)) {
      if(!onBranch(x,y)) {
        hint.textContent='Start on a green branch.';
        drag=null;
        return;
      }
      drag.strand=drape(x,y);
      strands.push(drag.strand);
      return;
    }
    if(section==='Toppers') {
      placeTop(tool);
      drag=null;
      return;
    }
    if(tool==='Erase') {
      const item=ornaments.findLastIndex(o=>distanceToItem(o,x,y)<15*(o.size||1)+10*size());
      if(topper && Math.hypot(x-topper.x,y-Math.max(36*(topper.size||1),topper.y))<22*(topper.size||1)+14*size())topper=null;
      else if(item>=0)ornaments.splice(item,1);
      else {
        const index=strands.findLastIndex(s=>{
          const dx=s.endX-s.x, dy=s.endY-s.y;
          const sag=Math.min(42,Math.hypot(dx,dy)*.15);
          for(let i=0;i<=48;i++){
            const t=i/48;
            if(Math.hypot(x-s.x-dx*t,y-s.y-dy*t-4*sag*t*(1-t))<19*size())return true;
          }
          return false;
        });
        if(index>=0)strands.splice(index,1);
      }
      drag=null;
      autoSaveTree();
      return;
    }
    if(section==='Tools') {
      brush(x,y);
      checkBranches();
      changed=true;
      return;
    }
    const item=ornaments.findLast(o=>!o.falling &&
      distanceToItem(o,x,y)<23*(o.size||1));
    drag.item=item || {x,y,angle:0,speed:0,size:size(),kind:tool,color:paint.value,designId:templates[tool]?.id,parts:templates[tool]?.parts};
    if(!item)ornaments.push(drag.item);
    drag.offsetX=drag.item.x-x;
    drag.offsetY=drag.item.y-y;
  };
  art.onpointerleave=()=>{cursor=null;};
  art.onpointermove=e=>{
    if(e.pointerType!=='touch') {
      const {x,y}=point(e);
      cursor={x:x+(460-y)*bend,y};
    }
    if(!drag || drag.id!==e.pointerId)return;
    const {x,y}=point(e);
    const dx=x-drag.x, dy=y-drag.y;
    if(drag.item||drag.strand)nudge(clamp(dx*.004,-.05,.05));
    if(drag.strand) {
      if(Math.hypot(dx,dy)>6) Object.assign(drag.strand,{x:drag.x,y:drag.y,endX:x,endY:y});
      return;
    }
    if(drag.item) {
      const o=drag.item;
      o.x=x+drag.offsetX;
      o.y=y+drag.offsetY;
      o.speed=Math.max(-7,Math.min(7,o.speed+dx*.16));
    } else {
      const stamp=tool==='Stamp'||tool==='Flakes'||(tool==='Maker' && templates.Maker.mode==='Snowflake');
      if(stamp && Math.hypot(dx,dy)<48*size())return;
      const steps=stamp?Math.floor(Math.hypot(dx,dy)/(48*size())):Math.ceil(Math.hypot(dx,dy)/(5*size()));
      for(let i=1;i<=steps;i++)brush(drag.x+dx*i/steps,drag.y+dy*i/steps);
    }
    if(tool==='Trim')checkBranches();
    drag.x=x;
    drag.y=y;
  };
  function release() {
    if(!drag)return;
    if(tool==='Trim' && clippings.length)nudge(drag.x<240?.24:-.24);
    if(drag.strand) {
      const s=drag.strand;
      if(!onBranch(s.endX,s.endY)) {
        strands.pop();
        hint.textContent='Finish the strand on a branch so it stays up.';
      } else changed=true;
    }
    if(drag.item) {
      const o=drag.item;
      if(!onBranch(o.x,o.y)) {
        o.falling=true;
        hint.textContent='Aim for the green branches to hang a decoration.';
      } else {
        changed=true;
        if(Math.abs(o.speed)<1)o.speed=4;
      }
    }
    drag=null;
    autoSaveTree();
  }
  art.onlostpointercapture=release;
  art.onpointerup=release;
  art.onpointercancel=release;

  // One clock keeps the light phase and pendulum motion continuous across Done.
  let lastTime=performance.now(), previewVisible=true;
  new IntersectionObserver(([entry])=>{
    previewVisible=entry.isIntersecting;
  }).observe(preview);
  preview.onpointerenter=e=>{
    const box=preview.getBoundingClientRect();
    nudge(e.clientX<box.left+box.width/2?.45:-.45);
  };
  preview.onpointermove=e=>nudge(clamp(e.movementX*.006,-.09,.09));
  function animate(time) {
    requestAnimationFrame(animate);
    if(!modal.open && !previewVisible)return;
    const dt=clamp((time-lastTime)/1000,0,.04);
    lastTime=time;
    // Damped spring at the trunk. The pot stays fixed and the tip moves furthest.
    const breeze=modal.open || reducedMotion.matches?0:
      1.1*Math.sin(time*.0019)+.4*Math.sin(time*.0037);
    const acceleration=breeze-65*bend-4.8*velocity;
    velocity+=acceleration*dt;
    bend=clamp(bend+velocity*dt,-.09,.09);
    for(let i=clippings.length-1;i>=0;i--) {
      const chip=clippings[i];
      chip.age+=dt;
      chip.vy+=820*dt;
      chip.x+=chip.vx*dt;
      chip.y+=chip.vy*dt;
      if(chip.y>510 || chip.age>1.5)clippings.splice(i,1);
    }
    for(const o of ornaments) {
      if(o.falling) {
        o.vy=(o.vy||0)+1250*dt;
        o.y+=o.vy*dt;
        o.angle+=dt*3;
        continue;
      }
      // Damped pendulum, with the branch as the fixed pivot.
      const inertia=acceleration*(460-o.y)/33;
      o.speed+=(inertia*Math.cos(o.angle)-38*Math.sin(o.angle))*dt/(o.size||1);
      o.speed*=Math.exp(-2.1*dt);
      o.angle+=o.speed*dt;
    }
    ornaments=ornaments.filter(o=>!o.falling || o.y<570);
    const seconds=reducedMotion.matches?0:time/1000;
    draw(modal.open?art:preview,seconds);
    if(editor.open)renderEditor(seconds);
  }
  requestAnimationFrame(animate);
  byId('tree').onclick=()=>modal.showModal();
  byId('treeDone').onclick=()=>{
    release();
    try {
      if(activeTree||changed||treeName.value.trim())saveTree();

    } catch {
      hint.textContent='Couldn’t save. Allow site storage or free up space, then try Done again.';
      return;
    }
    modal.close();
  };
  modal.onclose=()=>{
    release();
    clippings.length=0;
    cursor=null;
    ornaments=ornaments.filter(o=>!o.falling);
    try {
      const displayId=readTrees().active;
      if(displayId && displayId!==activeTree) {
        restoreTree();
        return;
      }
    } catch { /* Keep the current preview if site storage is unavailable. */ }
    updatePreview();
  };
})();
