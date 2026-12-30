const BUILT_IN_FONTS = {
    elf: { family: 'RuneWriterElf', url: '/fonts/elf.woff2', label: 'Elf · Tengwar Annatar', fileName: 'Built-in: elf.woff2' },
    humblewood: { family: 'RuneWriterHumblewood', url: '/fonts/humblewood.woff2', label: 'Humblewood · HPPHumblescratch', fileName: 'Built-in: humblewood.woff2' },
    system: { family: 'Georgia', label: 'System serif', fileName: 'System serif' }
  };
  const builtInFontFaces = new Map();
  async function ensureBuiltInFont(key){
    const preset = BUILT_IN_FONTS[key];
    if(!preset || key === 'system') return null;
    const cached = builtInFontFaces.get(key);
    if(cached && cached.status === 'loaded') return cached;
    const response = await fetch(preset.url, { cache: 'force-cache' });
    if(!response.ok) throw new Error(`Font request failed: ${response.status} ${preset.url}`);
    const bytes = await response.arrayBuffer();
    if(!bytes.byteLength) throw new Error(`Font file is empty: ${preset.url}`);
    const face = new FontFace(preset.family, bytes, { style: 'normal', weight: '400' });
    await face.load();
    document.fonts.add(face);
    builtInFontFaces.set(key, face);
    return face;
  }
  async function useBuiltInFont(key,announce=true){
    const preset = BUILT_IN_FONTS[key];
    if(!preset) return;
    if(fontFace){document.fonts.delete(fontFace);fontFace=null;}
    if(fontUrl){URL.revokeObjectURL(fontUrl);fontUrl=null;}
    try{
      if(key !== 'system') await ensureBuiltInFont(key);
      fontFamily = preset.family;
      await document.fonts.load(`${Number(els.fontSize.value)*96/72}px "${fontFamily}"`, ' ');
      els.fileName.textContent = preset.fileName;
      els.fontDot.classList.toggle('ok', key !== 'system');
      els.fontStatus.textContent = key === 'system' ? 'Using system serif font' : preset.label + ' ready';
      renderPreview();
      if(announce) notify(preset.label + ' selected.');
    }catch(error){
      console.error('RuneWriter built-in font load failed:', error);
      fontFamily = 'Georgia';
      els.builtInFont.value = 'system';
      els.fileName.textContent = 'System serif';
      els.fontDot.classList.remove('ok');
      els.fontStatus.textContent = 'Built-in font unavailable; using system serif';
      renderPreview();
      if(announce) notify('Could not load that font. Use the font files in public/fonts and refresh.');
    }
  }

async function loadFont(file){
    if(!file) return;
    const ext=(file.name.split('.').pop()||'').toLowerCase();
    if(!['ttf','otf','woff','woff2'].includes(ext)){
      notify('Please choose a TTF, OTF, WOFF, or WOFF2 font.');
      return;
    }
    const safeFamily='RuneWriterUploadedFont';
    try{

      if(fontUrl){URL.revokeObjectURL(fontUrl);fontUrl=null;}
      fontUrl=URL.createObjectURL(file);
      const face=new FontFace(safeFamily,`url("${fontUrl}")`);
      await face.load();
      document.fonts.add(face);fontFace=face;fontFamily=safeFamily;
      els.fileName.textContent=file.name;
      els.fontDot.classList.add('ok');
      els.fontStatus.textContent='Custom font loaded and ready';
      els.builtInFont.value='custom';
      renderPreview();notify('Font loaded. Your writing now uses it.');
    }catch(error){
      console.error(error);
      notify('The font could not be loaded. Try a valid TTF or OTF file.');
    }
  }
