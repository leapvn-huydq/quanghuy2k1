'use strict';
const { test, expect } = require('../fixtures/lab');
const passengers = require('../test-data/passengers');
test.beforeEach(async ({ bookingPage }) => { await bookingPage.open(); });
test('TC-UI-001 | offer, fare and capacity @smoke', async ({ bookingPage:b,page }) => {
  await expect(b.seats).toHaveText('3 seats left'); await expect(b.fare).toHaveText('1,250,000 VND'); await expect(page).toHaveTitle(/QA Sandbox/);
});
test('TC-UI-002 | required fields show validation', async ({ bookingPage:b }) => {
  await b.createButton.click(); await expect(b.feedback).toContainText('All passenger fields are required'); await expect(b.status).toHaveText('NOT CREATED');
});
test('TC-UI-003 | booking reserves seat @smoke', async ({ bookingPage:b }) => {
  await b.create(); await expect(b.bookingId).toHaveText(/^[0-9a-f-]{36}$/); await expect(b.seats).toHaveText('2 seats left');
});
test('TC-UI-004 | successful payment confirms @smoke', async ({ bookingPage:b }) => {
  await b.create(); await b.paySuccess.click(); await expect(b.status).toHaveText('CONFIRMED'); await expect(b.refund).toBeEnabled(); await expect(b.paySuccess).toBeDisabled();
});
test('TC-UI-005 | refund restores capacity', async ({ bookingPage:b }) => {
  await b.create(); await b.paySuccess.click(); await expect(b.status).toHaveText('CONFIRMED'); await b.refund.click(); await expect(b.status).toHaveText('REFUNDED'); await expect(b.seats).toHaveText('3 seats left');
});
test('TC-UI-006 | failed payment can be cancelled', async ({ bookingPage:b }) => {
  await b.create(); await b.payFailed.click(); await expect(b.status).toHaveText('PAYMENT FAILED'); await expect(b.cancel).toBeEnabled(); await b.cancel.click(); await expect(b.status).toHaveText('CANCELLED'); await expect(b.seats).toHaveText('3 seats left');
});
test('TC-UI-007 | cancel pending booking restores capacity', async ({ bookingPage:b }) => {
  await b.create(); await b.cancel.click(); await expect(b.status).toHaveText('CANCELLED'); await expect(b.seats).toHaveText('3 seats left');
});
test('TC-UI-008 | backend rejects invalid email', async ({ bookingPage:b }) => {
  await b.submit(passengers.invalidEmail); await expect(b.feedback).toContainText('invalid_passenger'); await expect(b.status).toHaveText('NOT CREATED');
});
test('TC-UI-009 | recover after payment lookup response is lost', async ({ bookingPage:b,page,labUrl }) => {
  await b.create();
  const id=await b.bookingId.textContent(), url=labUrl+'/api/bookings/'+id;
  await page.route(url,route=>route.abort('failed'),{times:1});
  await b.paySuccess.click(); await expect(b.feedback).toContainText('Test operation failed');
  const response=await page.request.get(url);
  expect(response.ok()).toBeTruthy(); expect((await response.json()).status).toBe('CONFIRMED');
  await b.refresh.click(); await expect(b.status).toHaveText('CONFIRMED'); await expect(b.paySuccess).toBeDisabled(); await expect(b.seats).toHaveText('2 seats left');
});
