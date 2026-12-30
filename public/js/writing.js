function updateWriteButton(){
    if(writingState==='playing') els.writeBtn.textContent='Pause writing';
    else if(writingState==='paused') els.writeBtn.textContent='Resume writing';
    else if(writingState==='done') els.writeBtn.textContent='Replay quill writing';
    else els.writeBtn.textContent='Write with quill';
    els.writeBtn.disabled=writingNodes.length===0 && writingState==='paused';
  }
  function removeQuillCursor(){
    if(quillCursor) quillCursor.remove();
    quillCursor=null;quillPage=null;
  }
  function resetQuillWriting(){
    if(writingTimer) clearTimeout(writingTimer);
    writingTimer=null;writingState='idle';writingNodes=[];writingIndex=0;
    removeQuillCursor();
    if(els.writeBtn){els.writeBtn.disabled=false;updateWriteButton();}
  }
  function createQuillCursor(){
    const cursor=document.createElement('div');
    cursor.className='quill-cursor';
    cursor.setAttribute('aria-hidden','true');
    cursor.innerHTML=`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="quillFeather" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7c4829"/><stop offset=".48" stop-color="#d9c08a"/><stop offset="1" stop-color="#f0e2bf"/></linearGradient>
        <linearGradient id="quillShaft" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#382318"/><stop offset=".55" stop-color="#9a7043"/><stop offset="1" stop-color="#e1c995"/></linearGradient>
      </defs>
      <path d="M29 93C14 72 13 47 27 26 40 7 70 5 103 7 93 36 82 61 58 75 46 82 37 88 29 93Z" fill="url(#quillFeather)" stroke="#654126" stroke-width="1.8"/>
      <path d="M29 91C38 68 62 35 99 10" fill="none" stroke="#5d3b25" stroke-width="1.8"/>
      <g fill="none" stroke="#8a633f" stroke-width="1.1" opacity=".9">
        <path d="M34 79 19 53M40 70 21 39M47 59 31 25M54 51 48 17M61 43 68 15M68 36 84 14M37 83 57 72M45 73 68 63M52 63 80 51M61 51 91 37"/>
      </g>
      <path d="M28 92 21 108 33 99Z" fill="#272018" stroke="#5e402a" stroke-width="1.2"/>
      <path d="M28 92 99 10" stroke="url(#quillShaft)" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M21 108 28 92 33 99Z" fill="#191512"/>
      <path d="M21 108 16 113" stroke="#191512" stroke-width="2" stroke-linecap="round"/>
      <circle cx="20" cy="112" r="2.4" fill="#241810" opacity=".85"/>
    </svg>`;
    return cursor;
  }
  function moveQuillTo(node){
    const page=node.closest('.paper');
    if(!page) return;
    if(!quillCursor) quillCursor=createQuillCursor();
    if(quillPage!==page){
      if(quillCursor.parentElement) quillCursor.remove();
      page.appendChild(quillCursor);quillPage=page;
    }
    const charRect=node.getBoundingClientRect();
    const paperRect=page.getBoundingClientRect();
    const tipX=charRect.right-paperRect.left-1;
    const tipY=charRect.bottom-paperRect.top-2;
    // In the SVG the nib sits near (28, 104); anchor that point to the writing baseline.
    quillCursor.style.left=`${tipX-22}px`;
    quillCursor.style.top=`${tipY-97}px`;
    quillCursor.classList.add('visible','writing');
  }
  function finishQuillWriting(){
    writingState='done';writingTimer=null;
    if(quillCursor) quillCursor.classList.remove('writing');
    updateWriteButton();
  }
  function writeNextCharacter(){
    if(writingState!=='playing') return;
    if(writingIndex>=writingNodes.length){finishQuillWriting();return;}
    const node=writingNodes[writingIndex];
    node.classList.remove('quill-hidden');
    moveQuillTo(node);
    writingIndex++;
    if(writingIndex>=writingNodes.length){
      writingTimer=setTimeout(finishQuillWriting,160);
    }else{
      const charsPerSecond=Math.max(1,Number(els.writeSpeed.value)||12);
      writingTimer=setTimeout(writeNextCharacter,1000/charsPerSecond);
    }
  }
  function beginQuillWriting(restart=false){
    if(restart||writingState==='idle'||writingState==='done'){
      if(writingTimer) clearTimeout(writingTimer);
      removeQuillCursor();
      writingNodes=Array.from(els.previewPages.querySelectorAll('.ink-char')).filter(node=>node.textContent!=='\u00a0');
      writingNodes.forEach(node=>node.classList.add('quill-hidden'));
      writingIndex=0;
    }
    if(!writingNodes.length){notify('There is no text to write yet.');return;}
    writingState='playing';updateWriteButton();writeNextCharacter();
  }
  function toggleQuillWriting(){
    if(writingState==='playing'){
      if(writingTimer) clearTimeout(writingTimer);
      writingTimer=null;writingState='paused';
      if(quillCursor) quillCursor.classList.remove('writing');
      updateWriteButton();return;
    }
    if(writingState==='paused'){writingState='playing';if(quillCursor)quillCursor.classList.add('writing');updateWriteButton();writeNextCharacter();return;}
    beginQuillWriting(false);
  }
