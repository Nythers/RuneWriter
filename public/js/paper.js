function seeded(seed){
    let x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }
  function makePaperTexture(width,height,style,strength,seed=0){
    if(style==='clean') return null;
    const key=`${Math.round(width)}x${Math.round(height)}:${style}:${strength}:${seed}`;
    if(paperCache.has(key)) return paperCache.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(width));canvas.height=Math.max(1,Math.round(height));
    const ctx=canvas.getContext('2d');
    const antique=style==='antique';
    const amount=Math.max(0,Math.min(1,strength/100));
    // Aged parchment is now based on a real, detailed paper photograph rather than
    // only a few faint procedural gradients. The same canvas is used by preview,
    // print/PDF and PNG export, so the appearance stays consistent.
    ctx.fillStyle=antique?'#b98f58':'#e5d2aa';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if(parchmentReady){
      ctx.save();
      ctx.globalAlpha=antique?(0.68+amount*0.32):(0.30+amount*0.58);
      ctx.drawImage(parchmentImage,0,0,canvas.width,canvas.height);
      ctx.restore();
    }else{
      const fallback=ctx.createRadialGradient(canvas.width*.48,canvas.height*.42,Math.min(width,height)*.08,canvas.width*.5,canvas.height*.5,Math.max(width,height)*.78);
      fallback.addColorStop(0,'#f1dfb9');fallback.addColorStop(.72,'#d5b77f');fallback.addColorStop(1,'#80552e');
      ctx.fillStyle=fallback;ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    // Antique stock receives a stronger warm edge burn; the center remains readable.
    if(antique){
      const edge=ctx.createRadialGradient(canvas.width*.5,canvas.height*.5,Math.min(width,height)*.25,canvas.width*.5,canvas.height*.5,Math.max(width,height)*.77);
      edge.addColorStop(0,'rgba(72,39,16,0)');
      edge.addColorStop(.72,`rgba(91,48,19,${.04+amount*.07})`);
      edge.addColorStop(1,`rgba(55,28,12,${.18+amount*.20})`);
      ctx.fillStyle=edge;ctx.fillRect(0,0,canvas.width,canvas.height);
    }else{
      // Slight ivory wash creates a lighter, less heavily distressed parchment option.
      ctx.fillStyle=`rgba(246,231,199,${.05+(1-amount)*.18})`;
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    // Fine paper flecks keep the texture tactile at normal page scale.
    const flecks=Math.round(canvas.width*canvas.height*(antique?.000035:.000022)*amount);
    for(let i=0;i<flecks;i++){
      const x=seeded(seed*131+i*3+5)*canvas.width;
      const y=seeded(seed*137+i*5+6)*canvas.height;
      const a=(.025+seeded(seed*149+i*9+7)*.065)*amount;
      ctx.fillStyle=seeded(seed*157+i*17+8)>.48?`rgba(78,48,23,${a})`:`rgba(255,248,224,${a})`;
      ctx.fillRect(x,y,1+seeded(seed*163+i)*1.4,1+seeded(seed*167+i)*1.4);
    }
    paperCache.set(key,canvas);
    if(paperCache.size>24) paperCache.delete(paperCache.keys().next().value);
    return canvas;
  }
  function applyPaperBackground(element,layout,pageIndex){
    const texture=makePaperTexture(layout.wPx,layout.hPx,layout.paperStyle,layout.textureStrength,pageIndex+1);
    if(texture){element.style.backgroundColor=layout.paperStyle==='antique'?'#d3b98b':'#ebdcbc';element.style.backgroundImage=`url("${texture.toDataURL('image/png')}")`;}
    else{element.style.backgroundColor='#ffffff';element.style.backgroundImage='none';}
  }
  function colorWithVariation(hex,variation){
    const value=hex.replace('#','');
    const rgb=[0,2,4].map(i=>parseInt(value.slice(i,i+2),16));
    const factor=1+variation;
    return `rgb(${rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*factor)))).join(',')})`;
  }
  // Deterministic per-line wobble: every output format uses the same wave pattern.
  function handwritingOffset(index,count,layout,seed){
    const amount=(layout.lineWobble||0)/100;
    if(amount<=0) return {y:0,angle:0};
    const t=count>1?index/(count-1):0;
    const phase=seeded(seed+301)*Math.PI*2;
    const cycles=0.85+seeded(seed+302)*1.15;
    const wave=Math.sin(t*Math.PI*2*cycles+phase);
    const secondary=Math.sin(t*Math.PI*2*(cycles*1.83)+phase*1.61);
    const amplitude=layout.fontPx*0.14*amount;
    const local=(seeded(seed+index*17+303)-0.5)*layout.fontPx*0.035*amount;
    const y=wave*amplitude+secondary*amplitude*0.18+local;
    const angle=(Math.cos(t*Math.PI*2*cycles+phase)*0.9+(seeded(seed+index*19+304)-0.5)*1.1)*amount;
    return {y,angle};
  }
  function appendInkText(element,text,layout,pageIndex,lineIndex,forceSpans=false){
    element.textContent='';
    const chars=[...(text||'\u00a0')];
    const needsSpans=forceSpans||layout.inkStyle!=='clean'||layout.lineWobble>0;
    if(!needsSpans){element.textContent=text||'\u00a0';return;}
    const strength=layout.inkStrength/100;
    const lineSeed=(pageIndex+1)*100000+(lineIndex+1)*1000+41;
    chars.forEach((ch,index)=>{
      const r=seeded(lineSeed+index*13+1);
      const span=document.createElement('span');span.className='ink-char';span.textContent=ch;
      const faded=layout.inkStyle==='faded';
      const hasInkTreatment=layout.inkStyle!=='clean';
      const opacity=hasInkTreatment?(faded?(.54+r*.25*strength):(.91+r*.09*strength)):1;
      const variation=hasInkTreatment?(r-.5)*(.13*strength):0;
      const inkRotate=hasInkTreatment?(seeded(lineSeed+index*23+8)-.5)*(.42*strength):0;
      const inkRise=hasInkTreatment?(seeded(lineSeed+index*333+3)-.5)*(.55*strength):0;
      const wobble=handwritingOffset(index,chars.length,layout,lineSeed);
      span.style.opacity=String(opacity);
      span.style.color=colorWithVariation(layout.color,variation);
      span.style.transform=`translateY(${(inkRise+wobble.y).toFixed(2)}px) rotate(${(inkRotate+wobble.angle).toFixed(3)}deg)`;
      if(hasInkTreatment){
        const blur=(.24+.42*strength)*(faded?1.35:1);
        span.style.textShadow=`0 0 ${blur.toFixed(2)}px ${layout.color}88, .12px .18px ${(blur*.6).toFixed(2)}px ${layout.color}44`;
      }
      element.appendChild(span);
    });
  }
  function drawInkLine(ctx,text,x,y,layout,seed){
    const strength=layout.inkStrength/100;
    const hasInkTreatment=layout.inkStyle!=='clean';
    ctx.save();ctx.textBaseline='top';ctx.textAlign='left';ctx.font=`${layout.fontPx}px "${layout.family.replace(/"/g,'')}"`;
    if(!hasInkTreatment&&!(layout.lineWobble>0)){ctx.fillStyle=layout.color;ctx.fillText(text,x,y);ctx.restore();return;}
    const chars=[...text];let cursor=x;
    chars.forEach((ch,index)=>{
      const r=seeded(seed+index*13+1);
      const width=ctx.measureText(ch).width;
      const wobble=handwritingOffset(index,chars.length,layout,seed);
      if(ch===' '){cursor+=width;return;}
      const faded=layout.inkStyle==='faded';
      const opacity=hasInkTreatment?(faded?.55+r*.23*strength:.9+r*.1*strength):1;
      const inkJitter=hasInkTreatment?(seeded(seed+index*19+4)-.5)*.7*strength:0;
      const inkAngle=hasInkTreatment?(seeded(seed+index*23+8)-.5)*.009*strength:0;
      ctx.save();ctx.translate(cursor+width/2,y+inkJitter+wobble.y);ctx.rotate(inkAngle+wobble.angle*Math.PI/180);ctx.globalAlpha=opacity;
      if(hasInkTreatment){
        ctx.shadowColor=layout.color;ctx.shadowBlur=(faded?1.1:.55)*strength;
        ctx.fillStyle=colorWithVariation(layout.color,(r-.5)*.12*strength);
      }else{
        ctx.shadowBlur=0;ctx.fillStyle=layout.color;
      }
      ctx.textAlign='center';ctx.fillText(ch,0,0);
      if(hasInkTreatment){ctx.shadowBlur=0;ctx.globalAlpha=opacity*.22;ctx.fillText(ch,.12,.12);}
      ctx.restore();cursor+=width;
    });
    ctx.restore();
  }
  function makeLayout(){
    const s = getSettings();
    const fontPx = s.fontPt * 96 / 72;
    const linePx = fontPx * s.lineSpacing;
    const marginPx = mmToPx(s.marginMm);
    const contentWidth = Math.max(20,s.wPx - marginPx*2);
    const contentHeight = Math.max(linePx,s.hPx - marginPx*2);
    const linesPerPage = Math.max(1,Math.floor(contentHeight / linePx));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = `${fontPx}px "${s.family.replace(/"/g,'')}"`;
    const logical = els.textInput.value.replace(/\r\n?/g,'\n').split('\n');
    let allLines = [];
    for(const p of logical) allLines.push(...wrapParagraph(p,ctx,contentWidth));
    if(allLines.length === 0) allLines = [''];
    const pages = [];
    for(let i=0;i<allLines.length;i+=linesPerPage) pages.push(allLines.slice(i,i+linesPerPage));
    if(!pages.length) pages.push(['']);
    return {...s,fontPx,linePx,marginPx,contentWidth,contentHeight,linesPerPage,pages};
  }


  // Build a jagged paper silhouette. The geometry is shared by preview, print and PNG.
  function makeTornPaperPoints(width,height,tears={},pageIndex=0){
    const w=Math.max(1,width),h=Math.max(1,height);
    const step=Math.max(9,Math.min(18,Math.min(w,h)/58));
    const offsets={top:11,right:23,bottom:37,left:53};
    const depthAt=(edge,t,index)=>{
      const depth=Number(tears[edge]||0);
      if(depth<=0)return 0;
      const segment=Math.round(t*(edge==='top'||edge==='bottom'?w:h)/step);
      const random=seeded((pageIndex+1)*100003+offsets[edge]*701+segment*19+index*3);
      const tooth=index%2===0?.36:1;
      return 1.5+depth*(.20+random*.52+tooth*.22);
    };
    const points=[];
    let n=0;
    for(let x=0;x<w;x+=step){points.push({x,y:depthAt('top',x/w,n++)});}
    points.push({x:w,y:depthAt('top',1,n++)});
    for(let y=step;y<h;y+=step){points.push({x:w-depthAt('right',y/h,n++),y});}
    points.push({x:w-depthAt('right',1,n++),y:h});
    for(let x=w-step;x>0;x-=step){points.push({x,y:h-depthAt('bottom',x/w,n++)});}
    points.push({x:0,y:h-depthAt('bottom',0,n++)});
    for(let y=h-step;y>0;y-=step){points.push({x:depthAt('left',y/h,n++),y});}
    return points;
  }
  function makeTornPaperClipPath(width,height,tears,pageIndex=0){
    const points=makeTornPaperPoints(width,height,tears,pageIndex);
    return 'polygon('+points.map(p=>((p.x/width)*100).toFixed(3)+'% '+((p.y/height)*100).toFixed(3)+'%').join(',')+')';
  }
  function applyPaperTears(element,layout,pageIndex,overrideTears=null){
    const tears=overrideTears||paperTears.get(pageIndex)||{};
    const active=Object.values(tears).some(value=>Number(value)>0);
    if(!active){
      element.style.removeProperty('clip-path');
      element.style.removeProperty('-webkit-clip-path');
      element.classList.remove('has-tears');
      return;
    }
    const clip=makeTornPaperClipPath(layout.wPx,layout.hPx,tears,pageIndex);
    element.style.clipPath=clip;
    element.style.webkitClipPath=clip;
    element.classList.add('has-tears');
  }
  function bindPaperTearing(paper,pageIndex,layout){
    paper.addEventListener('pointerdown',event=>{
      if(!tearMode||event.button!==0||event.target.closest('.seal-stamp,.image-stamp'))return;
      const rect=paper.getBoundingClientRect();
      const x=event.clientX-rect.left,y=event.clientY-rect.top;
      const distances={top:y,right:rect.width-x,bottom:rect.height-y,left:x};
      const edge=Object.keys(distances).sort((a,b)=>distances[a]-distances[b])[0];
      const edgeZone=Math.min(52,Math.min(rect.width,rect.height)*.045);
      if(distances[edge]>edgeZone){
        notify('Start near a page edge, then drag inward to tear it.');
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const startX=event.clientX,startY=event.clientY;
      const previous={...(paperTears.get(pageIndex)||{})};
      const maxDepth=Math.min(rect.width,rect.height)*.07;
      let depth=Math.max(Number(previous[edge]||0),16);
      try{paper.setPointerCapture(event.pointerId);}catch(error){}
      const update=moveEvent=>{
        const dx=moveEvent.clientX-startX,dy=moveEvent.clientY-startY;
        const inward=edge==='top'?dy:edge==='bottom'?-dy:edge==='left'?dx:-dx;
        depth=Math.max(Number(previous[edge]||0),Math.min(maxDepth,16+Math.max(0,inward)*.82));
        applyPaperTears(paper,layout,pageIndex,{...previous,[edge]:depth});
      };
      const cleanup=()=>{
        paper.removeEventListener('pointermove',onMove);
        paper.removeEventListener('pointerup',onUp);
        paper.removeEventListener('pointercancel',onCancel);
      };
      const onMove=moveEvent=>{if(moveEvent.pointerId===event.pointerId)update(moveEvent);};
      const onUp=upEvent=>{
        if(upEvent.pointerId!==event.pointerId)return;
        update(upEvent);
        cleanup();
        paperTears.set(pageIndex,{...previous,[edge]:Math.round(depth)});
        renderPreview();
        notify('The '+edge+' edge has been torn. Tear another edge or finish.');
      };
      const onCancel=cancelEvent=>{
        if(cancelEvent.pointerId!==event.pointerId)return;
        cleanup();
        applyPaperTears(paper,layout,pageIndex,previous);
      };
      paper.addEventListener('pointermove',onMove);
      paper.addEventListener('pointerup',onUp);
      paper.addEventListener('pointercancel',onCancel);
    });
  }
