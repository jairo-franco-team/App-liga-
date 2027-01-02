import {identity} from './backup-access.mjs';
export const agendaSchema=`CREATE TABLE IF NOT EXISTS ljr_private_agenda (
 uid text NOT NULL, id uuid NOT NULL, kind text NOT NULL CHECK(kind IN ('aviso','junta')),
 title varchar(120) NOT NULL, body varchar(700) NOT NULL, starts_at timestamptz NOT NULL,
 revision integer NOT NULL DEFAULT 1, PRIMARY KEY(uid,id))`;
const uuid=/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
export function agenda(pool,digest,verify=identity){
 return async(req,res)=>{
  if(!/^[a-f0-9]{64}$/.test(digest||''))return res.status(503).json({error:'Agenda sin configurar.'});
  const token=/^Bearer agenda\.([^\s]+)$/.exec(req.get('Authorization')||'')?.[1];
  try{
   const uid=token&&await verify(token,digest);
   if(!uid)return res.status(401).json({error:'Entra con el correo autorizado y verificado en tu perfil de la Liga.'});
   const columns='id,kind,title,body,starts_at AS "when",revision';
   if(req.method==='GET'){
    const r=await pool.query('SELECT '+columns+' FROM ljr_private_agenda WHERE uid=$1 ORDER BY starts_at DESC,id',[uid]);
    return res.json({items:r.rows});
   }
   const {id,kind,title,body,when,revision}=req.body||{};
   if(![id,kind,title,body,when].every(x=>typeof x==='string'&&x.trim())||!uuid.test(id)||
    !['aviso','junta'].includes(kind)||title.length>120||body.length>700||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(when)||!Number.isFinite(Date.parse(when))||
    new Date(when).toISOString()!==when||!Number.isSafeInteger(revision)||revision<0)
     return res.status(400).json({error:'Revisa el título, el texto y la fecha.'});
   const args=[uid,id,kind,title.trim(),body.trim(),when];
   const r=revision===0
    ?await pool.query('INSERT INTO ljr_private_agenda(uid,id,kind,title,body,starts_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING '+columns,args)
    :await pool.query('UPDATE ljr_private_agenda SET kind=$3,title=$4,body=$5,starts_at=$6,revision=revision+1 WHERE uid=$1 AND id=$2 AND revision=$7 RETURNING '+columns,[...args,revision]);
   if(!r.rowCount)return res.status(409).json({error:'El borrador cambió. Copia tus cambios y actualiza la lista antes de editarlo otra vez.'});
   res.json({item:r.rows[0]});
  }catch{return res.status(503).json({error:'No se pudo consultar la agenda. Vuelve a intentarlo.'})}
 };
}
