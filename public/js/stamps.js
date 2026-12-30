function stampDimensions(stamp){
    const size=Number(stamp.size)||104;
    if(stamp.shape==='oval') return {w:size*1.22,h:size*.82};
    if(stamp.shape==='shield') return {w:size*.92,h:size*1.08};
    if(stamp.shape==='banner') return {w:size*1.28,h:size*.82};
    return {w:size,h:size};
  }
  function shadeHex(hex,amount){
    const raw=String(hex||'#8b2525').replace('#','');
    const full=raw.length===3?raw.split('').map(ch=>ch+ch).join(''):raw;
    const value=parseInt(full,16);if(!Number.isFinite(value))return hex||'#8b2525';
    const channels=[(value>>16)&255,(value>>8)&255,value&255].map(channel=>Math.max(0,Math.min(255,Math.round(amount>=0?channel+(255-channel)*amount/100:channel*(1+amount/100)))));
    return '#'+channels.map(channel=>channel.toString(16).padStart(2,'0')).join('');
  }
  function waxBlobPoints(phase,shape){
    if(shape==='shield'||shape==='banner'){
      const coords=shape==='shield'
        ? [[12,9],[88,9],[89,56],[84,70],[70,83],[50,94],[30,83],[16,70],[11,56]]
        : [[7,14],[93,14],[94,66],[100,83],[50,77],[0,83],[6,66]];
      return coords.map(([x,y],i)=>({x:x+Math.sin(i*2.7+phase)*.9,y:y+Math.cos(i*1.9+phase)*.8}));
    }
    return Array.from({length:56},(_,i)=>{
      const a=(i/56)*Math.PI*2;
      const irregular=1+.055*Math.sin(5*a+phase)+.032*Math.sin(9*a-phase*1.6)+.018*Math.cos(13*a+phase*.8)+.012*Math.sin(3*a+phase*2.1);
      if(shape==='square'){
        const sx=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.48);
        const sy=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.48);
        return {x:50+43*sx*irregular,y:50+43*sy*irregular};
      }
      return {x:50+43*Math.cos(a)*irregular,y:50+42*Math.sin(a)*irregular};
    });
  }
  function waxBlobPath(phase,shape){
    const points=waxBlobPoints(phase,shape);
    const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
    const first=mid(points[points.length-1],points[0]);
    let d=`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
    points.forEach((point,i)=>{
      const next=mid(point,points[(i+1)%points.length]);
      d+=` Q ${point.x.toFixed(2)} ${point.y.toFixed(2)} ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
    });
    return d+' Z';
  }
  function createWaxSurface(stamp){
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('class','wax-surface');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
    const add=(parent,name,attrs={})=>{
      const node=document.createElementNS(ns,name);
      Object.entries(attrs).forEach(([key,value])=>node.setAttribute(key,String(value)));
      parent.appendChild(node);return node;
    };
    const light=shadeHex(stamp.color,34),deep=shadeHex(stamp.color,-34),dark=shadeHex(stamp.color,-52);
    const phase=Number.isFinite(stamp.waxSeed)?stamp.waxSeed:(Number(stamp.id)||1)*.73,fillId=`rwWaxFill${stamp.id}`,bowlId=`rwWaxBowl${stamp.id}`;
    const defs=add(svg,'defs');
    const fill=add(defs,'linearGradient',{id:fillId,x1:'12%',y1:'8%',x2:'86%',y2:'94%'});
    add(fill,'stop',{offset:'0%','stop-color':light});
    add(fill,'stop',{offset:'43%','stop-color':stamp.color});
    add(fill,'stop',{offset:'100%','stop-color':deep});
    const bowl=add(defs,'radialGradient',{id:bowlId,cx:'34%',cy:'24%',r:'78%'});
    add(bowl,'stop',{offset:'0%','stop-color':light,'stop-opacity':'.16'});
    add(bowl,'stop',{offset:'60%','stop-color':deep,'stop-opacity':'.02'});
    add(bowl,'stop',{offset:'100%','stop-color':dark,'stop-opacity':'.42'});
    const path=waxBlobPath(phase,stamp.shape||'circle');
    add(svg,'path',{d:path,fill:`url(#${fillId})`,stroke:deep,'stroke-width':'1.1','stroke-linejoin':'round'});
    add(svg,'path',{d:path,fill:'none',stroke:'rgba(255,238,216,.55)','stroke-width':'1.3',transform:'translate(-.3 -.65)'});
    add(svg,'path',{d:path,fill:'none',stroke:'rgba(58,10,10,.20)','stroke-width':'1.8',transform:'translate(.45 1.0) scale(.985 .985)'});
    add(svg,'ellipse',{cx:'50',cy:'50',rx:'34',ry:'32',fill:`url(#${bowlId})`,stroke:'rgba(70,13,13,.20)','stroke-width':'.8'});
    add(svg,'ellipse',{cx:'50',cy:'49.1',rx:'33.5',ry:'31.5',fill:'none',stroke:'rgba(255,229,203,.32)','stroke-width':'.7'});
    const foldAngles=[.34,1.12,2.02,2.88,3.78,4.62,5.45];
    foldAngles.forEach((a,i)=>{
      const r1=42+Math.sin(a*3+phase)*1.4,r2=34+Math.cos(a*4+phase)*1.5;
      const x1=50+Math.cos(a)*r1,y1=50+Math.sin(a)*r1;
      const x2=50+Math.cos(a+.12)*r2,y2=50+Math.sin(a+.12)*r2;
      const cx=50+Math.cos(a+.06)*(r1+r2)*.5+Math.sin(phase+i)*2.2;
      const cy=50+Math.sin(a+.06)*(r1+r2)*.5+Math.cos(phase+i)*2.2;
      const d=`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      add(svg,'path',{d,fill:'none',stroke:'rgba(74,12,12,.24)','stroke-width':'1.35','stroke-linecap':'round'});
      add(svg,'path',{d,fill:'none',stroke:'rgba(255,228,204,.28)','stroke-width':'.7','stroke-linecap':'round',transform:'translate(-.65 -.75)'});
    });
    return svg;
  }
  function traceWaxBlob(ctx,w,h,phase,shape){
    const points=waxBlobPoints(phase,shape);
    const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
    const xy=p=>({x:(p.x-50)*w/100,y:(p.y-50)*h/100});
    const converted=points.map(xy),first=mid(converted[converted.length-1],converted[0]);
    ctx.beginPath();ctx.moveTo(first.x,first.y);
    converted.forEach((point,i)=>{
      const next=mid(point,converted[(i+1)%converted.length]);
      ctx.quadraticCurveTo(point.x,point.y,next.x,next.y);
    });
    ctx.closePath();
  }
  function drawWaxGlyph(ctx,text,x,y,maxWidth,stamp){
    const dark=shadeHex(stamp.color,-52),light=shadeHex(stamp.color,42);
    ctx.fillStyle=dark;ctx.fillText(text,x+1.2,y+1.45,maxWidth);
    ctx.fillStyle=light;ctx.fillText(text,x-.75,y-.8,maxWidth);
    ctx.fillStyle=dark;ctx.fillText(text,x,y,maxWidth);
  }
  function formatStampSubtext(stamp){
    const value=String(stamp.subtext||'');
    switch(stamp.subtextCase||'upper'){
      case 'original': return value;
      case 'lower': return value.toLowerCase();
      case 'title': return value.toLowerCase().replace(/(^|\\s)([^\\s])/g,(_,space,char)=>space+char.toUpperCase());
      default: return value.toUpperCase();
    }
  }
  async function prepareStampSubtextFont(){
    const family=els.stampSubtextFont.value;
    try{
      if(family==='RuneWriterElf') await ensureBuiltInFont('elf');
      else if(family==='RuneWriterHumblewood') await ensureBuiltInFont('humblewood');
      if(family!=='match'){
        const size=Math.max(8,Number(els.stampSize.value)*(Number(els.stampSubtextScale.value||7.5)/100));
        await document.fonts.load(`${size}px "${family}"`,els.stampSubtext.value||' ');
      }
      updateSelectedStampFromControls();
    }catch(error){
      console.error('RuneWriter secondary stamp font failed:',error);
      els.stampSubtextFont.value='match';
      updateSelectedStampFromControls();
      notify('Could not load that secondary font. The main lettering will be used instead.');
    }
  }
  async function prepareStampMainFont(){
    const family=els.stampFont.value;
    try{
      if(family==='RuneWriterElf') await ensureBuiltInFont('elf');
      else if(family==='RuneWriterHumblewood') await ensureBuiltInFont('humblewood');
      await document.fonts.load(`${Math.max(8,Number(els.stampSize.value)*(Number(els.stampTextScale.value||14)/100))}px "${family}"`,els.stampText.value||' ');
      if(els.stampFont.value===family)updateSelectedStampFromControls();
    }catch(error){
      console.error('RuneWriter main stamp font failed:',error);
      if(els.stampFont.value===family){
        els.stampFont.value='Georgia';
        updateSelectedStampFromControls();
        notify('Could not load that stamp font. Classic serif will be used instead.');
      }
    }
  }
  function stampSettingsFromControls(){
    return {
      material:els.stampMaterial.value,
      text:els.stampText.value.trim()||'APPROVED',
      subtext:els.stampSubtext.value.trim(),
      subtextFont:els.stampSubtextFont.value,
      subtextCase:els.stampSubtextCase.value,
      subtextScale:Number(els.stampSubtextScale.value),
      subtextTracking:Number(els.stampSubtextTracking.value),
      subtextOffset:Number(els.stampSubtextOffset.value),
      shape:els.stampShape.value,
      border:els.stampBorder.value,
      symbol:els.stampSymbol.value,
      font:els.stampFont.value,
      color:els.stampColor.value,
      size:Number(els.stampSize.value),
      textScale:Number(els.stampTextScale.value),
      tracking:Number(els.stampTracking.value),
      opacity:Number(els.stampOpacity.value),
      rotation:Number(els.stampRotation.value)
    };
  }
  function updateSelectedStampFromControls(){
    const stamp=stamps.find(x=>x.id===selectedStampId);
    if(!stamp||stamp.type==='image') return;
    Object.assign(stamp,stampSettingsFromControls());
    if(stamp.material==='wax'&&!Number.isFinite(stamp.waxSeed))stamp.waxSeed=Math.random()*1000000;
    renderPreview();
  }
  function loadStampControls(stamp){
    if(!stamp||stamp.type==='image') return;
    const defaults={material:'ink',subtext:'',subtextFont:'match',subtextCase:'upper',subtextScale:7.5,subtextTracking:1,subtextOffset:26,shape:'circle',border:'double',symbol:'✦',font:'Georgia',textScale:14,tracking:1.5};
    const values={...defaults,...stamp};
    els.stampMaterial.value=values.material||'ink';
    els.stampText.value=values.text||'';
    els.stampSubtext.value=values.subtext||'';
    els.stampSubtextFont.value=values.subtextFont||'match';
    els.stampSubtextCase.value=values.subtextCase||'upper';
    els.stampSubtextScale.value=String(values.subtextScale??7.5);
    els.stampSubtextTracking.value=String(values.subtextTracking??1);
    els.stampSubtextOffset.value=String(values.subtextOffset??26);
    els.stampShape.value=values.shape;
    els.stampBorder.value=values.border;
    els.stampSymbol.value=values.symbol;
    els.stampFont.value=values.font;
    els.stampColor.value=values.color||'#8b2525';
    els.stampSize.value=String(values.size||104);
    els.stampTextScale.value=String(values.textScale);
    els.stampTracking.value=String(values.tracking);
    els.stampOpacity.value=String(values.opacity||72);
    els.stampRotation.value=String(values.rotation||0);
  }
  const STAMP_PRESETS = {
    official:{text:'APPROVED',subtext:'OFFICIAL RECORD',shape:'circle',border:'double',symbol:'✦',font:'Georgia',color:'#8b2525',textScale:14,tracking:1.5},
    royal:{text:'ROYAL SEAL',subtext:'BY DECREE',shape:'shield',border:'ornate',symbol:'⚜',font:'Palatino Linotype',color:'#713b2c',textScale:13,tracking:2},
    arcane:{text:'ARCANE ORDER',subtext:'BOUND BY OATH',shape:'circle',border:'ornate',symbol:'✧',font:'Georgia',color:'#57406f',textScale:12,tracking:2.5},
    archive:{text:'ARCHIVED',subtext:'RECORDS OFFICE',shape:'square',border:'dashed',symbol:'❖',font:'Courier New',color:'#6e6252',textScale:13,tracking:1},
    guild:{text:'GUILD MARK',subtext:'CRAFT & COMMERCE',shape:'oval',border:'double',symbol:'⚒',font:'Trebuchet MS',color:'#315b50',textScale:12,tracking:2},
    wax:{material:'wax',text:'SEALED',subtext:'BY CANDLELIGHT',shape:'circle',border:'ornate',symbol:'✦',font:'Palatino Linotype',color:'#a8322b',textScale:15,tracking:1.5}
  };
  function applyStampPreset(key){
    const preset=STAMP_PRESETS[key];
    if(!preset) return;
    Object.entries(preset).forEach(([name,value])=>{
      const control=els['stamp'+name.charAt(0).toUpperCase()+name.slice(1)];
      if(control) control.value=String(value);
    });
    updateSelectedStampFromControls();
    if(!stamps.some(x=>x.id===selectedStampId)) renderPreview();
  }
  function stampMarkup(stamp){
    if(stamp.type==='image'){
      const img=document.createElement('img');img.className='image-stamp';img.src=stamp.src;img.alt='Placed stamp';img.dataset.stampId=String(stamp.id);
      img.style.width=`${stamp.size}px`;img.style.height=`${stamp.size}px`;img.style.left=`${stamp.x*100}%`;img.style.top=`${stamp.y*100}%`;img.style.transform=`translate(-50%,-50%) rotate(${stamp.rotation}deg)`;img.style.opacity=String(stamp.opacity/100);if(stamp.id===selectedStampId)img.style.outline='1px dashed #8b6b36';
      img.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();selectedStampId=stamp.id;const page=img.closest('.paper,.print-page');const rect=page.getBoundingClientRect();const move=ev=>{stamp.x=Math.max(.03,Math.min(.97,(ev.clientX-rect.left)/rect.width));stamp.y=Math.max(.03,Math.min(.97,(ev.clientY-rect.top)/rect.height));img.style.left=`${stamp.x*100}%`;img.style.top=`${stamp.y*100}%`;};const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up,{once:true});});return img;
    }
    const el=document.createElement('div');
    const dimensions=stampDimensions(stamp);
    const isWax=stamp.material==='wax';
    el.className='seal-stamp'+(isWax?' wax-seal':'');el.dataset.stampId=String(stamp.id);el.dataset.shape=stamp.shape||'circle';el.dataset.border=stamp.border||'double';
    el.style.width=`${dimensions.w}px`;el.style.height=`${dimensions.h}px`;
    el.style.left=`${stamp.x*100}%`;el.style.top=`${stamp.y*100}%`;
    el.style.transform=`translate(-50%,-50%) rotate(${stamp.rotation}deg)`;
    el.style.color=stamp.color;el.style.opacity=String(stamp.opacity/100);
    if(isWax){
      const imprint=shadeHex(stamp.color,-52);
      el.style.color=imprint;el.style.border='none';el.style.background='transparent';el.style.boxShadow='none';el.style.mixBlendMode='normal';
      el.style.overflow='visible';
      el.appendChild(createWaxSurface(stamp));
    }
    el.style.fontSize=`${stamp.size}px`;el.style.fontFamily=stamp.font||'Georgia';
    el.style.letterSpacing=`${Number(stamp.tracking)||0}px`;
    const symbol=document.createElement('span');symbol.className='stamp-symbol';symbol.textContent=stamp.symbol&&stamp.symbol!=='none'?stamp.symbol:'';
    const word=document.createElement('span');word.className='stamp-word';word.textContent=stamp.text;
    word.style.fontSize=`${Number(stamp.textScale||14)/100}em`;
    const subtext=document.createElement('span');subtext.className='stamp-subtext';subtext.textContent=formatStampSubtext(stamp);
    const subtextFont=stamp.subtextFont&&stamp.subtextFont!=='match'?stamp.subtextFont:(stamp.font||'Georgia');
    subtext.style.fontFamily=subtextFont;
    subtext.style.fontSize=`${Number(stamp.subtextScale??7.5)/100}em`;
    subtext.style.letterSpacing=`${Number(stamp.subtextTracking)||0}px`;
    subtext.style.bottom='auto';subtext.style.top=`calc(50% + ${Number(stamp.subtextOffset??26)}%)`;subtext.style.transform='translateY(-50%)';
    el.append(symbol,word,subtext);
    if(stamp.id===selectedStampId) el.style.outline='1px dashed #8b6b36';
    el.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();selectedStampId=stamp.id;loadStampControls(stamp);
      const page=el.closest('.paper,.print-page');const rect=page.getBoundingClientRect();
      const move=ev=>{const x=Math.max(.04,Math.min(.96,(ev.clientX-rect.left)/rect.width));const y=Math.max(.04,Math.min(.96,(ev.clientY-rect.top)/rect.height));stamp.x=x;stamp.y=y;el.style.left=`${x*100}%`;el.style.top=`${y*100}%`;};
      const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);el.style.outline='1px dashed #8b6b36';};
      window.addEventListener('pointermove',move);window.addEventListener('pointerup',up,{once:true});
    });
    return el;
  }
  function addStamp(){
    const settings=stampSettingsFromControls();
    const stamp={id:stampIdCounter++,type:'text',page:0,x:.82,y:.84,...settings,waxSeed:settings.material==='wax'?Math.random()*1000000:null};
    stamps.push(stamp);selectedStampId=stamp.id;renderPreview();notify('Seal added. Drag it on the page to position it.');
  }
  function traceStampShape(ctx,shape,w,h){
    ctx.beginPath();
    if(shape==='circle'){ctx.ellipse(0,0,w*.46,h*.46,0,0,Math.PI*2);return;}
    if(shape==='oval'){ctx.ellipse(0,0,w*.46,h*.40,0,0,Math.PI*2);return;}
    if(shape==='square'){ctx.rect(-w*.43,-h*.43,w*.86,h*.86);return;}
    if(shape==='shield'){
      ctx.moveTo(-w*.40,-h*.39);ctx.lineTo(w*.40,-h*.39);ctx.lineTo(w*.40,h*.12);
      ctx.quadraticCurveTo(w*.34,h*.33,0,h*.46);ctx.quadraticCurveTo(-w*.34,h*.33,-w*.40,h*.12);ctx.closePath();return;
    }
    ctx.moveTo(-w*.46,-h*.34);ctx.lineTo(w*.46,-h*.34);ctx.lineTo(w*.46,h*.24);
    ctx.lineTo(w*.56,h*.43);ctx.lineTo(0,h*.33);ctx.lineTo(-w*.56,h*.43);ctx.lineTo(-w*.46,h*.24);ctx.closePath();
  }
  function stampTextLines(ctx,text,maxWidth,maxLines){
    const words=String(text||'').toUpperCase().split(/\s+/).filter(Boolean);
    const lines=[];let line='';
    words.forEach(word=>{
      const candidate=line?line+' '+word:word;
      if(line&&ctx.measureText(candidate).width>maxWidth&&lines.length<maxLines-1){lines.push(line);line=word;}
      else line=candidate;
    });
    if(line) lines.push(line);
    return lines.slice(0,maxLines);
  }
  function drawStampCanvas(ctx,stamp,l,pageIndex){
    if(stamp.page!==pageIndex)return;
    if(stamp.type==='image'){const im=stamp.image;if(im&&im.complete&&im.naturalWidth){const x=stamp.x*l.wPx,y=stamp.y*l.hPx;ctx.save();ctx.translate(x,y);ctx.rotate(stamp.rotation*Math.PI/180);ctx.globalAlpha=stamp.opacity/100;ctx.drawImage(im,-stamp.size/2,-stamp.size/2,stamp.size,stamp.size);ctx.restore();}return;}
    const dimensions=stampDimensions(stamp),w=dimensions.w,h=dimensions.h;
    const x=stamp.x*l.wPx,y=stamp.y*l.hPx,isWax=stamp.material==='wax';
    ctx.save();ctx.translate(x,y);ctx.rotate(stamp.rotation*Math.PI/180);ctx.globalAlpha=stamp.opacity/100;ctx.strokeStyle=stamp.color;ctx.fillStyle=stamp.color;ctx.lineWidth=Math.max(1.5,stamp.size*.022);
    if(isWax){
      const light=shadeHex(stamp.color,36),deep=shadeHex(stamp.color,-34),phase=Number.isFinite(stamp.waxSeed)?stamp.waxSeed:(Number(stamp.id)||1)*.73;
      const waxGradient=ctx.createLinearGradient(-w*.38,-h*.44,w*.40,h*.46);
      waxGradient.addColorStop(0,light);waxGradient.addColorStop(.43,stamp.color);waxGradient.addColorStop(1,deep);
      ctx.shadowColor='rgba(35,10,8,.42)';ctx.shadowBlur=stamp.size*.085;ctx.shadowOffsetY=stamp.size*.045;
      traceWaxBlob(ctx,w,h,phase,stamp.shape||'circle');ctx.fillStyle=waxGradient;ctx.strokeStyle=deep;ctx.lineWidth=Math.max(2,stamp.size*.026);ctx.fill();ctx.stroke();
      ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
      ctx.save();
      const bowl=ctx.createRadialGradient(-w*.10,-h*.12,stamp.size*.025,0,0,stamp.size*.47);
      bowl.addColorStop(0,'rgba(70,10,12,.24)');bowl.addColorStop(.62,'rgba(70,10,12,.08)');bowl.addColorStop(1,'rgba(255,230,208,.20)');
      ctx.fillStyle=bowl;ctx.strokeStyle='rgba(62,10,10,.28)';ctx.lineWidth=Math.max(1,stamp.size*.009);
      ctx.beginPath();ctx.ellipse(0,0,w*.335,h*.315,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle='rgba(255,230,208,.34)';ctx.lineWidth=Math.max(1,stamp.size*.008);
      ctx.beginPath();ctx.ellipse(-w*.004,-h*.009,w*.328,h*.307,0,0,Math.PI*2);ctx.stroke();
      const folds=[.34,1.12,2.02,2.88,3.78,4.62,5.45];
      folds.forEach((a,i)=>{
        const r1=stamp.size*.43+Math.sin(a*3+phase)*stamp.size*.014,r2=stamp.size*.34+Math.cos(a*4+phase)*stamp.size*.014;
        const x1=Math.cos(a)*r1,y1=Math.sin(a)*r1,x2=Math.cos(a+.12)*r2,y2=Math.sin(a+.12)*r2;
        const cx=Math.cos(a+.06)*(r1+r2)*.5+Math.sin(phase+i)*stamp.size*.022;
        const cy=Math.sin(a+.06)*(r1+r2)*.5+Math.cos(phase+i)*stamp.size*.022;
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.quadraticCurveTo(cx,cy,x2,y2);
        ctx.strokeStyle='rgba(68,9,10,.26)';ctx.lineWidth=Math.max(.8,stamp.size*.012);ctx.stroke();
        ctx.translate(-.5,-.6);ctx.strokeStyle='rgba(255,229,205,.32)';ctx.lineWidth=Math.max(.5,stamp.size*.006);ctx.stroke();ctx.translate(.5,.6);
      });
      ctx.restore();
      ctx.fillStyle=shadeHex(stamp.color,-52);ctx.strokeStyle=shadeHex(stamp.color,-52);
    }else{
      if(stamp.border==='dashed')ctx.setLineDash([stamp.size*.07,stamp.size*.045]);
      else if(stamp.border==='dotted')ctx.setLineDash([stamp.size*.018,stamp.size*.055]);
      traceStampShape(ctx,stamp.shape||'circle',w,h);ctx.stroke();
      if(stamp.border==='double'||stamp.border==='ornate'){
        ctx.setLineDash([]);ctx.lineWidth=Math.max(1,stamp.size*.012);
        ctx.save();ctx.scale(.86,.86);traceStampShape(ctx,stamp.shape||'circle',w,h);ctx.stroke();ctx.restore();
        if(stamp.border==='ornate'){
          ctx.beginPath();ctx.arc(0,-h*.39,stamp.size*.025,0,Math.PI*2);ctx.arc(0,h*.39,stamp.size*.025,0,Math.PI*2);ctx.fill();
        }
      }
      ctx.fillStyle=stamp.color;ctx.strokeStyle=stamp.color;
    }
    ctx.setLineDash([]);
    const font=stamp.font||'Georgia';
    const mainSize=Math.max(8,stamp.size*(Number(stamp.textScale||14)/100));
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${mainSize}px "${font}"`;
    if('letterSpacing' in ctx)ctx.letterSpacing=`${Number(stamp.tracking)||0}px`;
    const lines=stampTextLines(ctx,stamp.text,w*.62,3),lineH=mainSize*1.08;
    const centerY=stamp.subtext? -h*.025 : 0;
    lines.forEach((line,index)=>{
      const y=centerY+(index-(lines.length-1)/2)*lineH;
      if(isWax)drawWaxGlyph(ctx,line,0,y,w*.68,stamp);else ctx.fillText(line,0,y,w*.68);
    });
    ctx.font=`bold ${Math.max(7,stamp.size*.075)}px "${font}"`;
    if(stamp.subtext){
      const sub= formatStampSubtext(stamp);
      const subFont=stamp.subtextFont&&stamp.subtextFont!=='match'?stamp.subtextFont:font;
      const subSize=Math.max(5,stamp.size*(Number(stamp.subtextScale??7.5)/100));
      ctx.font=`bold ${subSize}px "${subFont}"`;
      if('letterSpacing' in ctx)ctx.letterSpacing=`${Number(stamp.subtextTracking)||0}px`;
      const subY=h*(Number(stamp.subtextOffset??26)/100);
      if(isWax)drawWaxGlyph(ctx,sub,0,subY,w*.78,stamp);else ctx.fillText(sub,0,subY,w*.78);
      if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    }
    if(stamp.symbol&&stamp.symbol!=='none'){
      ctx.font=`${Math.max(10,stamp.size*.16)}px Georgia,serif`;
      if(isWax)drawWaxGlyph(ctx,stamp.symbol,0,-h*.285,w*.30,stamp);else ctx.fillText(stamp.symbol,0,-h*.285,w*.30);
    }
    ctx.restore();
  }
