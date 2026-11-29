'use strict';
const {chromium,expect}=require('@playwright/test');
const {BookingPage}=require('../tests/pages/booking-page');
const {withServer}=require('../tests/helpers/test-server');
const {mkdirSync}=require('node:fs');
(async()=>{mkdirSync('reports',{recursive:true}); const browser=await chromium.launch();
try { await withServer(async base=>{ const page=await browser.newPage({viewport:{width:1440,height:1000}}); const b=new BookingPage(page,base); await b.open(); await b.create(); await b.paySuccess.click(); await expect(b.status).toHaveText('CONFIRMED'); await page.screenshot({path:'reports/demo-booking.png',fullPage:true,animations:'disabled'}); await page.close(); }); }
finally { await browser.close(); }})().catch(e=>{console.error(e);process.exitCode=1;});
