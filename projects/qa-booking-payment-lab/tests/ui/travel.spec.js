'use strict';
const {test,expect}=require('../fixtures/lab');
for(const [type,id,status] of [['hotel','HOTEL-DAD-01','CONFIRMED'],['esim','ESIM-JP-01','ISSUED'],['visa','VISA-JP-01','SUBMITTED'],['tour','TOUR-HALONG-01','CONFIRMED']]){
 test('Travel checkout '+type,async({page,labUrl})=>{
  await page.goto(labUrl+'/travel');
  await page.locator('[data-type="'+type+'"]').click();
  await page.getByTestId('select-'+id).click();
  if(type==='esim')await page.locator('#compatible').check();
  if(type==='visa')await page.locator('#documentsReady').check();
  await page.getByTestId('travel-quote').click();
  await expect(page.getByTestId('travel-price')).toContainText('VND');
  await page.getByTestId('travel-create').click();
  await expect(page.getByTestId('travel-status')).toHaveText('PENDING_PAYMENT');
  await page.getByRole('button',{name:'Simulate paid'}).click();
  await expect(page.getByTestId('travel-status')).toHaveText(status);
 });
}
