'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {withServer,post}=require('../helpers/test-server');
const root='/api/travel';
async function req(b,path,data,status=200){const res=await post(b,root+path,data);assert.equal(res.status,status);return res.json();}
async function order(b,p){const o=await req(b,'/orders',{quantity:1,customerRef:'DEMO-QA',...p},201);await req(b,'/demo/payment',{orderId:o.id,status:'PAID'});return '/orders/'+o.id;}
test('TC-ESIM-011 | usage decreases',()=>withServer(async b=>{const path=await order(b,{productId:'ESIM-JP-01',compatible:true});await req(b,path+'/activate',{});assert.equal((await req(b,path+'/consume',{gb:1})).remainingGb,4);await req(b,path+'/consume',{gb:5},400);}));
test('AFTER-ESIM-001 | synthetic topup reference replay',()=>withServer(async b=>{const path=await order(b,{productId:'ESIM-JP-01',compatible:true});await req(b,path+'/activate',{});const p={gb:2,reference:'DEMO-TOPUP-1'};await req(b,path+'/topup',p);await req(b,path+'/topup',p);await req(b,path+'/topup',{...p,gb:3},409);assert.equal((await req(b,path+'/consume',{gb:1})).remainingGb,6);}));
test('AFTER-ESIM-002 | simulated expiry blocks usage',()=>withServer(async b=>{const path=await order(b,{productId:'ESIM-JP-01',compatible:true});await req(b,path+'/activate',{});assert.equal((await req(b,path+'/expire',{})).status,'EXPIRED');await req(b,path+'/consume',{gb:1},409);}));
test('AFTER-VISA-001 | withdraw submitted application',()=>withServer(async b=>{const path=await order(b,{productId:'VISA-JP-01',documentsReady:true});assert.equal((await req(b,path+'/withdraw',{})).status,'WITHDRAWN');await req(b,path+'/review',{decision:'APPROVED'},409);}));
