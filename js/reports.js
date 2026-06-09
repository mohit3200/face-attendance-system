const Reports=(()=>{
  let data=[];

  async function search(){
    const from=document.getElementById('f-from')?.value;
    const to=document.getElementById('f-to')?.value;
    const name=document.getElementById('f-name')?.value.trim();
    const btn=document.getElementById('btn-rep-search');
    const tbody=document.getElementById('rep-tbody');
    btn.disabled=true; btn.textContent='Searching…';
    tbody.innerHTML='<tr><td colspan="7" class="er">Loading…</td></tr>';
    const {data:rows,error}=await DB.getReport({from,to,name});
    btn.disabled=false; btn.textContent='Search';
    if(error){ tbody.innerHTML=`<tr><td colspan="7" class="er">Error: ${error.message}</td></tr>`; return; }
    data=rows;
    if(!rows.length){ tbody.innerHTML='<tr><td colspan="7" class="er">No records found</td></tr>'; document.getElementById('rep-footer').textContent='0 records'; return; }
    tbody.innerHTML=rows.map(r=>`<tr><td><strong>${r.employee_name||'—'}</strong></td><td><code style="background:var(--bg3);padding:.12rem .4rem;border-radius:4px;font-size:.8rem">${r.emp_id||'—'}</code></td><td>${r.department||'—'}</td><td>${UI.fmtDate(r.marked_at)}</td><td>${UI.fmtTime(r.marked_at)}</td><td>${UI.confBadge(r.confidence||0)}</td><td><span class="badge bg-green">Present</span></td></tr>`).join('');
    document.getElementById('rep-footer').textContent=`${rows.length} record${rows.length!==1?'s':''} found`;
  }

  function clear(){
    document.getElementById('f-from').value='';
    document.getElementById('f-to').value='';
    document.getElementById('f-name').value='';
    document.getElementById('rep-tbody').innerHTML='<tr><td colspan="7" class="er">Use filters and click Search</td></tr>';
    document.getElementById('rep-footer').textContent='';
    data=[];
  }

  function exportCSV(){
    if(!data.length){ UI.toast('Run a search first','error'); return; }
    const headers=['Employee Name','Emp ID','Department','Date','Time','Confidence %','Status'];
    const rows=data.map(r=>[r.employee_name||'',r.emp_id||'',r.department||'',UI.fmtDate(r.marked_at),UI.fmtTime(r.marked_at),r.confidence||0,r.status||'present']);
    const csv=[headers,...rows].map(r=>r.map(v=>`"${v}"`).join(',')).join('\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    a.download=`attendance_${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); UI.toast('✅ CSV exported');
  }

  /* User history */
  async function loadUserHistory(userId){
    const from=document.getElementById('uh-from')?.value;
    const to=document.getElementById('uh-to')?.value;
    const tbody=document.getElementById('uh-tbody');
    tbody.innerHTML='<tr><td colspan="4" class="er">Loading…</td></tr>';
    const {data:rows}=await DB.getUserAttendance(userId,{from,to});
    if(!rows.length){ tbody.innerHTML='<tr><td colspan="4" class="er">No records found</td></tr>'; return rows; }
    tbody.innerHTML=rows.map(r=>`<tr><td>${UI.fmtDate(r.marked_at)}</td><td>${UI.fmtTime(r.marked_at)}</td><td>${UI.confBadge(r.confidence||0)}</td><td><span class="badge bg-green">Present</span></td></tr>`).join('');
    return rows;
  }

  function exportUserCSV(rows){
    if(!rows||!rows.length){ UI.toast('No data to export','error'); return; }
    const headers=['Date','Time','Confidence %','Status'];
    const csv=[headers,...rows.map(r=>[UI.fmtDate(r.marked_at),UI.fmtTime(r.marked_at),r.confidence||0,r.status||'present'])].map(r=>r.map(v=>`"${v}"`).join(',')).join('\n');
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='my_attendance.csv'; a.click();
  }

  function bind(){
    document.getElementById('btn-rep-search')?.addEventListener('click',search);
    document.getElementById('btn-rep-clear')?.addEventListener('click',clear);
    document.getElementById('btn-export')?.addEventListener('click',exportCSV);
    const today=new Date().toISOString().split('T')[0];
    if(document.getElementById('f-from')) document.getElementById('f-from').value=today;
    if(document.getElementById('f-to')) document.getElementById('f-to').value=today;
  }

  return { bind, search, clear, exportCSV, loadUserHistory, exportUserCSV };
})();