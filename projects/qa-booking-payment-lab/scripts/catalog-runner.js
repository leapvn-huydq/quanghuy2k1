'use strict';
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'reports');fs.mkdirSync(dir,{recursive:true});
const csv=fs.readFileSync(path.join(root,'docs/b2c-test-cases/test-cases.csv'),'utf8');
const rows=csv.trim().split(/\r?\n/).slice(1).map(line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replace(/""/g,'"')));
if(rows.length!==96||new Set(rows.map(r=>r[0])).size!==96||rows.some(r=>r.length!==12))throw Error('Catalog schema/ID mismatch');
const legacy={'TC-FLIGHT-002':'TC-BOOK-001','TC-HOTEL-002':'TRAVEL-001','TC-HOTEL-003':'TRAVEL-003','TC-HOTEL-005':'TRAVEL-002','TC-HOTEL-006':'TRAVEL-004','TC-HOTEL-007':'TRAVEL-004','TC-HOTEL-010':'TRAVEL-005','TC-ESIM-002':'TRAVEL-008','TC-VISA-002':'TRAVEL-010','TC-TOUR-002':'TRAVEL-012','TC-TOUR-003':'TRAVEL-013','TC-TOUR-004':'TRAVEL-012','TC-TOUR-006':'TRAVEL-015','TC-SYSTEM-004':'TRAVEL-018'};
const ui=new Set(['TC-FLIGHT-001','TC-HOTEL-001','TC-ESIM-001','TC-VISA-001','TC-TOUR-001','TC-SYSTEM-002','TC-SYSTEM-005','TC-SYSTEM-006','TC-SYSTEM-010']);
const partial={'TC-FLIGHT-014':'Void state and stock only; no independent flight refund ledger','TC-FLIGHT-016':'Ticket linkage and simulated collection; no external charge ledger','TC-VISA-008':'Checklist reference updated; no version history','TC-VISA-009':'Withdrawal state only; refund policy not evaluated','TC-VISA-010':'Response minimization only; not a complete privacy/security audit','TC-PAYMENT-010':'Internal ledger balance only; no external statement discrepancy','TC-ORD-003':'Owned order history only; no filter','TC-ORD-004':'JSON voucher reference only; no document download or dates','TC-SYSTEM-010':'Keyboard focus and submission only; not full accessibility conformance'};
const run=spawnSync(process.execPath,['--test','--test-reporter=tap',...require('./test-files')],{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024});
const out=(run.stdout||'')+(run.stderr||'');fs.writeFileSync(path.join(dir,'catalog-run.tap'),out);
const evidence=new Map();
for(const line of out.split(/\r?\n/)){const m=/^(not ok|ok) \d+ - ((?:TC-[A-Z]+-\d+|TRAVEL-\d+))(?:\s|$)/.exec(line);if(!m)continue;const key=m[2];if(evidence.has(key))throw Error('Duplicate automation ID '+key);evidence.set(key,{status:m[1]==='ok'&&!/# (?:SKIP|TODO)/i.test(line)?'PASS':'FAIL',line});}
const results=rows.map(([id,module,priority,title,...rest])=>{const key=legacy[id]||id,e=evidence.get(key),note=partial[id]||null;return {id,module,priority,title,automation:e?key:ui.has(id)?id:null,status:e?(e.status==='PASS'&&note?'PARTIAL_PASS':e.status):ui.has(id)?'UI_SEPARATE':rest[6]==='Planned'?'BLOCKED_FEATURE':'NOT_AUTOMATED',note,evidence:e?.line||null};});
const counts={};for(const x of results)counts[x.status]=(counts[x.status]||0)+1;
const failed=run.status!==0||results.some(x=>x.status==='FAIL')||Object.values(legacy).some(id=>!evidence.has(id));
const md=['# Catalog execution (API/domain; browser evidence separate)','','Build: '+(process.env.GITHUB_SHA||'local'),'','Full PASS means mapped assertions passed; PARTIAL_PASS is not a full case sign-off. UI_SEPARATE requires the browser artifacts.','',...Object.entries(counts).map(([k,v])=>'- '+k+': '+v),'','| ID | Result | Automation | Limitation |','|---|---|---|---|',...results.map(x=>'| '+x.id+' | '+x.status+' | '+(x.automation||'—')+' | '+(x.note||'—')+' |')].join('\n');
fs.writeFileSync(path.join(dir,'catalog-run.json'),JSON.stringify({sha:process.env.GITHUB_SHA||null,counts,results},null,2));fs.writeFileSync(path.join(dir,'catalog-run.md'),md);
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md+'\n');console.log(counts);process.exitCode=failed?1:0;
