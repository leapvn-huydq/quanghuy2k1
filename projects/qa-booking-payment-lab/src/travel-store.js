'use strict';
// Optional single-process SQLite snapshot store for the synthetic travel lab.
// No real payment, identity, passport or supplier data. Sessions intentionally expire on restart.
function attachStore(filename,travel,accounts){
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(filename);
  db.exec('CREATE TABLE IF NOT EXISTS travel_state (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)');
  const read=db.prepare('SELECT payload FROM travel_state WHERE id=1');
  const write=db.prepare('INSERT INTO travel_state(id,payload) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload');
  const fields=['stock','orders','events','ledger','gatewayEvents','cancelledDepartures'];
  function snapshot(){return JSON.stringify({travel:Object.fromEntries(fields.map(k=>[k,[...travel[k]]])),users:[...accounts.users].map(([k,u])=>[k,{...u,hash:u.hash.toString('hex')}])});}
  function restore(raw){const state=JSON.parse(raw);for(const k of fields)travel[k]=new Map(state.travel[k]||[]);accounts.users=new Map(state.users.map(([k,u])=>[k,{...u,hash:Buffer.from(u.hash,'hex')}]));}
  const row=read.get();if(row)restore(row.payload);
  let depth=0;
  function wrap(obj,key){const original=obj[key].bind(obj);obj[key]=(...args)=>{
    if(depth)return original(...args);
    const before=snapshot();depth++;
    try{const result=original(...args);write.run(snapshot());return result;}
    catch(e){restore(before);throw e;}finally{depth--;}
  };}
  for(const k of ['create','pay','cancel','refund','partialRefund','cancelUnusedEsim','amendVisa','activate','topup','consume','expire','withdraw','amend','changeReservation','cancelWithFee','reviewVisa','provision','recordGatewayCapture','reconcileGateway','operatorCancel'])wrap(travel,k);
  wrap(accounts,'register');wrap(accounts,'resetPassword');
  return db;
}
module.exports={attachStore};
