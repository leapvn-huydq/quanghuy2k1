'use strict';
const { expect } = require('@playwright/test');
const passengers = require('../test-data/passengers');
class BookingPage {
  constructor(page, url) {
    this.page=page; this.url=url;
    for (const [key,id] of Object.entries({ firstName:'first-name',lastName:'last-name',email:'email',createButton:'create-booking',status:'booking-status',bookingId:'booking-id',seats:'seats-available',fare:'offer-price',feedback:'feedback',paySuccess:'pay-success',payFailed:'pay-failed',cancel:'cancel-booking',refund:'refund-booking',refresh:'refresh-booking' })) this[key]=page.getByTestId(id);
  }
  async open() { await this.page.goto(this.url); await expect(this.seats).toHaveText('3 seats left'); }
  async submit(passenger=passengers.valid) {
    await this.firstName.fill(passenger.firstName); await this.lastName.fill(passenger.lastName);
    await this.email.fill(passenger.email); await this.createButton.click();
  }
  async create() { await this.submit(); await expect(this.status).toHaveText('PENDING PAYMENT'); }
}
module.exports = { BookingPage };
