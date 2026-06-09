const AuthModule = (()=>{
  function bind(){
    document.getElementById('btn-login').addEventListener('click', login);
    document.getElementById('btn-signup').addEventListener('click', signup);
    document.getElementById('btn-logout').addEventListener('click', logout);
    document.getElementById('btn-forgot').addEventListener('click', e=>{ e.preventDefault(); showAuthTab('forgot'); });
    document.getElementById('btn-send-reset').addEventListener('click', sendReset);
    document.getElementById('btn-change-pass').addEventListener('click', changePass);
    ['l-email','l-pass'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{ if(e.key==='Enter') login(); }));
  }

  async function login(){
    const email=v('l-email'), pass=v('l-pass'), errEl=document.getElementById('l-err'), btn=document.getElementById('btn-login');
    errEl.classList.add('hidden');
    if(!email||!pass){ showErr(errEl,'Please fill all fields'); return; }
    btn.disabled=true; btn.textContent='Signing in…';
    const {data,error}=await Auth.signIn(email,pass);
    btn.disabled=false; btn.textContent='Sign In →';
    if(error){ showErr(errEl, friendlyError(error.message)); return; }
    await onLogin(data.user);
  }

  async function signup(){
    const name=v('s-name'), empid=v('s-empid'), email=v('s-email'), pass=v('s-pass');
    const errEl=document.getElementById('s-err'), sucEl=document.getElementById('s-suc'), btn=document.getElementById('btn-signup');
    errEl.classList.add('hidden'); sucEl.classList.add('hidden');
    if(!name||!email||!pass){ showErr(errEl,'Please fill all required fields'); return; }
    if(pass.length<6){ showErr(errEl,'Password must be at least 6 characters'); return; }
    if(email===CONFIG.ADMIN_EMAIL){ showErr(errEl,'This email is reserved for admin'); return; }
    btn.disabled=true; btn.textContent='Creating…';
    const {data,error}=await Auth.signUp(email,pass,{full_name:name,emp_id:empid,role:'user'});
    btn.disabled=false; btn.textContent='Create Account →';
    if(error){ showErr(errEl, friendlyError(error.message)); return; }
    sucEl.textContent='✅ Account created! Check your email to confirm, then sign in.';
    sucEl.classList.remove('hidden');
  }

  async function sendReset(){
    const email=v('fp-email'), errEl=document.getElementById('fp-err'), sucEl=document.getElementById('fp-suc'), btn=document.getElementById('btn-send-reset');
    errEl.classList.add('hidden'); sucEl.classList.add('hidden');
    if(!email){ showErr(errEl,'Enter your email'); return; }
    btn.disabled=true; btn.textContent='Sending…';
    const {error}=await Auth.resetPassword(email);
    btn.disabled=false; btn.textContent='Send Reset Link →';
    if(error){ showErr(errEl,error.message); return; }
    sucEl.textContent='✅ Reset link sent! Check your email.';
    sucEl.classList.remove('hidden');
  }

  async function changePass(){
    const np=v('cp-new'), cp=v('cp-confirm'), errEl=document.getElementById('cp-err'), sucEl=document.getElementById('cp-suc'), btn=document.getElementById('btn-change-pass');
    errEl.classList.add('hidden'); sucEl.classList.add('hidden');
    if(!np||!cp){ showErr(errEl,'Fill both fields'); return; }
    if(np!==cp){ showErr(errEl,"Passwords don't match"); return; }
    if(np.length<6){ showErr(errEl,'Min 6 characters'); return; }
    btn.disabled=true; btn.textContent='Updating…';
    const {error}=await Auth.updatePassword(np);
    btn.disabled=false; btn.textContent='Update Password';
    if(error){ showErr(errEl,error.message); return; }
    sucEl.textContent='✅ Password updated successfully!';
    sucEl.classList.remove('hidden');
    document.getElementById('cp-new').value='';
    document.getElementById('cp-confirm').value='';
    UI.toast('Password updated!');
  }

  async function onLogin(user){
    if(!user) return;
    const role = user.email===CONFIG.ADMIN_EMAIL ? 'admin' : (user.user_metadata?.role||'user');
    const name = user.user_metadata?.full_name || user.email.split('@')[0];
    UI.setUser(name, role);
    UI.setupNav(role);
    UI.showApp();
    if(role==='admin'){
      UI.navigate('dashboard');
    } else {
      UI.navigate('user-dashboard');
    }
    window.dispatchEvent(new CustomEvent('app-boot',{detail:{user,role}}));
  }

  async function logout(){
    await Auth.signOut();
    window.location.reload();
  }

  function v(id){ return document.getElementById(id)?.value.trim()||''; }
  function showErr(el,msg){ el.textContent=msg; el.classList.remove('hidden'); }
  function friendlyError(msg){
    if(msg.includes('Invalid login')) return 'Invalid email or password';
    if(msg.includes('Email not confirmed')) return 'Please confirm your email first';
    if(msg.includes('already registered')) return 'This email is already registered';
    return msg;
  }

  return { bind, onLogin };
})();