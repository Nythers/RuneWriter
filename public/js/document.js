const mmToPx = mm => mm * 96 / 25.4;
  const sizes = {A4:[210,297],A5:[148,210],Letter:[215.9,279.4],Legal:[215.9,355.6]};

  function notify(message){
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2900);
  }
  function getSettings(){
    let [w,h] = sizes[els.paperSize.value];
    if(els.orientation.value === 'landscape') [w,h] = [h,w];
    return {wMm:w,hMm:h,wPx:mmToPx(w),hPx:mmToPx(h),marginMm:Number(els.margin.value),fontPt:Number(els.fontSize.value),lineSpacing:Number(els.lineHeight.value),alignment:els.alignment.value,color:els.textColor.value,family:fontFamily,paperStyle:els.paperStyle.value,inkStyle:els.inkStyle.value,textureStrength:Number(els.textureStrength.value),inkStrength:Number(els.inkStrength.value),lineWobble:Number(els.lineWobble.value)};
  }
  function wrapParagraph(text, ctx, maxWidth){
    if(text === '') return [''];
    const words = text.split(/\s+/);
    const lines = [];
    let line = '';
    for(const word of words){
      if(!line){
        if(ctx.measureText(word).width <= maxWidth){line = word; continue;}
        let part = '';
        for(const ch of word){
          if(part && ctx.measureText(part + ch).width > maxWidth){lines.push(part);part=ch;}else part+=ch;
        }
        line = part;
        continue;
      }
      const candidate = line + ' ' + word;
      if(ctx.measureText(candidate).width <= maxWidth){line = candidate;}
      else{
        lines.push(line);
        if(ctx.measureText(word).width <= maxWidth){line = word;}
        else{
          let part = '';
          for(const ch of word){
            if(part && ctx.measureText(part + ch).width > maxWidth){lines.push(part);part=ch;}else part+=ch;
          }
          line = part;
        }
      }
    }
    if(line) lines.push(line);
    return lines.length ? lines : [''];
  }
