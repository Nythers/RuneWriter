els.builtInFont.addEventListener('change',()=>useBuiltInFont(els.builtInFont.value));
  els.chooseFont.addEventListener('click',()=>els.fontFile.click());
  els.fontFile.addEventListener('change',e=>loadFont(e.target.files[0]));
  ['dragenter','dragover'].forEach(name=>els.dropZone.addEventListener(name,e=>{e.preventDefault();els.dropZone.classList.add('drag');}));
  ['dragleave','drop'].forEach(name=>els.dropZone.addEventListener(name,e=>{e.preventDefault();els.dropZone.classList.remove('drag');}));
  els.dropZone.addEventListener('drop',e=>loadFont(e.dataTransfer.files[0]));
  [els.textInput,els.paperSize,els.orientation,els.fontSize,els.lineHeight,els.margin,els.alignment,els.paperStyle,els.inkStyle,els.textureStrength,els.inkStrength,els.lineWobble].forEach(el=>el.addEventListener('input',renderPreview));
  bindSmoothColorPicker(els.textColor,previewDocumentInkColor,()=>renderPreview());
  bindSmoothColorPicker(els.stampColor,previewStampInkColor,()=>updateSelectedStampFromControls());
  els.writeSpeed.addEventListener('input',()=>{els.writeSpeedOut.textContent=`${els.writeSpeed.value} chars/s`;});
  els.addStampBtn.addEventListener('click',addStamp);
  els.tearPaperBtn.addEventListener('click',()=>{
    tearMode=!tearMode;
    els.previewPages.classList.toggle('tear-mode',tearMode);
    els.tearPaperBtn.textContent=tearMode?'Finish tearing':'Tear paper';
    els.tearPaperBtn.setAttribute('aria-pressed',String(tearMode));
    notify(tearMode?'Drag inward from any page edge. A short drag makes a small tear; a longer drag makes a deeper one.':'Tear mode finished.');
  });
  els.restorePaperBtn.addEventListener('click',()=>{
    if(!paperTears.size)return;
    paperTears.clear();
    renderPreview();
    notify('All torn edges have been restored.');
  });
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&tearMode){
      tearMode=false;
      els.previewPages.classList.remove('tear-mode');
      els.tearPaperBtn.textContent='Tear paper';
      els.tearPaperBtn.setAttribute('aria-pressed','false');
      notify('Tear mode finished.');
    }
  });
  els.randomizeWaxBtn.addEventListener('click',()=>{
    const stamp=stamps.find(item=>item.id===selectedStampId);
    if(!stamp||stamp.type==='image'){
      notify('Select a text wax seal on the page first.');return;
    }
    if(stamp.material!=='wax'){
      notify('Change the selected seal material to Candle wax first.');return;
    }
    stamp.waxSeed=Math.random()*1000000;
    renderPreview();
    notify('Wax variation randomized. Click again to try another.');
  });
  els.stampPreset.addEventListener('change',()=>{if(els.stampPreset.value!=='custom')applyStampPreset(els.stampPreset.value);});
  els.stampImage.addEventListener('change',()=>{const file=els.stampImage.files&&els.stampImage.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{const stamp={id:stampIdCounter++,type:'image',src:String(reader.result),image:new Image(),page:0,x:.82,y:.84,size:Number(els.stampSize.value)*1.35,opacity:Number(els.stampOpacity.value),rotation:Number(els.stampRotation.value)};stamp.image.src=stamp.src;stamps.push(stamp);selectedStampId=stamp.id;renderPreview();notify('Image stamp added. Drag it onto the paper to position it.');};reader.readAsDataURL(file);els.stampImage.value='';});
  els.removeStampBtn.addEventListener('click',()=>{if(selectedStampId===null){notify('Select a stamp on the page first.');return;}stamps=stamps.filter(s=>s.id!==selectedStampId);selectedStampId=null;renderPreview();notify('Stamp removed.');});
  [els.stampMaterial,els.stampText,els.stampSubtext,els.stampSubtextCase,els.stampSubtextScale,els.stampSubtextTracking,els.stampSubtextOffset,els.stampShape,els.stampBorder,els.stampSymbol,els.stampFont,els.stampSize,els.stampTextScale,els.stampTracking,els.stampOpacity,els.stampRotation].forEach(el=>el.addEventListener('input',updateSelectedStampFromControls));
  els.stampSubtextFont.addEventListener('change',prepareStampSubtextFont);
  [els.stampMaterial,els.stampSubtextCase,els.stampShape,els.stampBorder,els.stampSymbol].forEach(el=>el.addEventListener('change',updateSelectedStampFromControls));
  els.stampFont.addEventListener('change',prepareStampMainFont);
  els.writeBtn.addEventListener('click',toggleQuillWriting);
  els.restartWriteBtn.addEventListener('click',()=>beginQuillWriting(true));
  [els.paperStyle,els.inkStyle].forEach(el=>el.addEventListener('change',renderPreview));
  els.pdfBtn.addEventListener('click',exportPdf);
  els.pngBtn.addEventListener('click',exportPng);
  els.sampleBtn.addEventListener('click',()=>{els.textInput.value='The quick brown fox jumps over the lazy dog.\n\nABCDEFGHIJKLMNOPQRSTUVWXYZ\nabcdefghijklmnopqrstuvwxyz\n\n0123456789\n\nPunctuation: ! ? . ,';renderPreview();});
  els.clearBtn.addEventListener('click',()=>{els.textInput.value='';renderPreview();els.textInput.focus();});
  window.addEventListener('beforeprint',()=>{if(!els.printRoot.children.length)makePrintPages();});

  // Accessible, nested navigation for the settings workspace.
  function activatePrimaryTab(name){
    document.querySelectorAll('[data-primary-tab]').forEach(btn=>{
      const active=btn.dataset.primaryTab===name;
      btn.setAttribute('aria-selected',String(active));
      btn.classList.toggle('is-active',active);
    });
    document.querySelectorAll('[data-primary-panel]').forEach(panel=>{panel.hidden=panel.dataset.primaryPanel!==name;});
  }
  function activateSubtab(set,name){
    document.querySelectorAll('[data-tabset="'+set+'"]').forEach(btn=>{
      const active=btn.dataset.tab===name;
      btn.setAttribute('aria-selected',String(active));
      btn.classList.toggle('is-active',active);
    });
    document.querySelectorAll('[data-panel-set="'+set+'"]').forEach(panel=>{panel.hidden=panel.dataset.panel!==name;});
  }
  document.querySelectorAll('[data-primary-tab]').forEach(btn=>btn.addEventListener('click',()=>activatePrimaryTab(btn.dataset.primaryTab)));
  document.querySelectorAll('[data-tabset]').forEach(btn=>btn.addEventListener('click',()=>activateSubtab(btn.dataset.tabset,btn.dataset.tab)));
  document.querySelectorAll('[role="tablist"]').forEach(list=>{
    list.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      const tabs=[...list.querySelectorAll('[role="tab"]')],current=tabs.indexOf(document.activeElement);
      if(current<0)return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(current+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      tabs[next].click();tabs[next].focus();
    });
  });

  renderPreview();
  useBuiltInFont(els.builtInFont.value,false);
  parchmentImagePromise.then(()=>{paperCache.clear();renderPreview();});
