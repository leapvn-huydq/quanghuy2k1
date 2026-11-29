'use strict';
const { test, expect } = require('../fixtures/lab');
test('TC-UI-010 | create is disabled while loading the offer', async ({ page,labUrl,bookingPage:b }) => {
  let release; const gate=new Promise(resolve=>{release=resolve;});
  await page.route('**/api/offers',async route=>{await gate; await route.continue();});
  try { await page.goto(labUrl,{waitUntil:'domcontentloaded'}); await expect(b.createButton).toBeDisabled(); }
  finally { release(); }
  await expect(b.seats).toHaveText('3 seats left'); await expect(b.createButton).toBeEnabled();
});
