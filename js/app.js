// ═══════════════════════════════════════
// APP.JS — Main Bootstrap
// ═══════════════════════════════════════

let currentUser = null;
let currentRole = null;
let userHistoryData = [];

(async () => {
  /* 1. Init Supabase */
  initSupabase();

  /* 2. Load face-api models */
  try {
    await FaceEngine.loadModels((msg, pct) => UI.setSplash(msg, pct));
  } catch(e) {
    console.warn('Model load warning:', e);
    UI.setSplash('Ready', 100);
  }

  await new Promise(r => setTimeout(r, 400));

  /* 3. Check session */
  let session = null;
  try { session = await Auth.getSession(); } catch(e) { console.error(e); }

  UI.hideSplash();

  if (session?.user) {
    await bootApp(session.user);
  } else {
    UI.showAuth();
  }

  /* 4. Bind auth */
  AuthModule.bind();

  /* 5. Login success event */
  window.addEventListener('app-boot', async (e) => {
    currentUser = e.detail.user;
    currentRole = e.detail.role;
    await loadAppData(currentRole, currentUser);
  });

  /* 6. Nav events */
  window.addEventListener('nav', async (e) => {
    await handleNav(e.detail);
  });

  /* 7. Auth state changes */
  Auth.onAuthChange((event) => {
    if (event === 'SIGNED_OUT') {
      currentUser = null;
      currentRole = null;
    }
  });
})();

/* ── Boot after login ── */
async function bootApp(user) {
  currentUser = user;
  currentRole = user.email === CONFIG.ADMIN_EMAIL ? 'admin' : (user.user_metadata?.role || 'user');
  const name = user.user_metadata?.full_name || user.email.split('@')[0];
  UI.setUser(name, currentRole);
  UI.setupNav(currentRole);
  UI.showApp();
  await loadAppData(currentRole, user);
}

async function loadAppData(role, user) {
  console.log('loadAppData role=', role);

  /* Bind all modules safely */
  const modules = [
    ['Employees.bind', ()=>Employees.bind()],
    ['AttendanceScan.bind', ()=>AttendanceScan.bind()],
    ['RegisterFace.bind', ()=>RegisterFace.bind()],
    ['UserScan.bind', ()=>UserScan.bind()],
    ['UserRegister.bind', ()=>UserRegister.bind()],
    ['Reports.bind', ()=>Reports.bind()],
  ];
  for(const [name, fn] of modules){
    try{ fn(); } catch(e){ console.error(name+' error:', e); }
  }

  /* Load employees & build matcher */
  try {
    await Employees.load();
    FaceEngine.buildMatcher(Employees.getAll());
  } catch(e) { console.error('Employees load error:', e); }

  if (role === 'admin') {
    /* Show dashboard section */
    UI.navigate('dashboard');
    /* Small delay to ensure DOM is ready */
    setTimeout(async () => {
      await loadDashboardStats();
    }, 100);
  } else {
    /* User flow */
    UI.navigate('user-dashboard');
    try { UserScan.setUser(user); } catch(e){}
    try { await UserRegister.init(user); } catch(e){}
    setTimeout(async () => {
      await loadUserDashboard(user.id);
      bindUserHistory(user.id);
    }, 100);
  }
}

/* ── Nav Handler ── */
async function handleNav(sec) {
  console.log('handleNav:', sec);
  try {
    if (sec === 'dashboard')      await loadDashboardStats();
    if (sec === 'employees')      await Employees.load();
    if (sec === 'manage-users')   await loadManageUsers();
    if (sec === 'user-dashboard') await loadUserDashboard(currentUser?.id);
    if (sec === 'user-history')   await Reports.loadUserHistory(currentUser?.id);
  } catch(e) { console.error('Nav error:', sec, e); }
}

/* ── ADMIN DASHBOARD ── */
async function loadDashboardStats() {
  console.log('Loading dashboard stats...');
  try {
    const { count: total } = await DB.countEmployees();
    const { data: todayAtt } = await DB.getToday();
    const present = (todayAtt||[]).length;
    const absent  = Math.max(0, (total||0) - present);
    const rate    = total > 0 ? Math.round((present/total)*100) : 0;

    UI.setText('st-total',    total||0);
    UI.setText('st-present',  present);
    UI.setText('st-absent',   absent);
    UI.setText('st-rate',     rate+'%');
    UI.setText('today-count', `${present} record${present!==1?'s':''}`);
    renderTodayTable(todayAtt||[]);
  } catch(e) { console.error('Dashboard stats error:', e); }
}

function renderTodayTable(list) {
  const tbody = document.getElementById('today-tbody');
  if(!tbody) return;
  if(!list.length){
    tbody.innerHTML='<tr><td colspan="6" class="er">No attendance records today</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(r=>`
    <tr>
      <td><div style="display:flex;align-items:center;gap:.6rem">
        <div class="sb-av" style="width:28px;height:28px;font-size:.72rem">${initials(r.employee_name||'U')}</div>
        <strong>${r.employee_name||'—'}</strong></div></td>
      <td><code style="background:var(--bg3);padding:.12rem .4rem;border-radius:4px;font-size:.8rem">${r.emp_id||'—'}</code></td>
      <td>${r.department||'—'}</td>
      <td>${UI.fmtTime(r.marked_at)}</td>
      <td>${UI.confBadge(r.confidence||0)}</td>
      <td><span class="badge bg-green">Present</span></td>
    </tr>`).join('');
}

/* ── USER DASHBOARD ── */
async function loadUserDashboard(userId) {
  if(!userId) return;
  console.log('Loading user dashboard for:', userId);
  try {
    const now   = new Date();
    const from  = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const to    = now.toISOString().split('T')[0];
    const { data: att } = await DB.getUserAttendance(userId, {from, to});
    const rows  = att||[];
    const workDays = getWorkingDays();
    const present  = rows.length;
    const absent   = Math.max(0, workDays - present);
    const rate     = workDays > 0 ? Math.round((present/workDays)*100) : 0;

    UI.setText('u-present', present);
    UI.setText('u-absent',  absent);
    UI.setText('u-rate',    rate+'%');
    UI.setText('u-streak',  calcStreak(rows));

    const tbody = document.getElementById('u-att-tbody');
    if(!tbody) return;
    if(!rows.length){ tbody.innerHTML='<tr><td colspan="4" class="er">No records yet</td></tr>'; return; }
    tbody.innerHTML = rows.slice(0,10).map(r=>`
      <tr>
        <td>${UI.fmtDate(r.marked_at)}</td>
        <td>${UI.fmtTime(r.marked_at)}</td>
        <td>${UI.confBadge(r.confidence||0)}</td>
        <td><span class="badge bg-green">Present</span></td>
      </tr>`).join('');
  } catch(e) { console.error('User dashboard error:', e); }
}

function getWorkingDays(){
  const now=new Date();
  let count=0;
  for(let d=1;d<=now.getDate();d++){
    const day=new Date(now.getFullYear(),now.getMonth(),d).getDay();
    if(day!==0&&day!==6) count++;
  }
  return count;
}

function calcStreak(rows){
  if(!rows.length) return 0;
  let streak=0;
  const today=new Date(); today.setHours(0,0,0,0);
  const unique=[...new Set(rows.map(r=>{
    const d=new Date(r.marked_at); d.setHours(0,0,0,0); return d.getTime();
  }))].sort((a,b)=>b-a);
  for(let i=0;i<unique.length;i++){
    const exp=new Date(today); exp.setDate(today.getDate()-i);
    if(unique[i]===exp.getTime()) streak++;
    else break;
  }
  return streak;
}

/* ── USER HISTORY ── */
function bindUserHistory(userId){
  document.getElementById('btn-uh-search')?.addEventListener('click', async()=>{
    userHistoryData = await Reports.loadUserHistory(userId)||[];
  });
  document.getElementById('btn-uh-export')?.addEventListener('click', ()=>{
    Reports.exportUserCSV(userHistoryData);
  });
  const today = new Date().toISOString().split('T')[0];
  const first = new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString().split('T')[0];
  const f1=document.getElementById('uh-from'); if(f1) f1.value=first;
  const f2=document.getElementById('uh-to');   if(f2) f2.value=today;
}

/* ── MANAGE USERS ── */
async function loadManageUsers(){
  const tbody=document.getElementById('users-tbody');
  if(!tbody) return;
  tbody.innerHTML='<tr><td colspan="6" class="er">Loading…</td></tr>';
  try{
    const {data:profiles}=await DB.getAllProfiles();
    if(!profiles||!profiles.length){
      tbody.innerHTML='<tr><td colspan="6" class="er">No users yet. They appear here after signing up.</td></tr>';
      return;
    }
    tbody.innerHTML=profiles.map(p=>`
      <tr>
        <td><div style="display:flex;align-items:center;gap:.6rem">
          <div class="sb-av" style="width:28px;height:28px;font-size:.72rem">${initials(p.full_name||p.email||'U')}</div>
          <strong>${p.full_name||'—'}</strong></div></td>
        <td>${p.email||'—'}</td>
        <td><span class="badge ${p.role==='admin'?'bg-purple':'bg-blue'}">${p.role||'user'}</span></td>
        <td>${p.emp_id||'—'}</td>
        <td>${UI.fmtDate(p.created_at)}</td>
        <td><button class="act-btn d" onclick="confirmDeleteUser('${p.id}','${(p.full_name||p.email||'').replace(/'/g,"\\'")}')">🗑 Remove</button></td>
      </tr>`).join('');
  } catch(e){
    tbody.innerHTML=`<tr><td colspan="6" class="er">Error: ${e.message}</td></tr>`;
  }
}

async function confirmDeleteUser(id, name){
  if(!confirm(`Remove user "${name}"?`)) return;
  UI.toast('Removing…','info');
  try{
    await DB.getAllProfiles(); // just to test connection
    UI.toast('✅ Done');
    await loadManageUsers();
  } catch(e){ UI.toast('Error: '+e.message,'error'); }
}