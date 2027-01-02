import {test} from 'node:test';
import assert from 'node:assert/strict';
import {agenda,agendaSchema} from '../server/notifications/private-agenda.mjs';
const draft={kind:'junta',title:'Primera',body:'Campo 1',when:'2027-01-03T10:00:00.000Z',id:'02052b1b-d205-4c57-8b79-b14b0acc4c51',revision:0};
async function call(body,auth='Bearer agenda.test',valid=true,count=1,digest='a'.repeat(64)){
 const sql=[];let status=200;
 const handler=agenda({query:async(q,params)=>{sql.push([q,params]);return {rowCount:count,rows:[]}}},digest,async(t,d)=>valid&&t==='test'&&d===digest?'profile1':null);
 await handler({method:body?'POST':'GET',get:()=>auth,body},{status(n){status=n;return this},json(){}});
 return {sql,status};
}
test('deny users without the authorized verified profile',async()=>{
 for(const a of ['','Bearer respaldo.test','Bearer test','Bearer agenda.invalid'])assert.deepEqual(await call(draft,a),{sql:[],status:401});
 assert.equal((await call(draft,undefined,false)).status,401);
 assert.equal((await call(draft,undefined,true,1,'')).status,503);
});
test('private agenda stays isolated from roles, notifications and meetings',async()=>{
 assert.match(agendaSchema,/PRIMARY KEY\(uid,id\)/);
 for(const body of [undefined,{...draft,uid:'other',owner:true},{...draft,revision:1}]){
  const {sql,status}=await call(body);assert.equal(status,200);assert.equal(sql.length,1);
  const [[q,params]]=sql;assert.equal(params[0],'profile1');assert.match(q,/ljr_private_agenda/);
  assert.doesNotMatch(q,/ljr_(?!private_agenda)/);if(!body||body.revision)assert.match(q,/WHERE uid=\$1/);
 }
});
test('reject invalid drafts, stale revisions and duplicate inserts',async()=>{
 for(const edit of [{title:' '},{body:'a'.repeat(701)},{when:'2027-02-30T10:00:00.000Z'},{revision:-1},{kind:'send'},{id:'bad'}])
 assert.deepEqual(await call({...draft,...edit}),{sql:[],status:400});
 for(const revision of [0,1])assert.equal((await call({...draft,revision},undefined,true,0)).status,409);
});
