/* Android FCM: opt-in por instalación, autenticación por secreto aleatorio
 * de 256 bits, baja autenticada y envío privado únicamente desde el scheduler.
 * No se acepta ninguna autorización de envío suministrada por el cliente.
 */
import {createHash} from 'node:crypto';
import {createFcmTransport,validateFcmServerAccount} from './fcm-delivery.mjs';

export const FCM_PROJECT_ID='liga-juventino-rosas-avisos';
const DEVICE_TOKEN=/^[A-Za-z0-9:_-]{32,2048}$/;
const INSTALL_SECRET=/^[A-Za-z0-9_-]{43}$/;
const digest=value=>createHash('sha256').update(value).digest('hex');
const fail=(status,message)=>({status,body:{error:message}});

export function initLeagueFcm(env,fetchImpl=fetch){
 // Ausencia de bandera o credenciales deja FCM inactivo, sin romper Web Push.
 if(env.ENABLE_FCM!=='true'||!env.FIREBASE_SERVICE_ACCOUNT_JSON)return null;
 try{
  const account=validateFcmServerAccount(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if(account.projectId!==FCM_PROJECT_ID)return null;
  return createFcmTransport({serviceAccount:env.FIREBASE_SERVICE_ACCOUNT_JSON,fetchImpl});
 }catch{return null}
}

export function installationKey(authorization){
 const match=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(String(authorization||''));
 if(!match||!INSTALL_SECRET.test(match[1]))return null;
 // Require canonical base64url encoding of exactly 32 bytes.
 const raw=Buffer.from(match[1],'base64url');
 if(raw.length!==32||raw.toString('base64url')!==match[1])return null;
 return digest(raw);
}

export function validateEnrollment(authorization,body,normalizePreferences){
 const key=installationKey(authorization);
 if(!key)return fail(401,'Credencial de instalación necesaria');
 if(body?.consent!==true)return fail(400,'Se requiere consentimiento explícito para avisos Android');
 if(typeof body.token!=='string'||!DEVICE_TOKEN.test(body.token))return fail(400,'Token Android no válido');
 const pref=body.preferences??{};
 if(typeof pref!=='object'||Array.isArray(pref))return fail(400,'Preferencias Android no válidas');
 try{return {key,token:body.token,preferences:normalizePreferences(pref)}}
 catch{return fail(400,'Preferencias Android no válidas')}
}

export function createFcmEnrollment({pool,enabled,normalizePreferences}){
 return {
  async subscribe(authorization,body){
   if(!enabled)return fail(503,'Push remoto Android no configurado');
   const input=validateEnrollment(authorization,body,normalizePreferences);
   if(input.status)return input;
   try{
    // Never transfer an existing token to another installation. The unique
    // token constraint makes that check atomic, including concurrent requests.
    await pool.query(`INSERT INTO ljr_fcm_subscriptions(installation_key,token,category,preferences)
       VALUES($1,$2,$3,$4)
       ON CONFLICT(installation_key) DO UPDATE SET token=EXCLUDED.token,
       category=EXCLUDED.category,preferences=EXCLUDED.preferences,updated_at=now()`,
      [input.key,input.token,input.preferences.category,JSON.stringify(input.preferences)]);
    return {status:201,body:{ok:true,active:true}};
   }catch(error){
    // Do not expose database errors that could contain a raw FCM token.
    if(error?.code==='23505')return fail(409,'No se puede asociar ese dispositivo');
    return fail(503,'No se pudo guardar la suscripción Android');
   }
  },
  async unsubscribe(authorization){
   const key=installationKey(authorization);
   if(!key)return fail(401,'Credencial de instalación necesaria');
   try{
    await pool.query('DELETE FROM ljr_fcm_subscriptions WHERE installation_key=$1',[key]);
    return {status:200,body:{ok:true,active:false}};
   }catch{return fail(503,'No se pudo retirar la suscripción Android')}
  }
 };
}

export function registerFcmEnrollmentRoutes({app,throttle,enrollment}){
 app.post('/api/fcm/subscribe',throttle,async(req,res)=>{
  const result=await enrollment.subscribe(req.get('Authorization'),req.body);
  res.status(result.status).json(result.body);
 });
 // Always permit revocation, even when the transport has been disabled.
 app.post('/api/fcm/unsubscribe',throttle,async(req,res)=>{
  const result=await enrollment.unsubscribe(req.get('Authorization'));
  res.status(result.status).json(result.body);
 });
}

// Private worker only. The caller uses the existing durable per-recipient
// delivery-log reservation before network I/O, never retries reserved sends.
export async function dispatchFcmNotice({pool,transport,job,matchPreferences,onceLog,logStatus}){
 if(!transport||!job.channels?.includes('push')||!Number.isInteger(job.revision))return 0;
 let attempted=0,cursor='';
 while(true){
  const batch=await pool.query(`SELECT installation_key,category,preferences
   FROM ljr_fcm_subscriptions WHERE installation_key>$1
   ORDER BY installation_key LIMIT 100`,[cursor]);
  if(!batch.rowCount)break;
  for(const candidate of batch.rows){
   cursor=candidate.installation_key;
   if(!matchPreferences(candidate,job))continue;
   const log=await onceLog(job.id,'fcm',candidate.installation_key);
   if(!log.inserted)continue;
   const db=await pool.connect();
   let outcome='skipped',errorMessage='';
   try{
    await db.query('BEGIN');
    // Check the exact current revision and the corresponding audit event.
    // Lock the consent row until send finishes so a completed revocation
    // cannot be followed by a fresh delivery to the revoked token.
    const approved=await db.query(`SELECT n.id,n.title,n.body,n.status,n.approved_at,n.approved_by,
      n.category,n.notice_type,n.team,n.field
      FROM ljr_scheduled_notices n
      WHERE n.id=$1 AND n.revision=$2 AND n.status='processing'
       AND n.approved_at IS NOT NULL AND n.approved_by IS NOT NULL AND n.send_at<=now()
       AND 'push'=ANY(n.channels)
       AND EXISTS(SELECT 1 FROM ljr_admin_audit a WHERE a.target=n.id
          AND a.actor=n.approved_by AND a.action='notices:approve'
          AND a.detail->>'revision'=n.revision::text)`,[job.id,job.revision]);
    const subscription=await db.query(`SELECT installation_key,token,category,preferences
      FROM ljr_fcm_subscriptions WHERE installation_key=$1 FOR UPDATE`,[candidate.installation_key]);
    const notice=approved.rows[0],recipient=subscription.rows[0];
    if(notice&&recipient&&matchPreferences(recipient,notice)){
     attempted++;
     try{
      const result=await transport.sendApproved({notice,token:recipient.token,
       approvalVerified:true,subscriptionVerified:true});
      if(result?.accepted!==true)throw Error('FCM no confirmó aceptación');
      outcome='sent';
     }catch(error){
      outcome='failed';
      // Provider details may contain credentials or tokens. Record only status.
      errorMessage=Number.isInteger(error?.status)?'FCM HTTP '+error.status:'FCM no disponible';
      if(error?.unregistered===true)
       await db.query('DELETE FROM ljr_fcm_subscriptions WHERE installation_key=$1 AND token=$2',
        [recipient.installation_key,recipient.token]);
     }
    }
    await db.query('COMMIT');
   }catch{
    await db.query('ROLLBACK').catch(()=>{});
    outcome='failed';errorMessage='No se pudo verificar el envío FCM';
   }finally{db.release()}
   await logStatus(job.id,'fcm',log.key,outcome,'',errorMessage);
  }
  if(batch.rows.length<100)break;
 }
 return attempted;
}
