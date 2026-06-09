/* ── ADMIN FACE SCAN ── */
const AttendanceScan=(()=>{
  let stream=null,interval=null,scanning=false,log=[];
  const v=()=>document.getElementById('att-video');
  const c=()=>document.getElementById('att-canvas');

  async function start(){
    document.getElementById('btn-start-scan').disabled=true;
    document.getElementById('att-status').textContent='Requesting camera…';
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});
      v().srcObject=stream;
      await new Promise(r=>v().addEventListener('loadedmetadata',r,{once:true}));
      v().play();
      document.getElementById('btn-stop-scan').disabled=false;
      document.getElementById('scan-line').classList.remove('hidden');
      document.getElementById('scan-pill').innerHTML='<span class="ldot"></span>Scanning';
      document.getElementById('att-status').textContent='Scanning for faces…';
      scanning=true;
      interval=setInterval(scan,CONFIG.SCAN_INTERVAL);
    }catch(err){
      document.getElementById('btn-start-scan').disabled=false;
      document.getElementById('att-status').textContent='❌ Camera error: '+err.message;
      UI.toast('Camera denied. Check browser permissions.','error',5000);
    }
  }

  async function scan(){
    if(!scanning||!v().videoWidth) return;
    await FaceEngine.drawOverlay(v(),c());
    const descriptor=await FaceEngine.getDescriptor(v());
    if(!descriptor){ document.getElementById('att-status').textContent='No face detected…'; return; }
    document.getElementById('att-status').textContent='Recognizing…';
    const employees=Employees.getAll();
    const match=FaceEngine.matchFace(descriptor,employees);
    if(!match){ showResult(null); document.getElementById('att-status').textContent='❓ Not recognized'; return; }
    const {employee:emp,confidence}=match;
    showResult({emp,confidence});
    document.getElementById('att-status').textContent='✅ '+emp.name;
    const res=await DB.markPresent({employee_id:emp.id,employee_name:emp.name,emp_id:emp.emp_id,department:emp.department,confidence});
    if(res.duplicate){ UI.toast(emp.name+' already marked today','info'); }
    else if(res.data){ UI.toast('✅ Marked: '+emp.name); addLog(emp,confidence); loadDashboardStats(); }
  }

  function showResult(match){
    const el=document.getElementById('result-inner');
    if(!match){ el.innerHTML='<div class="r-placeholder"><div class="r-icon">❓</div><p>Not recognized</p></div>'; return; }
    const {emp,confidence}=match; const pct=Math.round(confidence*100);
    el.innerHTML=`<div class="r-found"><div style="display:flex;align-items:center;gap:.75rem"><div class="r-avatar">${initials(emp.name)}</div><div><div class="r-name">${emp.name}</div><div class="r-meta">${emp.emp_id||'—'} · ${emp.department||'—'}</div></div></div><div class="r-conf-row"><div class="r-conf-bar"><div class="r-conf-fill" style="width:${pct}%"></div></div><span class="r-conf-pct">${pct}%</span></div></div>`;
  }

  function addLog(emp,conf){
    const pct=Math.round(conf*100), time=new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
    log.unshift({emp,pct,time});
    const el=document.getElementById('today-log');
    el.innerHTML=log.map(i=>`<div class="log-item"><div><div class="log-name">${i.emp.name}</div><div class="log-time">${i.emp.department||'—'}</div></div><div style="text-align:right"><div class="log-time">${i.time}</div><span class="badge bg-purple">${i.pct}%</span></div></div>`).join('');
    document.getElementById('log-count').textContent=log.length;
  }

  function stop(){
    scanning=false; clearInterval(interval);
    if(stream){ stream.getTracks().forEach(t=>t.stop()); stream=null; }
    v().srcObject=null;
    c().getContext('2d').clearRect(0,0,c().width,c().height);
    document.getElementById('btn-start-scan').disabled=false;
    document.getElementById('btn-stop-scan').disabled=true;
    document.getElementById('scan-line').classList.add('hidden');
    document.getElementById('scan-pill').innerHTML='<span class="ldot" style="background:var(--t2)"></span>Idle';
    document.getElementById('att-status').textContent='Scan stopped';
  }

  function bind(){
    document.getElementById('btn-start-scan')?.addEventListener('click',start);
    document.getElementById('btn-stop-scan')?.addEventListener('click',stop);
  }
  function cleanup(){ if(scanning) stop(); }
  return { bind, cleanup };
})();

/* ── USER FACE SCAN ── */
const UserScan=(()=>{
  let stream=null,interval=null,scanning=false,currentUser=null;
  const v=()=>document.getElementById('u-att-video');
  const c=()=>document.getElementById('u-att-canvas');

  function setUser(user){ currentUser=user; }

  async function start(){
    document.getElementById('btn-u-start-scan').disabled=true;
    document.getElementById('u-att-status').textContent='Requesting camera…';
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});
      v().srcObject=stream;
      await new Promise(r=>v().addEventListener('loadedmetadata',r,{once:true}));
      v().play();
      document.getElementById('btn-u-stop-scan').disabled=false;
      document.getElementById('u-scan-line').classList.remove('hidden');
      scanning=true;
      document.getElementById('u-att-status').textContent='Scanning…';
      interval=setInterval(scan,CONFIG.SCAN_INTERVAL);
    }catch(err){
      document.getElementById('btn-u-start-scan').disabled=false;
      document.getElementById('u-att-status').textContent='❌ Camera error: '+err.message;
      UI.toast('Camera denied.','error');
    }
  }

  async function scan(){
    if(!scanning||!v().videoWidth) return;
    await FaceEngine.drawOverlay(v(),c());
    const descriptor=await FaceEngine.getDescriptor(v());
    if(!descriptor){ document.getElementById('u-att-status').textContent='No face detected…'; return; }
    const employees=Employees.getAll();
    const match=FaceEngine.matchFace(descriptor,employees);
    if(!match){ document.getElementById('u-result-inner').innerHTML='<div class="r-placeholder"><div class="r-icon">❓</div><p>Face not recognized. Register your face first.</p></div>'; return; }
    const {employee:emp,confidence}=match;
    const pct=Math.round(confidence*100);
    document.getElementById('u-result-inner').innerHTML=`<div class="r-found"><div style="display:flex;align-items:center;gap:.75rem"><div class="r-avatar">${initials(emp.name)}</div><div><div class="r-name">${emp.name}</div><div class="r-meta">${emp.department||'—'}</div></div></div><div class="r-conf-row"><div class="r-conf-bar"><div class="r-conf-fill" style="width:${pct}%"></div></div><span class="r-conf-pct">${pct}%</span></div></div>`;
    const res=await DB.markPresent({employee_id:emp.id,employee_name:emp.name,emp_id:emp.emp_id,department:emp.department,confidence,user_id:currentUser?.id});
    if(res.duplicate){ UI.toast('Already marked today','info'); stop(); }
    else if(res.data){ UI.toast('✅ Attendance marked!'); stop(); }
  }

  function stop(){
    scanning=false; clearInterval(interval);
    if(stream){ stream.getTracks().forEach(t=>t.stop()); stream=null; }
    v().srcObject=null;
    c().getContext('2d').clearRect(0,0,c().width,c().height);
    document.getElementById('btn-u-start-scan').disabled=false;
    document.getElementById('btn-u-stop-scan').disabled=true;
    document.getElementById('u-scan-line').classList.add('hidden');
    document.getElementById('u-att-status').textContent='Scan stopped';
  }

  function bind(){
    document.getElementById('btn-u-start-scan')?.addEventListener('click',start);
    document.getElementById('btn-u-stop-scan')?.addEventListener('click',stop);
  }
  function cleanup(){ if(scanning) stop(); }
  return { bind, cleanup, setUser };
})();

/* ── ADMIN REGISTER FACE ── */
const RegisterFace=(()=>{
  let stream=null,captures=[];
  const v=()=>document.getElementById('reg-video');
  const c=()=>document.getElementById('reg-canvas');

  async function startCam(){
    document.getElementById('reg-status').textContent='Requesting camera…';
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});
      v().srcObject=stream;
      await new Promise(r=>v().addEventListener('loadedmetadata',r,{once:true}));
      v().play();
      document.getElementById('btn-reg-cap').disabled=false;
      document.getElementById('btn-reg-stop').disabled=false;
      document.getElementById('btn-reg-start').disabled=true;
      document.getElementById('reg-status').textContent='Position face in circle';
      setInterval(()=>{ if(stream) FaceEngine.drawOverlay(v(),c()); },500);
    }catch(err){ document.getElementById('reg-status').textContent='❌ '+err.message; UI.toast('Camera denied.','error'); }
  }

  async function capture(){
    const btn=document.getElementById('btn-reg-cap'); btn.disabled=true;
    document.getElementById('reg-status').textContent='Detecting face…';
    const descriptor=await FaceEngine.getDescriptor(v());
    btn.disabled=false;
    if(!descriptor){ document.getElementById('reg-status').textContent='❌ No face detected'; UI.toast('No face found','error'); return; }
    captures.push(descriptor);
    const tmp=document.createElement('canvas'); tmp.width=v().videoWidth; tmp.height=v().videoHeight;
    tmp.getContext('2d').drawImage(v(),0,0);
    const img=document.createElement('img'); img.src=tmp.toDataURL('image/jpeg',.6); img.className='cap-thumb';
    document.getElementById('cap-thumbs').appendChild(img);
    document.getElementById('cap-count').textContent=captures.length;
    document.getElementById('reg-status').textContent=`✅ ${captures.length} captured`;
    if(captures.length>=CONFIG.MIN_CAPTURES) document.getElementById('btn-reg-submit').disabled=false;
  }

  function stopCam(){
    if(stream){ stream.getTracks().forEach(t=>t.stop()); stream=null; }
    v().srcObject=null;
    document.getElementById('btn-reg-start').disabled=false;
    document.getElementById('btn-reg-cap').disabled=true;
    document.getElementById('btn-reg-stop').disabled=true;
    document.getElementById('reg-status').textContent='Camera stopped';
  }

  async function submit(){
    const name=document.getElementById('r-name').value.trim();
    const empId=document.getElementById('r-empid').value.trim();
    const dept=document.getElementById('r-dept').value.trim();
    const email=document.getElementById('r-email').value.trim();
    const phone=document.getElementById('r-phone').value.trim();
    const selId=document.getElementById('r-emp-sel').value;
    const errEl=document.getElementById('reg-err'), sucEl=document.getElementById('reg-suc'), btn=document.getElementById('btn-reg-submit');
    errEl.classList.add('hidden'); sucEl.classList.add('hidden');
    if(captures.length<CONFIG.MIN_CAPTURES){ errEl.textContent='Need at least '+CONFIG.MIN_CAPTURES+' captures'; errEl.classList.remove('hidden'); return; }
    if(!selId&&(!name||!empId)){ errEl.textContent='Name and Employee ID required'; errEl.classList.remove('hidden'); return; }
    btn.disabled=true; btn.textContent='Registering…';
    const descsJSON=JSON.stringify(captures.map(d=>Array.from(d)));
    const {error}= selId ? await DB.updateEmployee(selId,{face_descriptors:descsJSON}) : await DB.insertEmployee({name,emp_id:empId,department:dept,email,phone,face_descriptors:descsJSON,created_at:new Date().toISOString()});
    btn.disabled=false; btn.textContent='Register Employee';
    if(error){ errEl.textContent=error.message; errEl.classList.remove('hidden'); return; }
    sucEl.textContent='✅ Registration complete!'; sucEl.classList.remove('hidden');
    UI.toast('✅ Registered!');
    captures=[]; document.getElementById('cap-thumbs').innerHTML=''; document.getElementById('cap-count').textContent='0';
    btn.disabled=true;
    await Employees.load();
    FaceEngine.buildMatcher(Employees.getAll());
  }

  function bind(){
    document.getElementById('btn-reg-start')?.addEventListener('click',startCam);
    document.getElementById('btn-reg-cap')?.addEventListener('click',capture);
    document.getElementById('btn-reg-stop')?.addEventListener('click',stopCam);
    document.getElementById('btn-reg-submit')?.addEventListener('click',submit);
  }
  return { bind };
})();

/* ── USER REGISTER FACE ── */
const UserRegister=(()=>{
  let stream=null,captures=[],currentUser=null,empRecord=null;
  const v=()=>document.getElementById('ur-video');
  const c=()=>document.getElementById('ur-canvas');

  async function init(user){
    currentUser=user;
    const {data}=await DB.getEmployeeByUserId(user.id);
    empRecord=data;
    const preview=document.getElementById('ur-profile');
    if(data){
      preview.innerHTML=`<strong>${data.name}</strong><span>${data.emp_id||'—'} · ${data.department||'—'}</span><span>${data.email||''}</span>`;
    } else {
      preview.innerHTML='<span style="color:var(--t2)">No employee record linked. Please ask admin to register you.</span>';
    }
  }

  async function startCam(){
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});
      v().srcObject=stream;
      await new Promise(r=>v().addEventListener('loadedmetadata',r,{once:true}));
      v().play();
      document.getElementById('btn-ur-cap').disabled=false;
      document.getElementById('btn-ur-stop').disabled=false;
      document.getElementById('btn-ur-start').disabled=true;
      document.getElementById('ur-status').textContent='Position face in circle';
      setInterval(()=>{ if(stream) FaceEngine.drawOverlay(v(),c()); },500);
    }catch(err){ document.getElementById('ur-status').textContent='❌ '+err.message; UI.toast('Camera denied.','error'); }
  }

  async function capture(){
    const btn=document.getElementById('btn-ur-cap'); btn.disabled=true;
    const descriptor=await FaceEngine.getDescriptor(v());
    btn.disabled=false;
    if(!descriptor){ UI.toast('No face found','error'); return; }
    captures.push(descriptor);
    const tmp=document.createElement('canvas'); tmp.width=v().videoWidth; tmp.height=v().videoHeight;
    tmp.getContext('2d').drawImage(v(),0,0);
    const img=document.createElement('img'); img.src=tmp.toDataURL('image/jpeg',.6); img.className='cap-thumb';
    document.getElementById('ur-cap-thumbs').appendChild(img);
    document.getElementById('ur-cap-count').textContent=captures.length;
    document.getElementById('ur-status').textContent=`✅ ${captures.length} captured`;
    if(captures.length>=CONFIG.MIN_CAPTURES) document.getElementById('btn-ur-submit').disabled=false;
  }

  function stopCam(){
    if(stream){ stream.getTracks().forEach(t=>t.stop()); stream=null; }
    v().srcObject=null;
    document.getElementById('btn-ur-start').disabled=false;
    document.getElementById('btn-ur-cap').disabled=true;
    document.getElementById('btn-ur-stop').disabled=true;
    document.getElementById('ur-status').textContent='Camera stopped';
  }

  async function submit(){
    if(!empRecord){ UI.toast('No employee record. Ask admin to add you first.','error'); return; }
    if(captures.length<CONFIG.MIN_CAPTURES){ UI.toast('Need '+CONFIG.MIN_CAPTURES+' captures','error'); return; }
    const btn=document.getElementById('btn-ur-submit'); btn.disabled=true; btn.textContent='Saving…';
    const descsJSON=JSON.stringify(captures.map(d=>Array.from(d)));
    const {error}=await DB.updateEmployee(empRecord.id,{face_descriptors:descsJSON});
    btn.disabled=false; btn.textContent='Save My Face';
    if(error){ document.getElementById('ur-err').textContent=error.message; document.getElementById('ur-err').classList.remove('hidden'); return; }
    document.getElementById('ur-suc').textContent='✅ Face registered!'; document.getElementById('ur-suc').classList.remove('hidden');
    UI.toast('✅ Face saved!');
    captures=[]; document.getElementById('ur-cap-thumbs').innerHTML=''; document.getElementById('ur-cap-count').textContent='0'; btn.disabled=true;
    await Employees.load(); FaceEngine.buildMatcher(Employees.getAll());
  }

  function bind(){
    document.getElementById('btn-ur-start')?.addEventListener('click',startCam);
    document.getElementById('btn-ur-cap')?.addEventListener('click',capture);
    document.getElementById('btn-ur-stop')?.addEventListener('click',stopCam);
    document.getElementById('btn-ur-submit')?.addEventListener('click',submit);
  }
  return { bind, init };
})();