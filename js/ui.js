/* ── GLOBAL HELPERS ── */
function togglePw(id,btn){
  const el=document.getElementById(id);
  el.type=el.type==='password'?'text':'password';
  btn.textContent=el.type==='password'?'👁':'🙈';
}
function closeModal(id){ document.getElementById(id)?.classList.add('hidden'); }
function showAuthTab(tab){
  document.querySelectorAll('.auth-pane').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.atab').forEach(b=>b.classList.remove('active'));
  document.getElementById('tab-'+tab)?.classList.add('active');
  document.querySelector(`.atab[data-tab="${tab}"]`)?.classList.add('active');
}

const UI = {
  _toastTimer: null,

  toast(msg, type='success', dur=3200){
    const el=document.getElementById('toast');
    if(!el) return;
    el.textContent=msg;
    el.className='toast '+type;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer=setTimeout(()=>el.classList.add('hidden'),dur);
  },

  setText(id,val){
    const el=document.getElementById(id);
    if(el) el.textContent=val;
  },

  show(id){ document.getElementById(id)?.classList.remove('hidden'); },
  hide(id){ document.getElementById(id)?.classList.add('hidden'); },

  setSplash(msg,pct){
    const m=document.getElementById('splash-msg');
    const f=document.getElementById('splash-fill');
    if(m) m.textContent=msg;
    if(f) f.style.width=pct+'%';
  },

  hideSplash(){
    const sp=document.getElementById('splash');
    if(!sp) return;
    sp.style.opacity='0';
    setTimeout(()=>sp.classList.add('hidden'),500);
  },

  showAuth(){
    document.getElementById('page-app')?.classList.add('hidden');
    document.getElementById('page-auth')?.classList.remove('hidden');
  },

  showApp(){
    document.getElementById('page-auth')?.classList.add('hidden');
    document.getElementById('page-app')?.classList.remove('hidden');
  },

  navigate(sec){
    console.log('Navigating to sec:', sec);

    // Hide all sections
    document.querySelectorAll('.sec').forEach(s=>{
      s.classList.remove('active');
      s.style.display='none';
    });

    // Show target section
    const el=document.getElementById('sec-'+sec);
    if(el){
      el.classList.add('active');
      el.style.display='block';
      console.log('Found section: sec-'+sec);
    } else {
      console.warn('Section NOT found: sec-'+sec);
    }

    // Update nav highlight
    document.querySelectorAll('.ni').forEach(n=>n.classList.remove('active'));
    document.querySelector(`.ni[data-sec="${sec}"]`)?.classList.add('active');
  },

  setupNav(role){
    const adminNav=document.getElementById('nav-admin');
    const userNav=document.getElementById('nav-user');
    if(adminNav) adminNav.classList.add('hidden');
    if(userNav)  userNav.classList.add('hidden');
    if(role==='admin' && adminNav) adminNav.classList.remove('hidden');
    else if(userNav) userNav.classList.remove('hidden');
  },

  setUser(name,role){
    UI.setText('sb-name', name||'User');
    UI.setText('sb-role', role==='admin'?'Administrator':'Employee');
    const av=document.getElementById('sb-av');
    if(av) av.textContent=initials(name);
  },

  fmtTime(iso){
    if(!iso) return '—';
    return new Date(iso).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
  },
  fmtDate(iso){
    if(!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
  },
  confBadge(pct){
    if(pct>=80) return `<span class="badge bg-green">${pct}%</span>`;
    if(pct>=60) return `<span class="badge bg-yellow">${pct}%</span>`;
    return `<span class="badge bg-red">${pct}%</span>`;
  }
};

function initials(name){
  if(!name) return 'U';
  return name.trim().split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
}

/* Auth tab switching */
document.querySelectorAll('.atab').forEach(btn=>{
  btn.addEventListener('click',()=>showAuthTab(btn.dataset.tab));
});

/* Sidebar nav clicks */
document.addEventListener('click', e=>{
  const ni=e.target.closest('.ni[data-sec]');
  if(!ni) return;
  e.preventDefault();
  const sec=ni.dataset.sec;
  UI.navigate(sec);
  window.dispatchEvent(new CustomEvent('nav',{detail:sec}));
});