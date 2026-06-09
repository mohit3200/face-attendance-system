const FaceEngine=(()=>{
  let ready=false, labeled=[];
  async function loadModels(onProg){
    if(ready) return;
    const u=CONFIG.MODELS_URL;
    onProg&&onProg('Loading face detector…',20);
    await faceapi.nets.tinyFaceDetector.loadFromUri(u);
    onProg&&onProg('Loading landmark model…',55);
    await faceapi.nets.faceLandmark68TinyNet.loadFromUri(u);
    onProg&&onProg('Loading recognition model…',85);
    await faceapi.nets.faceRecognitionNet.loadFromUri(u);
    onProg&&onProg('Ready!',100);
    ready=true;
  }
  function isReady(){ return ready; }
  async function getDescriptor(el){
    if(!ready) return null;
    const d=await faceapi.detectSingleFace(el,new faceapi.TinyFaceDetectorOptions({inputSize:320})).withFaceLandmarks(true).withFaceDescriptor();
    return d?d.descriptor:null;
  }
  async function drawOverlay(video,canvas){
    if(!ready||!video.videoWidth) return 0;
    faceapi.matchDimensions(canvas,{width:video.videoWidth,height:video.videoHeight});
    const dets=await faceapi.detectAllFaces(video,new faceapi.TinyFaceDetectorOptions({inputSize:320})).withFaceLandmarks(true);
    const ctx=canvas.getContext('2d'); ctx.clearRect(0,0,canvas.width,canvas.height);
    faceapi.resizeResults(dets,{width:video.videoWidth,height:video.videoHeight}).forEach(d=>{
      const b=d.detection.box; ctx.strokeStyle='#7c6fff'; ctx.lineWidth=2; ctx.strokeRect(b.x,b.y,b.width,b.height);
    });
    return dets.length;
  }
  function buildMatcher(employees){
    labeled=[];
    for(const emp of employees){
      if(!emp.face_descriptors) continue;
      let descs; try{ descs=JSON.parse(emp.face_descriptors); }catch{ continue; }
      if(!Array.isArray(descs)||descs.length===0) continue;
      labeled.push(new faceapi.LabeledFaceDescriptors(String(emp.id),descs.map(d=>new Float32Array(Object.values(d)))));
    }
    return labeled.length;
  }
  function matchFace(descriptor,employees){
    if(!labeled.length) return null;
    const matcher=new faceapi.FaceMatcher(labeled,CONFIG.RECOGNITION_THRESHOLD);
    const best=matcher.findBestMatch(descriptor);
    if(best.label==='unknown') return null;
    const emp=employees.find(e=>String(e.id)===best.label);
    return emp?{employee:emp,distance:best.distance,confidence:1-best.distance}:null;
  }
  return { loadModels, isReady, getDescriptor, drawOverlay, buildMatcher, matchFace };
})();