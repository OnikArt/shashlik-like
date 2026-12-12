import {randomUUID} from 'node:crypto';

// Claim briefly under the existing transaction, send outside it, then record results.
// A lease also prevents two running instances from delivering the same queued job.
export async function deliverOutbox({mutate,queue,prepare=entry=>({...entry}),deliver,record}){
 const leaseId=randomUUID(),now=Date.now();
 const {jobs}=await mutate(async store=>{
  const due=store[queue].filter(e=>Number(e.nextAttemptAt||0)<=now&&Number(e.leaseUntil||0)<=now).slice(0,3);
  if(!due.length)return{changed:false,jobs:[]};
  for(const entry of due){entry.leaseId=leaseId;entry.leaseUntil=now+120000;}
  return{jobs:due.map(entry=>({id:entry.id,payload:prepare(entry,store)}))};
 });
 if(!jobs.length)return;
 const results=await Promise.all(jobs.map(async job=>{try{return{...job,result:await deliver(job.payload)};}catch{return{...job,result:{sent:false}};}}));
 await mutate(async store=>{
  for(const job of results){
   const entry=store[queue].find(e=>e.id===job.id&&e.leaseId===leaseId);if(!entry)continue;
   if(job.result.sent){record?.(store,entry,job.result,job.payload);store[queue]=store[queue].filter(e=>e!==entry);}
   else{entry.attempts=Number(entry.attempts||0)+1;entry.nextAttemptAt=Date.now()+Math.min(1800000,60000*2**entry.attempts);delete entry.leaseId;delete entry.leaseUntil;if(entry.attempts>=6)store[queue]=store[queue].filter(e=>e!==entry);}
  }
  return{};
 });
}
