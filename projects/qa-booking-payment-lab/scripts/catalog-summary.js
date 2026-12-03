'use strict';
const fs=require('node:fs'),path=require('node:path');
const browsers=['chromium','firefox','webkit'];
const uiIds=new Set(['TC-FLIGHT-001','TC-HOTEL-001','TC-ESIM-001','TC-VISA-001','TC-TOUR-001','TC-SYSTEM-002','TC-SYSTEM-005','TC-SYSTEM-006','TC-SYSTEM-010']);
function readBrowser(report,browser){
  const matches=new Map();
  function visit(suite){
    for(const spec of suite.specs||[]){
      const id=/^(TC-[A-Z]+-\d+)\s*\|/.exec(spec.title)?.[1];
      if(!uiIds.has(id))continue;
      for(const t of spec.tests||[]){
        if(t.projectName!==browser)continue;
        const results=t.results||[];
        const pass=t.expectedStatus==='passed'&&t.status==='expected'&&results.length===1&&results[0].status==='passed';
        const list=matches.get(id)||[];list.push({pass,title:spec.title,status:t.status,result:results.map(r=>r.status)});matches.set(id,list);
      }
    }
    for(const child of suite.suites||[])visit(child);
  }
  for(const suite of report?.suites||[])visit(suite);
  return matches;
}
function summarize(api,reports,sha,gates){
  if(!api||api.sha!==sha||!Array.isArray(api.results)||api.results.length!==96||new Set(api.results.map(r=>r.id)).size!==96)throw Error('Missing or wrong-SHA 96-case API report');
  const byBrowser=Object.fromEntries(browsers.map(b=>[b,readBrowser(reports[b],b)]));
  const rows=api.results.map(r=>{
    if(r.status!=='UI_SEPARATE')return {...r,layer:'API/domain'};
    const evidence=Object.fromEntries(browsers.map(b=>[b,byBrowser[b].get(r.id)||[]]));
    const pass=uiIds.has(r.id)&&browsers.every(b=>evidence[b].length===1&&evidence[b][0].pass);
    return {...r,layer:'UI',status:pass?'PASS':'UI_INCOMPLETE',evidence};
  });
  for(const id of uiIds)if(!rows.some(r=>r.id===id&&r.layer==='UI'))throw Error('UI case missing or wrong layer: '+id);
  const counts={};for(const row of rows)counts[row.status]=(counts[row.status]||0)+1;
  const green=Object.values(gates).every(x=>x==='success');
  return {sha,counts,gates,passed:green&&counts.PASS===96,results:rows,scope:'Synthetic catalog assertions only; not manual execution, production acceptance, or full accessibility/security certification.'};
}
function main(){
  const dir=path.resolve(__dirname,'../reports'),e=path.join(dir,'catalog-evidence');
  const read=(name,file)=>{try{return JSON.parse(fs.readFileSync(path.join(e,name,file),'utf8'));}catch(err){console.error('Evidence unavailable:',name,err.message);return null;}};
  const api=read('qa-catalog-api','catalog-run.json'),reports=Object.fromEntries(browsers.map(b=>[b,read('qa-catalog-ui-'+b,'ui-results.json')]));
  const result=summarize(api,reports,process.env.GITHUB_SHA,{native:process.env.NATIVE_RESULT,browser:process.env.BROWSER_RESULT,stability:process.env.STABILITY_RESULT});
  const md=['# Unified catalog evidence','','SHA: '+result.sha,'',result.scope,'',...Object.entries(result.counts).map(([k,v])=>'- '+k+': '+v),'','| ID | Layer | Result |','|---|---|---|',...result.results.map(r=>'| '+r.id+' | '+r.layer+' | '+r.status+' |')].join('\n');
  fs.writeFileSync(path.join(dir,'catalog-summary.json'),JSON.stringify(result,null,2)+'\n');fs.writeFileSync(path.join(dir,'catalog-summary.md'),md+'\n');
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md+'\n');
  console.log(JSON.stringify({sha:result.sha,counts:result.counts,gates:result.gates,passed:result.passed}));process.exitCode=result.passed?0:1;
}
if(require.main===module)main();
module.exports={summarize,readBrowser,uiIds,browsers};
