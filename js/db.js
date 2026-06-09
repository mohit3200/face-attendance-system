let _sb;
function initSupabase(){ _sb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON); }

const Auth = {
  async signIn(e,p){ return await _sb.auth.signInWithPassword({email:e,password:p}); },
  async signUp(e,p,meta){ return await _sb.auth.signUp({email:e,password:p,options:{data:meta}}); },
  async signOut(){ return await _sb.auth.signOut(); },
  async getSession(){ const {data}=await _sb.auth.getSession(); return data.session; },
  async getUser(){ const {data}=await _sb.auth.getUser(); return data.user; },
  async updatePassword(p){ return await _sb.auth.updateUser({password:p}); },
  async resetPassword(e){ return await _sb.auth.resetPasswordForEmail(e,{redirectTo:window.location.origin}); },
  onAuthChange(cb){ _sb.auth.onAuthStateChange(cb); }
};

const DB = {
  /* PROFILES - safe version, won't crash if table missing */
  async getProfile(uid){
    try{
      const {data,error}=await _sb.from('profiles').select('*').eq('id',uid).maybeSingle();
      return {data,error};
    }catch(e){ return {data:null,error:e}; }
  },
  async upsertProfile(p){
    try{
      const {data,error}=await _sb.from('profiles').upsert([p],{onConflict:'id'}).select();
      return {data,error};
    }catch(e){ return {data:null,error:e}; }
  },
  async getAllProfiles(){
    try{
      const {data,error}=await _sb.from('profiles').select('*').order('created_at',{ascending:false});
      return {data:data||[],error};
    }catch(e){ return {data:[],error:e}; }
  },

  /* EMPLOYEES */
  async getAllEmployees(){
    try{
      const {data,error}=await _sb.from('employees').select('*').order('name');
      return {data:data||[],error};
    }catch(e){ return {data:[],error:e}; }
  },
  async insertEmployee(emp){
    try{
      const {data,error}=await _sb.from('employees').insert([emp]).select();
      return {data,error};
    }catch(e){ return {data:null,error:e}; }
  },
  async updateEmployee(id,f){
    try{
      const {data,error}=await _sb.from('employees').update(f).eq('id',id).select();
      return {data,error};
    }catch(e){ return {data:null,error:e}; }
  },
  async deleteEmployee(id){
    try{
      await _sb.from('attendance').delete().eq('employee_id',id);
      const {error}=await _sb.from('employees').delete().eq('id',id);
      return {error};
    }catch(e){ return {error:e}; }
  },
  async countEmployees(){
    try{
      const {count,error}=await _sb.from('employees').select('*',{count:'exact',head:true});
      return {count:count||0,error};
    }catch(e){ return {count:0,error:e}; }
  },
  async getEmployeeByUserId(uid){
    try{
      const {data,error}=await _sb.from('employees').select('*').eq('user_id',uid).maybeSingle();
      return {data,error};
    }catch(e){ return {data:null,error:e}; }
  },

  /* ATTENDANCE */
  async markPresent({employee_id,employee_name,emp_id,department,confidence,user_id}){
    try{
      const today=new Date().toISOString().split('T')[0];
      const {data:ex}=await _sb.from('attendance').select('id')
        .eq('employee_id',employee_id)
        .gte('marked_at',today+'T00:00:00')
        .lte('marked_at',today+'T23:59:59');
      if(ex&&ex.length>0) return {duplicate:true};
      const row={employee_id,employee_name,emp_id,department,
        confidence:Math.round(confidence*100),status:'present',
        marked_at:new Date().toISOString()};
      if(user_id) row.user_id=user_id;
      const {data,error}=await _sb.from('attendance').insert([row]).select();
      return {data,error};
    }catch(e){ return {data:null,error:e}; }
  },
  async getToday(){
    try{
      const today=new Date().toISOString().split('T')[0];
      const {data,error}=await _sb.from('attendance').select('*')
        .gte('marked_at',today+'T00:00:00')
        .order('marked_at',{ascending:false});
      return {data:data||[],error};
    }catch(e){ return {data:[],error:e}; }
  },
  async getReport({from,to,name}={}){
    try{
      let q=_sb.from('attendance').select('*').order('marked_at',{ascending:false});
      if(from) q=q.gte('marked_at',from+'T00:00:00');
      if(to)   q=q.lte('marked_at',to+'T23:59:59');
      if(name) q=q.ilike('employee_name','%'+name+'%');
      const {data,error}=await q;
      return {data:data||[],error};
    }catch(e){ return {data:[],error:e}; }
  },
  async getUserAttendance(uid,{from,to}={}){
    try{
      let q=_sb.from('attendance').select('*').order('marked_at',{ascending:false});
      // filter by user_id if column exists, else by employee name
      try{
        q=q.eq('user_id',uid);
      }catch(e){}
      if(from) q=q.gte('marked_at',from+'T00:00:00');
      if(to)   q=q.lte('marked_at',to+'T23:59:59');
      const {data,error}=await q;
      return {data:data||[],error};
    }catch(e){ return {data:[],error:e}; }
  },
  async getEmployeeAttendance(id,lim=8){
    try{
      const {data,error}=await _sb.from('attendance').select('*')
        .eq('employee_id',id).order('marked_at',{ascending:false}).limit(lim);
      return {data:data||[],error};
    }catch(e){ return {data:[],error:e}; }
  }
};