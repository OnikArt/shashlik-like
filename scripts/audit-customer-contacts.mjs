// Read-only audit. Never merges, deletes or prints customer names or credentials.
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {customerPhone} from '../server/customer-profiles.js';
const args=process.argv.slice(2);let state;
if(args[0]==='--file'&&args[1])state=JSON.parse(await readFile(args[1],'utf8'));
else if(args[0]==='--database'&&process.env.SHASHLIK_AUDIT_DATABASE_URL){
 const client=new pg.Client({connectionString:process.env.SHASHLIK_AUDIT_DATABASE_URL});await client.connect();
 try{await client.query('BEGIN READ ONLY');const result=await client.query("SELECT data FROM app_state WHERE id='primary'");state=result.rows[0]?.data||{};await client.query('ROLLBACK');}finally{await client.end();}
}else throw Error('Use --file <backup.json> or --database with SHASHLIK_AUDIT_DATABASE_URL. Audit has no write mode.');
const mask=p=>p.replace(/(\+7)\d{6}(\d{4})/,'$1••••••$2');
function audit(rows){const groups=new Map(),invalid=[];for(const row of rows||[]){const phone=customerPhone(row.phone);if(!phone){invalid.push(String(row.id));continue;}if(!groups.has(phone))groups.set(phone,[]);groups.get(phone).push(String(row.id));}return{count:rows?.length||0,invalidIds:invalid,duplicateGroups:[...groups].filter(([,ids])=>ids.length>1).map(([phone,ids])=>({phoneMasked:mask(phone),ids}))};}
console.log(JSON.stringify({kind:'read-only; no automatic reconciliation',contacts:audit(state.customerContacts),legacyAccounts:audit(state.customerAccounts),grantCount:state.customerGrants?.length||0,note:'Several device grants may reference one contact. Grants are rights, not duplicate contacts. Legacy duplicate accounts require proof review; do not merge on a phone match.'},null,2));
