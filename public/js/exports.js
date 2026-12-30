function makePrintPages(){
    const l = currentLayout || makeLayout();
    const {wMm,hMm,marginMm,fontPt,lineSpacing,pages,alignment,color,family,linePx,fontPx} = l;
    els.printRoot.innerHTML = '';
    let dynamic = document.getElementById('dynamicPrintStyle');
    if(!dynamic){dynamic=document.createElement('style');dynamic.id='dynamicPrintStyle';document.head.appendChild(dynamic);}
    dynamic.textContent = `@media print{@page{size:${wMm}mm ${hMm}mm;margin:0}}`;
    pages.forEach((lines,pageIndex)=>{
      const page=document.createElement('div');
      page.className='print-page';
      page.style.width=`${wMm}mm`;page.style.height=`${hMm}mm`;
      applyPaperBackground(page,l,pageIndex);
      applyPaperTears(page,l,pageIndex);
      const body=document.createElement('div');
      body.className='print-body';
      body.style.left=`${marginMm}mm`;body.style.right=`${marginMm}mm`;body.style.top=`${marginMm}mm`;body.style.bottom=`${marginMm}mm`;
      body.style.fontFamily=`"${family}", Georgia, serif`;body.style.fontSize=`${fontPt}pt`;body.style.lineHeight=String(lineSpacing);body.style.textAlign=alignment;body.style.color=color;
      lines.forEach((line,lineIndex)=>{
        const div=document.createElement('div');div.className='print-line';div.style.height=`${linePx}px`;div.style.lineHeight=`${linePx}px`;
        appendInkText(div,line,l,pageIndex,lineIndex);body.appendChild(div);
      });
      page.appendChild(body);
      stamps.filter(stamp=>stamp.page===pageIndex).forEach(stamp=>page.appendChild(stampMarkup(stamp)));
      createTornEdgeDetail(page,l,pageIndex);
      els.printRoot.appendChild(page);
    });
  }
  async function waitForFont(){
    try{await document.fonts.load(`${Number(els.fontSize.value)*96/72}px "${fontFamily}"`);}catch(e){}
  }
  async function exportPdf(){
    await waitForFont();
    await parchmentImagePromise;
    paperCache.clear();
    renderPreview();makePrintPages();
    notify(els.paperStyle.value==='clean'?'In the print dialog, choose “Save as PDF”.':'In the print dialog, choose “Save as PDF” and enable “Background graphics” to include the paper texture.');
    setTimeout(()=>window.print(),120);
  }
  async function exportPng(){
    await Promise.all(stamps.filter(s=>s.type==='image').map(s=>s.image.decode().catch(()=>{})));
    await waitForFont();
    await parchmentImagePromise;
    paperCache.clear();
    renderPreview();
    const l = currentLayout || makeLayout();
    const scale = Math.min(2,15000/(l.hPx*l.pages.length));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(l.wPx*scale);
    canvas.height = Math.round(l.hPx*l.pages.length*scale);
    if(canvas.width*canvas.height > 120000000){notify('This document is too large for one PNG. Reduce the page count or font size.');return;}
    const ctx = canvas.getContext('2d');
    ctx.scale(scale,scale);
    ctx.font=`${l.fontPx}px "${l.family.replace(/"/g,'')}"`;
    l.pages.forEach((lines,pageIndex)=>{
      const yStart=pageIndex*l.hPx;
      const tears=paperTears.get(pageIndex)||{};
      const hasTears=Object.values(tears).some(value=>Number(value)>0);
      ctx.save();
      if(hasTears){
        const edge=makeTornPaperPoints(l.wPx,l.hPx,tears,pageIndex);
        ctx.beginPath();ctx.moveTo(edge[0].x,yStart+edge[0].y);
        edge.slice(1).forEach(point=>ctx.lineTo(point.x,yStart+point.y));
        ctx.closePath();ctx.clip();
      }
      const paper=makePaperTexture(l.wPx,l.hPx,l.paperStyle,l.textureStrength,pageIndex+1);
      if(paper)ctx.drawImage(paper,0,yStart,l.wPx,l.hPx);
      else{ctx.fillStyle='#ffffff';ctx.fillRect(0,yStart,l.wPx,l.hPx);}
      const pageTextWidth=l.wPx-l.marginPx*2;
      lines.forEach((line,lineIndex)=>{
        let x=l.marginPx;
        const measured=ctx.measureText(line).width;
        if(l.alignment==='center') x=l.wPx/2-measured/2;
        if(l.alignment==='right') x=l.wPx-l.marginPx-measured;
        drawInkLine(ctx,line,x,yStart+l.marginPx+lineIndex*l.linePx,l,(pageIndex+1)*100000+(lineIndex+1)*1000+41);
      });
      stamps.forEach(stamp=>drawStampCanvas(ctx,stamp,l,pageIndex));
      if(hasTears)drawTornPaperDetail(ctx,l.wPx,l.hPx,tears,pageIndex,yStart);
      ctx.restore();
    });
    canvas.toBlob(blob=>{
      if(!blob){notify('PNG export failed. Try fewer pages.');return;}
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='RuneWriter-document.png';document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      notify('PNG exported with the selected paper and ink effects.');
    },'image/png');
  }
