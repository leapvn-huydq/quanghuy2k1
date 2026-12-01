'use strict';

const { randomUUID, createHash, createHmac, timingSafeEqual } = require('node:crypto');

const OFFER = Object.freeze({
  id: 'DEMO-FLIGHT-001',
  origin: 'SGN',
  destination: 'HAN',
  carrier: 'SAMPLE AIR',
  departureDate: '2027-03-15',
  currency: 'VND',
  amount: 1250000,
  capacity: 3,
});

class ApiError extends Error {
  constructor(status, code, message = code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function isName(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 60;
}

function isEmail(value) {
  return typeof value === 'string' && value.length <= 120 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function signPayload(raw, secret) {
  return createHmac('sha256', secret).update(raw, 'utf8').digest('hex');
}

function verifySignature(raw, receivedSignature, secret) {
  if (typeof receivedSignature !== 'string' || !/^[a-f0-9]{64}$/i.test(receivedSignature)) return false;
  const expected = Buffer.from(signPayload(raw, secret), 'hex');
  const received = Buffer.from(receivedSignature, 'hex');
  return received.length === expected.length && timingSafeEqual(expected, received);
}

class DemoBookingDomain {
  constructor() {
    this.bookings = new Map();
    this.events = new Map();
    this.availableSeats = OFFER.capacity;
    this.extraSeats=new Map();this.ledger=new Map();this.fareQuotes=new Map();
  }

  getOffer() {
    return { ...OFFER, seatsAvailable: this.availableSeats };
  }

  flightOffer(id) {
    const rows=[{...OFFER,stops:0,refundable:true},
      {...OFFER,id:'DEMO-FLIGHT-002',destination:'DAD',carrier:'DEMO SKY',amount:900000,stops:0,refundable:false},
      {...OFFER,id:'DEMO-FLIGHT-003',destination:'DAD',carrier:'SAMPLE AIR',amount:700000,stops:1,refundable:true},
      {...OFFER,id:'DEMO-FLIGHT-004',destination:'DAD',carrier:'SAMPLE AIR',amount:1100000,stops:0,refundable:true},
      {...OFFER,id:'DEMO-FLIGHT-005',origin:'DAD',destination:'SGN',departureDate:'2027-03-20',amount:950000,stops:0,refundable:true}];
    const o=rows.find(x=>x.id===id);if(!o)throw new ApiError(404,'offer_not_found');
    return {...o,seatsAvailable:id===OFFER.id?this.availableSeats:(this.extraSeats.get(id)??o.capacity)};
  }
  searchFlights(q) {
    const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
    if(!q||!['SGN','HAN','DAD'].includes(q.origin)||!['SGN','HAN','DAD'].includes(q.destination)||q.origin===q.destination||!valid(q.departureDate))throw new ApiError(400,'invalid_flight_search');
    if(q.returnDate!=null&&(!valid(q.returnDate)||q.returnDate<q.departureDate))throw new ApiError(400,'invalid_return_date');
    if(q.direct!=null&&typeof q.direct!=='boolean')throw new ApiError(400,'invalid_filter');
    const rows=[1,2,3,4,5].map(i=>this.flightOffer('DEMO-FLIGHT-00'+i));
    const find=(a,b,d)=>rows.filter(o=>o.origin===a&&o.destination===b&&o.departureDate===d&&(!q.direct||o.stops===0)&&(!q.carrier||o.carrier===q.carrier)).sort((a,b)=>a.amount-b.amount);
    return {outbound:find(q.origin,q.destination,q.departureDate),inbound:q.returnDate?find(q.destination,q.origin,q.returnDate):[]};
  }
  reprice(payload,now=Date.now()){
    const offer=this.flightOffer(payload?.offerId);
    const amount=offer.amount+(payload.scenario==='fare_increase'?100000:0);
    if(!['fare_increase','success',undefined].includes(payload.scenario))throw new ApiError(400,'unsupported_mock_scenario');
    const quote={id:randomUUID(),offerId:offer.id,amount,previousAmount:offer.amount,expiresAt:now+60000,requiresAcceptance:amount!==offer.amount};
    this.fareQuotes.set(quote.id,quote);return {...quote};
  }
  flightReconciliation(id){
    this.getBooking(id);const l=this.ledger.get(id)||{captured:0,refunded:0};
    return {...l,net:l.captured-l.refunded};
  }
  publicBooking(booking) {
    return {
      id: booking.id,
      offerId: booking.offerId,
      passenger: { ...booking.passenger },
      amount: booking.amount,
      currency: booking.currency,
      status: booking.status,
      ...(booking.ticket ? {ticket:structuredClone(booking.ticket)} : {}),
    };
  }

  getBooking(id) {
    const found = this.bookings.get(id);
    if (!found) throw new ApiError(404, 'booking_not_found');
    return this.publicBooking(found);
  }

  createBooking(payload,now=Date.now()) {
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new ApiError(400, 'invalid_request');
    }
    const passenger = payload.passenger;
    if (!passenger || typeof passenger !== 'object' || Array.isArray(passenger) ||
        !isName(passenger.firstName) || !isName(passenger.lastName) || !isEmail(passenger.email)) {
      throw new ApiError(400, 'invalid_passenger');
    }
    const offer=this.flightOffer(payload.offerId);
    if(offer.seatsAvailable<1)throw new ApiError(409,'offer_sold_out');
    let amount=offer.amount,quote;
    if(payload.quoteId!==undefined){
      quote=this.fareQuotes.get(payload.quoteId);
      if(!quote||quote.offerId!==offer.id||quote.expiresAt<=now)throw new ApiError(409,'invalid_or_expired_quote');
      if(quote.requiresAcceptance&&payload.acceptedAmount!==quote.amount)throw new ApiError(409,'fare_acceptance_required');
      amount=quote.amount;
    }

    // Prices are always server-controlled. Client-supplied amounts are ignored.
    const booking = {
      id: randomUUID(),
      offerId: offer.id,
      passenger: {
        firstName: passenger.firstName.trim(),
        lastName: passenger.lastName.trim(),
        email: passenger.email.trim().toLowerCase(),
      },
      amount,
      currency: offer.currency,
      refundable:offer.refundable,
      status: 'PENDING_PAYMENT',
      seatReserved: true,
    };
    if(offer.id===OFFER.id)this.availableSeats-=1;else this.extraSeats.set(offer.id,offer.seatsAvailable-1);
    if(quote)this.fareQuotes.delete(quote.id);
    this.bookings.set(booking.id, booking);
    return this.publicBooking(booking);
  }

  releaseSeat(booking) {
    if (booking.seatReserved) {
      if(booking.offerId===OFFER.id)this.availableSeats+=1;else this.extraSeats.set(booking.offerId,this.flightOffer(booking.offerId).seatsAvailable+1);
      booking.seatReserved = false;
    }
  }

  cancelBooking(id) {
    const booking = this.bookings.get(id);
    if (!booking) throw new ApiError(404, 'booking_not_found');
    if (!['PENDING_PAYMENT', 'PAYMENT_FAILED'].includes(booking.status)) {
      throw new ApiError(409, 'invalid_status_transition');
    }
    booking.status = 'CANCELLED';
    this.releaseSeat(booking);
    return this.publicBooking(booking);
  }

  refundBooking(id) {
    const booking = this.bookings.get(id);
    if (!booking) throw new ApiError(404, 'booking_not_found');
    if (booking.status !== 'CONFIRMED') throw new ApiError(409, 'invalid_status_transition');
    if(booking.refundable===false)throw new ApiError(409,'nonrefundable_fare');
    this.ledger.get(id).refunded=booking.amount;
    booking.status = 'REFUNDED';
    this.releaseSeat(booking);
    return this.publicBooking(booking);
  }

  ticketAction(id, action, payload, now=Date.now()) {
    const b=this.bookings.get(id);
    if(!b) throw new ApiError(404,'booking_not_found');
    if(!payload || typeof payload!=='object' || Array.isArray(payload)) throw new ApiError(400,'invalid_request');
    if(action==='issue' && b.status==='CONFIRMED'){
      b.status='TICKETED';
      b.ticket={reference:'DEMO-TKT-'+randomUUID(),departureDate:this.flightOffer(b.offerId).departureDate,history:[]};
    } else if(action==='void' && b.status==='TICKETED' && b.ticket.history.length===0){
      this.ledger.get(id).refunded=b.amount;b.status='VOIDED';this.releaseSeat(b);delete b.changeQuote;
    } else if(action==='reissue-quote' && b.status==='TICKETED'){
      if(payload.departureDate!=='2027-03-16' || b.ticket.departureDate===payload.departureDate)throw new ApiError(400,'invalid_demo_departure');
      b.changeQuote={id:randomUUID(),departureDate:payload.departureDate,fareDifference:250000,changeFee:50000,additionalCollection:300000,expiresAt:now+60000};
      return {...b.changeQuote};
    } else if(action==='reissue-confirm' && b.status==='TICKETED'){
      const q=b.changeQuote;
      if(!q||q.id!==payload.quoteId||q.expiresAt<=now)throw new ApiError(409,'invalid_or_expired_quote');
      if(payload.demoPaidDifference!==q.additionalCollection)throw new ApiError(422,'amount_mismatch');
      b.ticket.history.push({reference:b.ticket.reference,departureDate:b.ticket.departureDate,status:'EXCHANGED'});
      b.ticket.reference='DEMO-TKT-'+randomUUID();b.ticket.departureDate=q.departureDate;
      b.amount+=q.additionalCollection;this.ledger.get(id).captured+=q.additionalCollection;delete b.changeQuote;
    } else throw new ApiError(409,'invalid_status_transition');
    return this.publicBooking(b);
  }

  processPaymentEvent(event, raw) {
    if (!event || typeof event !== 'object' || Array.isArray(event) ||
        typeof event.eventId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(event.eventId) ||
        typeof event.bookingId !== 'string' ||
        !['PAID', 'FAILED'].includes(event.status) || !Number.isSafeInteger(event.amount)) {
      throw new ApiError(400, 'invalid_payment_event');
    }
    const hash = createHash('sha256').update(raw, 'utf8').digest('hex');
    if (this.events.has(event.eventId)) {
      if (this.events.get(event.eventId) !== hash) throw new ApiError(409, 'event_id_conflict');
      return { processed: false, duplicate: true };
    }
    const booking = this.bookings.get(event.bookingId);
    if (!booking) throw new ApiError(404, 'booking_not_found');
    if (event.amount !== booking.amount) throw new ApiError(422, 'amount_mismatch');
    if (booking.status !== 'PENDING_PAYMENT') throw new ApiError(409, 'invalid_status_transition');
    booking.status = event.status === 'PAID' ? 'CONFIRMED' : 'PAYMENT_FAILED';
    if (event.status === 'FAILED') this.releaseSeat(booking);
    else this.ledger.set(booking.id,{captured:booking.amount,refunded:0});
    this.events.set(event.eventId, hash);
    return { processed: true, duplicate: false, bookingStatus: booking.status };
  }
}

module.exports = { OFFER, ApiError, DemoBookingDomain, isName, isEmail, signPayload, verifySignature };
