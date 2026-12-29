// Public web client configuration. No admin credentials or stored Firebase sessions.
const base='https://identitytoolkit.googleapis.com/v1/accounts:';
const webKey='AIzaSyBBEtWQfLSN0DRz6fBn2HuKG7iWn4iFsMg';
export function emailClient(request=globalThis.fetch){
 async function post(action,body){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),18000);
  try{
   const res=await request(base+action+'?key='+webKey,{
    method:'POST',headers:{'Content-Type':'application/json','X-Firebase-Locale':'es'},
    body:JSON.stringify(body),credentials:'omit',redirect:'error',cache:'no-store',
    referrerPolicy:'strict-origin',signal:ctrl.signal
   });
   const data=await res.json();
   if(!res.ok||data.error){
    const error=new Error('Firebase Auth');
    error.code=String(data.error?.message||'ERROR').split(/[: ]/)[0];
    throw error;
   }
   return data;
  }finally{clearTimeout(timer)}
 }
 async function reset(email){
  try{await post('sendOobCode',{requestType:'PASSWORD_RESET',email})}
  catch(e){if(e.code!=='EMAIL_NOT_FOUND')throw e}
 }
 const verify=idToken=>post('sendOobCode',{requestType:'VERIFY_EMAIL',idToken});
 const upload=(idToken,{name,alias})=>post('update',{idToken,displayName:JSON.stringify([name,alias]),returnSecureToken:false});
 async function create(email,password,profile){
  const {idToken,localId}=await post('signUp',{email,password,returnSecureToken:true});
  if(!idToken||!localId)throw Error();
  const [save,mail]=await Promise.allSettled([upload(idToken,profile),verify(idToken)]);
  return {uid:localId,email,uploaded:save.status==='fulfilled',sent:mail.status==='fulfilled'};
 }
 async function access(email,password,action='login',profile,newEmail){
  const {idToken,localId}=await post('signInWithPassword',{email,password,returnSecureToken:true});
  if(!idToken||!localId)throw Error();
  const {users}=await post('lookup',{idToken}),user=users?.[0];
  if(!user||user.localId!==localId||user.email?.toLowerCase()!==email||
    (profile?.cloud&&profile.cloud.uid!==localId))throw Error();
  if(!user.emailVerified){
   if(action==='resend'){await verify(idToken);return {sent:true}}
   throw Object.assign(Error(),{code:'UNVERIFIED'});
  }
  if(action==='resend')return {sent:false};
  if(action==='change-email'){
   if(profile?.cloud?.uid!==localId||!newEmail||newEmail===email)throw Error();
   await post('sendOobCode',{requestType:'VERIFY_AND_CHANGE_EMAIL',idToken,newEmail});
   return {sent:true};
  }
  if(action==='upload')await upload(idToken,profile);
  let name='',alias='';
  try{
   const parts=JSON.parse(user.displayName);
   if(Array.isArray(parts)&&parts.every(x=>typeof x==='string'))[name,alias]=parts;
  }catch{}
  return {uid:localId,email,name,alias};
 }
 return {create,access,reset};
}
