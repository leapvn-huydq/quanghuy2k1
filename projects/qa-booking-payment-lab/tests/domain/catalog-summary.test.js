'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {summarize,uiIds,browsers}=require('../../scripts/catalog-summary');
function fixture(){
 const api={sha:'fixture-sha',results:[...Array.from(uiIds,id=>({id,status:'UI_SEPARATE'})),...Array.from({length:87},(_,i)=>({id:'TC-FIXTURE-'+i,status:'PASS'}))]};
 const reports=Object.fromEntries(browsers.map(b=>[b,{suites:[{suites:[{specs:Array.from(uiIds,id=>({title:id+' | scoped check',tests:[{projectName:b,expectedStatus:'passed',status:'expected',results:[{status:'passed'}]}]}))}]}]}]));
 return {api,reports,gates:{native:'success',browser:'success',stability:'success'}};
}
test('CATALOG-SUMMARY-001 | all three browser reports and API pass',()=>{const {api,reports,gates}=fixture();const r=summarize(api,reports,api.sha,gates);assert.equal(r.passed,true);assert.deepEqual(r.counts,{PASS:96});});
test('CATALOG-SUMMARY-002 | missing or skipped browser case cannot pass',()=>{const {api,reports,gates}=fixture();delete reports.webkit;assert.equal(summarize(api,reports,api.sha,gates).counts.UI_INCOMPLETE,9);reports.webkit=fixture().reports.webkit;reports.webkit.suites[0].suites[0].specs[0].tests[0].results[0].status='skipped';const r=summarize(api,reports,api.sha,gates);assert.equal(r.passed,false);assert.equal(r.counts.UI_INCOMPLETE,1);});
test('CATALOG-SUMMARY-003 | mismatched SHA and duplicate browser result rejected',()=>{const {api,reports,gates}=fixture();assert.throws(()=>summarize(api,reports,'other-sha',gates),/wrong-SHA/);const specs=reports.firefox.suites[0].suites[0].specs;specs.push(specs[0]);assert.equal(summarize(api,reports,api.sha,gates).passed,false);});
test('CATALOG-SUMMARY-004 | cancelled stability and failed native case block signoff',()=>{const {api,reports,gates}=fixture();assert.equal(summarize(api,reports,api.sha,{...gates,stability:'cancelled'}).passed,false);api.results.at(-1).status='FAIL';assert.equal(summarize(api,reports,api.sha,gates).passed,false);});
