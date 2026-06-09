const Employees = (()=>{
  let all=[], delId=null;

  async function load(){
    const tbody=document.getElementById('emp-tbody');
    if(!tbody) return [];
    tbody.innerHTML='<tr><td colspan="7" class="er">Loading…</td></tr>';
    const {data,error}=await DB.getAllEmployees();
    if(error){ tbody.innerHTML=`<tr><td colspan="7" class="er">Error: ${error.message}</td></tr>`; return []; }
    all=data; render(all); populateDeptFilter(); populateRegSelect(); return all;
  }

  function render(list){
    const tbody=document.getElementById('emp-tbody');
    if(!tbody) return;
    if(!list.length){ tbody.innerHTML='<tr><td colspan="7" class="er">No employees found</td></tr>'; return; }
    tbody.innerHTML=list.map(e=>{
      const hasFace=e.face_descriptors&&JSON.parse(e.face_descriptors||'[]').length>0;
      return `<tr>
        <td><div style="display:flex;align-items:center;gap:.6rem"><div class="sb-av" style="width:28px;height:28px;font-size:.72rem">${initials(e.name)}</div><strong>${e.name}</strong></div></td>
        <td><code style="background:var(--bg3);padding:.12rem .4rem;border-radius:4px;font-size:.8rem">${e.emp_id||'—'}</code></td>
        <td>${e.department||'—'}</td><td>${e.email||'—'}</td><td>${e.phone||'—'}</td>
        <td>${hasFace?'<span class="badge bg-green">✅ Enrolled</span>':'<span class="badge bg-red">❌ None</span>'}</td>
        <td><div class="act-row">
          <button class="act-btn v" onclick="Employees.viewProfile('${e.id}')">👁 View</button>
          <button class="act-btn e" onclick="Employees.openEdit('${e.id}')">✏ Edit</button>
          <button class="act-btn d" onclick="Employees.openDel('${e.id}','${e.name.replace(/'/g,"\\'")}')">🗑</button>
        </div></td></tr>`;
    }).join('');
  }

  function populateDeptFilter(){
    const sel=document.getElementById('emp-dept');
    if(!sel) return;
    const depts=[...new Set(all.map(e=>e.department).filter(Boolean))].sort();
    sel.innerHTML='<option value="">All Departments</option>'+depts.map(d=>`<option>${d}</option>`).join('');
  }

  function populateRegSelect(){
    const sel=document.getElementById('r-emp-sel');
    if(!sel) return;
    sel.innerHTML='<option value="">— New Employee —</option>'+all.map(e=>`<option value="${e.id}" data-name="${e.name}" data-empid="${e.emp_id||''}" data-dept="${e.department||''}" data-email="${e.email||''}" data-phone="${e.phone||''}">${e.name} (${e.emp_id||'—'})</option>`).join('');
  }

  function bind(){
    document.getElementById('btn-add-emp')?.addEventListener('click', openAdd);
    document.getElementById('btn-emp-save')?.addEventListener('click', save);
    document.getElementById('btn-del-confirm')?.addEventListener('click', confirmDel);
    document.getElementById('emp-search')?.addEventListener('input', function(){ filter(this.value); });
    document.getElementById('emp-dept')?.addEventListener('change', function(){ filter(document.getElementById('emp-search').value); });
    document.getElementById('r-emp-sel')?.addEventListener('change', function(){
      const opt=this.options[this.selectedIndex];
      if(!this.value) return;
      document.getElementById('r-name').value=opt.dataset.name||'';
      document.getElementById('r-empid').value=opt.dataset.empid||'';
      document.getElementById('r-dept').value=opt.dataset.dept||'';
      document.getElementById('r-email').value=opt.dataset.email||'';
      document.getElementById('r-phone').value=opt.dataset.phone||'';
    });
    ['modal-emp','modal-detail','modal-del'].forEach(id=>{
      document.getElementById(id)?.addEventListener('click',e=>{ if(e.target===document.getElementById(id)) closeModal(id); });
    });
  }

  function filter(q){
    const dept=document.getElementById('emp-dept')?.value||'';
    const lq=(q||'').toLowerCase();
    render(all.filter(e=>{
      const mq=!lq||[e.name,e.emp_id,e.department,e.email].some(v=>(v||'').toLowerCase().includes(lq));
      const md=!dept||e.department===dept;
      return mq&&md;
    }));
  }

  function openAdd(){
    document.getElementById('modal-emp-title').textContent='Add Employee';
    document.getElementById('m-id').value='';
    ['m-name','m-empid','m-dept','m-email','m-phone'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('m-err').classList.add('hidden');
    document.getElementById('modal-emp').classList.remove('hidden');
  }

  function openEdit(id){
    const e=all.find(x=>x.id===id); if(!e) return;
    document.getElementById('modal-emp-title').textContent='Edit Employee';
    document.getElementById('m-id').value=e.id;
    document.getElementById('m-name').value=e.name||'';
    document.getElementById('m-empid').value=e.emp_id||'';
    document.getElementById('m-dept').value=e.department||'';
    document.getElementById('m-email').value=e.email||'';
    document.getElementById('m-phone').value=e.phone||'';
    document.getElementById('m-err').classList.add('hidden');
    document.getElementById('modal-emp').classList.remove('hidden');
  }

  async function save(){
    const id=document.getElementById('m-id').value;
    const name=document.getElementById('m-name').value.trim();
    const empId=document.getElementById('m-empid').value.trim();
    const dept=document.getElementById('m-dept').value.trim();
    const email=document.getElementById('m-email').value.trim();
    const phone=document.getElementById('m-phone').value.trim();
    const errEl=document.getElementById('m-err'), btn=document.getElementById('btn-emp-save');
    errEl.classList.add('hidden');
    if(!name||!empId){ errEl.textContent='Name and Employee ID required'; errEl.classList.remove('hidden'); return; }
    btn.disabled=true; btn.textContent='Saving…';
    const {error}= id ? await DB.updateEmployee(id,{name,emp_id:empId,department:dept,email,phone}) : await DB.insertEmployee({name,emp_id:empId,department:dept,email,phone,face_descriptors:'[]',created_at:new Date().toISOString()});
    btn.disabled=false; btn.textContent='Save';
    if(error){ errEl.textContent=error.message; errEl.classList.remove('hidden'); return; }
    closeModal('modal-emp');
    UI.toast(id?'✅ Employee updated':'✅ Employee added');
    await load();
  }

  function openDel(id,name){ delId=id; document.getElementById('del-name').textContent=name; document.getElementById('modal-del').classList.remove('hidden'); }

  async function confirmDel(){
    if(!delId) return;
    const btn=document.getElementById('btn-del-confirm');
    btn.disabled=true; btn.textContent='Deleting…';
    const {error}=await DB.deleteEmployee(delId);
    btn.disabled=false; btn.textContent='Delete';
    closeModal('modal-del'); delId=null;
    if(error){ UI.toast('Delete failed: '+error.message,'error'); return; }
    UI.toast('🗑 Employee deleted'); await load();
  }

  async function viewProfile(id){
    const e=all.find(x=>x.id===id); if(!e) return;
    const hasFace=e.face_descriptors&&JSON.parse(e.face_descriptors||'[]').length>0;
    const {data:att}=await DB.getEmployeeAttendance(id,8);
    const attHtml=(att||[]).length===0?'<p style="color:var(--t2);font-size:.85rem">No attendance records</p>'
      :(att||[]).map(a=>`<div class="log-item"><span>${UI.fmtDate(a.marked_at)}</span><span>${UI.fmtTime(a.marked_at)}</span><span class="badge bg-green">Present</span><span class="badge bg-purple">${a.confidence}%</span></div>`).join('');
    document.getElementById('detail-body').innerHTML=`
      <div class="profile-header"><div class="profile-av">${initials(e.name)}</div><div><div class="profile-name">${e.name}</div><div class="profile-sub">${e.department||'—'} · ${hasFace?'✅ Face enrolled':'❌ Not enrolled'}</div></div></div>
      <div class="profile-grid">
        <div class="pi"><label>Employee ID</label><span>${e.emp_id||'—'}</span></div>
        <div class="pi"><label>Department</label><span>${e.department||'—'}</span></div>
        <div class="pi"><label>Email</label><span>${e.email||'—'}</span></div>
        <div class="pi"><label>Phone</label><span>${e.phone||'—'}</span></div>
        <div class="pi"><label>Registered</label><span>${UI.fmtDate(e.created_at)}</span></div>
        <div class="pi"><label>Face Samples</label><span>${hasFace?JSON.parse(e.face_descriptors).length+' captures':'None'}</span></div>
      </div>
      <div style="font-size:.82rem;font-weight:600;color:var(--t2);text-transform:uppercase;letter-spacing:.04em;margin-top:1rem;margin-bottom:.5rem">Recent Attendance</div>
      <div class="log-list" style="max-height:200px">${attHtml}</div>`;
    document.getElementById('modal-detail').classList.remove('hidden');
  }

  function getAll(){ return all; }
  return { load, bind, openEdit, openDel, viewProfile, getAll, filter };
})();