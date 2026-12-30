const $ = id => document.getElementById(id);
  const els = {
    builtInFont:$('builtInFont'),
    fontFile:$('fontFile'),chooseFont:$('chooseFont'),dropZone:$('dropZone'),fileName:$('fileName'),fontDot:$('fontDot'),fontStatus:$('fontStatus'),
    textInput:$('textInput'),paperSize:$('paperSize'),orientation:$('orientation'),fontSize:$('fontSize'),fontSizeOut:$('fontSizeOut'),lineHeight:$('lineHeight'),lineHeightOut:$('lineHeightOut'),margin:$('margin'),marginOut:$('marginOut'),alignment:$('alignment'),textColor:$('textColor'),paperStyle:$('paperStyle'),inkStyle:$('inkStyle'),textureStrength:$('textureStrength'),textureStrengthOut:$('textureStrengthOut'),inkStrength:$('inkStrength'),inkStrengthOut:$('inkStrengthOut'),lineWobble:$('lineWobble'),lineWobbleOut:$('lineWobbleOut'),
    stampImage:$('stampImage'),stampPreset:$('stampPreset'),stampMaterial:$('stampMaterial'),stampText:$('stampText'),stampSubtext:$('stampSubtext'),stampSubtextFont:$('stampSubtextFont'),stampSubtextCase:$('stampSubtextCase'),stampSubtextScale:$('stampSubtextScale'),stampSubtextTracking:$('stampSubtextTracking'),stampSubtextOffset:$('stampSubtextOffset'),stampShape:$('stampShape'),stampBorder:$('stampBorder'),stampSymbol:$('stampSymbol'),stampFont:$('stampFont'),stampColor:$('stampColor'),stampSize:$('stampSize'),stampTextScale:$('stampTextScale'),stampTracking:$('stampTracking'),stampOpacity:$('stampOpacity'),stampRotation:$('stampRotation'),addStampBtn:$('addStampBtn'),randomizeWaxBtn:$('randomizeWaxBtn'),removeStampBtn:$('removeStampBtn'),previewPages:$('previewPages'),pageInfo:$('pageInfo'),writeBtn:$('writeBtn'),restartWriteBtn:$('restartWriteBtn'),writeSpeed:$('writeSpeed'),writeSpeedOut:$('writeSpeedOut'),pdfBtn:$('pdfBtn'),pngBtn:$('pngBtn'),sampleBtn:$('sampleBtn'),tearPaperBtn:$('tearPaperBtn'),restorePaperBtn:$('restorePaperBtn'),clearBtn:$('clearBtn'),printRoot:$('printRoot'),toast:$('toast')
  };
  let fontFamily = 'Georgia';
  let fontFace = null;
  let fontUrl = null;
  let currentLayout = null;
  let stamps = [];
  let selectedStampId = null;
  let stampIdCounter = 1;
  let toastTimer = null;
  let writingState = 'idle';
  let writingTimer = null;
  let writingNodes = [];
  let writingIndex = 0;
  let quillCursor = null;
  let quillPage = null;
  const paperCache = new Map();
  // Per-page edge depth in CSS pixels; each edge keeps a deterministic torn profile.
  const paperTears = new Map();
  let tearMode = false;
  // Embedded high-detail parchment texture; the page remains fully self-contained/offline.
  const parchmentImage = new Image();
  let parchmentReady = false;
  const parchmentImagePromise = new Promise(resolve => {
    parchmentImage.onload = () => { parchmentReady = true; resolve(true); };
    parchmentImage.onerror = () => resolve(false);
    parchmentImage.src = '/assets/parchment.jpg';
  });
