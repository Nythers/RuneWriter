function bindSmoothColorPicker(control,preview,commit){
    let frameId=0,pendingColor=control.value,committedColor=control.value,activePointerId=null;
    const cancelFrame=()=>{
      if(frameId){cancelAnimationFrame(frameId);frameId=0;}
    };
    const previewLatest=()=>{
      frameId=0;
      preview(pendingColor);
    };
    const queuePreview=()=>{
      pendingColor=control.value;
      if(!frameId)frameId=requestAnimationFrame(previewLatest);
    };
    const finish=()=>{
      const color=control.value;
      pendingColor=color;
      cancelFrame();
      preview(color);
      if(color!==committedColor){
        committedColor=color;
        commit(color);
      }
    };
    const cancel=()=>{
      cancelFrame();
      pendingColor=committedColor;
      if(control.value!==committedColor)control.value=committedColor;
      preview(committedColor);
    };
    control.addEventListener('input',queuePreview);
    control.addEventListener('change',finish);
    control.addEventListener('cancel',cancel);
    control.addEventListener('pointerdown',event=>{
      activePointerId=event.pointerId;
      try{control.setPointerCapture(event.pointerId);}catch(error){}
    });
    control.addEventListener('pointerup',event=>{
      if(activePointerId!==event.pointerId)return;
      activePointerId=null;
      finish();
    });
    control.addEventListener('pointercancel',event=>{
      if(activePointerId!==null&&event.pointerId!==activePointerId)return;
      activePointerId=null;
      cancel();
    });
    control.addEventListener('lostpointercapture',event=>{
      if(activePointerId===event.pointerId)activePointerId=null;
    });
  }
  function previewDocumentInkColor(color){
    const layout=currentLayout;
    const hasInkTreatment=!!layout&&layout.inkStyle!=='clean';
    const strength=layout?layout.inkStrength/100:0;
    const faded=layout&&layout.inkStyle==='faded';
    const blur=hasInkTreatment?(.24+.42*strength)*(faded?1.35:1):0;
    const shadow=hasInkTreatment
      ?`0 0 ${blur.toFixed(2)}px color-mix(in srgb, ${color} 53%, transparent), .12px .18px ${(blur*.6).toFixed(2)}px color-mix(in srgb, ${color} 27%, transparent)`
      :'none';
    els.previewPages.style.setProperty('--rw-preview-ink-color',color);
    els.previewPages.style.setProperty('--rw-preview-ink-shadow',shadow);
    els.previewPages.classList.add('ink-color-preview');
  }
  function previewStampInkColor(color){
    const stamp=stamps.find(item=>item.id===selectedStampId);
    if(!stamp||stamp.type==='image')return;
    const node=els.previewPages.querySelector('.seal-stamp[data-stamp-id="'+stamp.id+'"]');
    if(!node)return;
    if(stamp.material!=='wax'){
      node.style.color=color;
      return;
    }
    const light=shadeHex(color,34),deep=shadeHex(color,-34),dark=shadeHex(color,-52);
    node.style.color=dark;
    const surface=node.querySelector('.wax-surface');
    if(!surface)return;
    const fill=surface.querySelector('linearGradient');
    const fillStops=fill?fill.querySelectorAll('stop'):[];
    if(fillStops.length>=3){
      fillStops[0].setAttribute('stop-color',light);
      fillStops[1].setAttribute('stop-color',color);
      fillStops[2].setAttribute('stop-color',deep);
    }
    const bowl=surface.querySelector('radialGradient');
    const bowlStops=bowl?bowl.querySelectorAll('stop'):[];
    if(bowlStops.length>=3){
      bowlStops[0].setAttribute('stop-color',light);
      bowlStops[1].setAttribute('stop-color',deep);
      bowlStops[2].setAttribute('stop-color',dark);
    }
    const outline=surface.querySelector('path');
    if(outline)outline.setAttribute('stroke',deep);
  }
