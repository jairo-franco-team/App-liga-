// A verified Firebase identity must also be bound by the original CMS owner.
import {createHash} from 'node:crypto';
const lookup='https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyBBEtWQfLSN0DRz6fBn2HuKG7iWn4iFsMg';
export const schema='CREATE TABLE IF NOT EXISTS ljr_owner_backup (singleton boolean PRIMARY KEY CHECK(singleton), uid text NOT NULL, linked_by text NOT NULL, linked_at timestamptz NOT NULL DEFAULT now())';
export async function identity(token,expected,request=fetch){
 if(!expected||typeof token!=='string'||!/^[-_a-zA-Z0-9]+\.[-_a-zA-Z0-9]+\.[-_a-zA-Z0-9]+$/.test(token)||token.length>4000)return null;
 const r=await request(lookup,{method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
  headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})});
 if(!r.ok)return null;
 const users=(await r.json()).users;
 const u=users?.length===1?users[0]:null;
 if(!u?.localId||u.disabled||u.emailVerified!==true||typeof u.email!=='string')return null;
 if(createHash('sha256').update(u.email.trim().toLowerCase()).digest('hex')!==expected)return null;
 // Only accept the same verified address at login and now. Firebase validated the token above.
 let claims;
 try{claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString())}catch{return null}
 const now=Date.now()/1000;
 if(claims?.sub!==u.localId||claims.email_verified!==true||claims.email!==u.email||
    claims.firebase?.sign_in_provider!=='password'||!Number.isInteger(claims.auth_time)||
    claims.auth_time<now-900||claims.auth_time>now+60||claims.auth_time<Number(u.validSince||0))return null;
 return u.localId;
}
export function allowed(req){
 const route=req.route?.path;
 if(req.method==='GET')return ['/admin/notices','/admin/meetings'].includes(route);
 return req.method==='POST'&&route==='/admin/notices'&&
  Array.isArray(req.body?.channels)&&req.body.channels.length===1&&req.body.channels[0]==='app';
}
export function backupAccess(pool,expected,check=identity){
 return {
  async authorize(req,res,next){
   if(!allowed(req))return res.status(403).json({error:'Acción fuera del acceso de respaldo'});
   try{
    const uid=await check(req.get('Authorization').slice('Bearer respaldo.'.length),expected);
    if(!uid)return res.status(401).json({error:'Vuelve a entrar con el correo verificado.'});
    const result=await pool.query('SELECT linked_by FROM ljr_owner_backup WHERE singleton AND uid=$1',[uid]);
    if(!result.rowCount)return res.status(403).json({error:'Primero vincula el respaldo con la sesión del propietario.'});
    req.actor={role:'secretario',subject:result.rows[0].linked_by,owner:false,secondary:false,backup:true,permissions:['notices:read','notices:write','meetings:read']};
    return next();
   }catch{return res.status(503).json({error:'No se pudo comprobar el respaldo.'})}
  },
  async link(req,res){
   if(req.actor?.owner!==true||req.actor.backup)return res.status(403).json({error:'Solo el propietario puede gestionar el respaldo.'});
   try{
    if(req.method==='DELETE'){
     await pool.query('DELETE FROM ljr_owner_backup WHERE singleton AND linked_by=$1',[req.actor.subject]);
    }else{
     const uid=await check(req.body?.idToken,expected);
     if(!uid)return res.status(403).json({error:'Se requiere el correo verificado y autorizado de presidencia.'});
     const r=await pool.query('INSERT INTO ljr_owner_backup(singleton,uid,linked_by) VALUES(true,$1,$2) ON CONFLICT(singleton) DO UPDATE SET linked_at=now() WHERE ljr_owner_backup.uid=$1 AND ljr_owner_backup.linked_by=$2 RETURNING singleton',[uid,req.actor.subject]);
     if(!r.rowCount)return res.status(409).json({error:'Ya existe otra vinculación. Revócala primero.'});
    }
    res.json({ok:true});
   }catch{return res.status(503).json({error:'No se pudo actualizar el respaldo.'})}
  }
 };
}
