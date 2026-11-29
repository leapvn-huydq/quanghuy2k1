'use strict';
const { test: base, expect } = require('@playwright/test');
const { createAppServer } = require('../../src/server');
const { SECRET } = require('../helpers/test-server');
const { BookingPage } = require('../pages/booking-page');
const test = base.extend({
  labUrl: async ({}, use) => {
    const { server } = createAppServer({ webhookSecret: SECRET });
    await new Promise((resolve,reject) => { server.once('error',reject); server.listen(0,'127.0.0.1',resolve); });
    try { await use('http://127.0.0.1:' + server.address().port); }
    finally { await new Promise((resolve,reject) => server.close(err => err ? reject(err) : resolve())); }
  },
  bookingPage: async ({ page, labUrl }, use) => { await use(new BookingPage(page, labUrl)); },
});
module.exports = { test, expect };
