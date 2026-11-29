'use strict';
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const csv=fs.readFileSync(path.join(root,'docs/b2c-test-cases/test-cases.csv'),'utf8');
const rows=csv.trim().split(/\r?\n/).slice(1).map(line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replace(/""/g,'"')));
const mapping={'TC-HOTEL-002':'TRAVEL-001','TC-HOTEL-003':'TRAVEL-003','TC-HOTEL-005':'TRAVEL-002','TC-HOTEL-006':'TRAVEL-004','TC-HOTEL-007':'TRAVEL-004','TC-HOTEL-010':'TRAVEL-005','TC-ESIM-002':'TRAVEL-008','TC-ESIM-009':'TRAVEL-009','TC-ESIM-011':'TC-ESIM-011','TC-VISA-002':'TRAVEL-010','TC-TOUR-002':'TRAVEL-012','TC-TOUR-003':'TRAVEL-013','TC-TOUR-004':'TRAVEL-012','TC-TOUR-006':'TRAVEL-015','TC-SYSTEM-004':'TRAVEL-018'};
const results=[];let failed=false;
for(const row of rows){const [id,module,priority,title]=row;const pattern=mapping[id];let status=row[10]==='Planned'?'BLOCKED_FEATURE':'NOT_AUTOMATED',evidence='';
 if(pattern){const run=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-name-pattern=^'+pattern+'(?: |$)','tests/api/travel.test.js','tests/api/after-sales.test.js'],{cwd:root,encoding:'utf8',timeout:30000});const out=(run.stdout||'')+(run.stderr||'');const matched=out.split(/\r?\n/).some(l=>l.startsWith('ok ')&&l.includes(pattern)&&!l.includes('# SKIP'));status=run.status===0&&matched?'PASS':'FAIL';evidence=out;failed||=status==='FAIL';}
 results.push({id,module,priority,title,status,automation:pattern||null,evidence});}
const counts={};for(const r of results)counts[r.status]=(counts[r.status]||0)+1;
const dir=path.join(root,'reports');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'catalog-run.json'),JSON.stringify({sha:process.env.GITHUB_SHA||null,counts,results},null,2));
const md=['# Catalog execution','',...Object.entries(counts).map(([k,v])=>'- '+k+': '+v),'','| ID | Result | Automation |','|---|---|---|',...results.map(r=>'| '+r.id+' | '+r.status+' | '+(r.automation||'—')+' |')].join('\n');
fs.writeFileSync(path.join(dir,'catalog-run.md'),md);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md+'\n');console.log(counts);process.exitCode=failed?1:0;
