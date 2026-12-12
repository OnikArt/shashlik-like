import {spawn} from 'node:child_process';
import path from 'node:path';
import {appendFileSync,writeFileSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
const folder=process.env.QA_REVIEW_DIR||'review/product/fixes-2026-12-11';
const results=[];
for(const script of ['lint','typecheck','test','build']){
 const started=Date.now();const npm=process.env.npm_execpath||path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');const child=spawn(process.execPath,[npm,script==='test'?'test':'run',...(script==='test'?[]:[script])],{stdio:['ignore','pipe','pipe']});const log=`${folder}/${script}.log`;writeFileSync(log,'');
 child.stdout.on('data',c=>appendFileSync(log,c));child.stderr.on('data',c=>appendFileSync(log,c));
 const code=await new Promise(r=>child.on('close',r));results.push({script,code,durationMs:Date.now()-started});console.log(JSON.stringify(results.at(-1)));
 await writeFile(`${folder}/checks.json`,JSON.stringify(results,null,2));if(code!==0)process.exit(code||1);
}
