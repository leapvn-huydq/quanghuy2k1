'use strict';

const { randomUUID, createHash } = require('node:crypto');
const { ApiError } = require('./domain');

const DAY = 86400000;
const TYPES = ['hotel', 'esim', 'visa', 'tour'];
const CATALOG = Object.freeze([
  { id:'HOTEL-DAD-01', type:'hotel', name:'Coastal Demo Hotel', destination:'Da Nang', unitPrice:850000, unit:'room/night', capacity:3, windowStart:'2027-03-01', windowEnd:'2027-04-01', maxGuestsPerRoom:2,roomType:'twin',meal:'breakfast' },
  { id:'HOTEL-HAN-01', type:'hotel', name:'Old Quarter Demo Stay', destination:'Ha Noi', unitPrice:650000, unit:'room/night', capacity:2, windowStart:'2027-03-01', windowEnd:'2027-04-01', maxGuestsPerRoom:2,roomType:'double',meal:'room-only' },
  { id:'ESIM-JP-01', type:'esim', name:'Japan 5 GB / 7 days', destination:'Japan', unitPrice:180000, unit:'plan', capacity:5, dataGb:5, validityDays:7 },
  { id:'ESIM-KR-01', type:'esim', name:'Korea 10 GB / 15 days', destination:'South Korea', unitPrice:320000, unit:'plan', capacity:5, dataGb:10, validityDays:15 },
  { id:'VISA-JP-01', type:'visa', name:'Japan tourist application assistance', destination:'Japan', unitPrice:900000, unit:'application', capacity:8, visaType:'tourist' },
  { id:'VISA-AU-01', type:'visa', name:'Australia visitor application assistance', destination:'Australia', unitPrice:1400000, unit:'application', capacity:6, visaType:'visitor' },
  { id:'TOUR-HALONG-01', type:'tour', name:'Ha Long Bay demo day tour', destination:'Ha Long', unitPrice:1100000, unit:'guest', capacity:4, departure:'2027-03-20' },
  { id:'TOUR-HOIAN-01', type:'tour', name:'Hoi An demo walking tour', destination:'Hoi An', unitPrice:450000, unit:'guest', capacity:6, departure:'2027-03-21' },
].map(Object.freeze));

function fail(status, code) { throw new ApiError(status, code); }
function integer(n, min, max) { return Number.isSafeInteger(n) && n >= min && n <= max; }
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(400, 'invalid_date');
  const time = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== value) fail(400,'invalid_date');
  return time;
}
const clone = value => structuredClone(value);

class TravelDomain {
  constructor() {
    this.stock = new Map();
    this.orders = new Map();
    this.events = new Map();
    this.ledger = new Map();this.gatewayEvents=new Map();this.cancelledDepartures=new Map();
  }

  product(id) {
    const p = CATALOG.find(x => x.id === id);
    if (!p) fail(404, 'product_not_found');
    return p;
  }

  list(type, query='', filters={}) {
    if (type && !TYPES.includes(type)) fail(400,'invalid_product_type');
    if (typeof query !== 'string' || query.length > 80) fail(400,'invalid_search');
    const q = query.trim().toLowerCase();
    return CATALOG.filter(p => (!type || p.type === type) &&
      (!q || (p.name + ' ' + p.destination).toLowerCase().includes(q))&&(!filters.roomType||p.roomType===filters.roomType)&&(!filters.meal||p.meal===filters.meal))
      .map(p => ({ ...p, currency:'VND' }));
  }

  available(key, capacity) {
    return this.stock.get(key) ?? capacity;
  }

  calculate(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) fail(400,'invalid_order');
    const p = this.product(payload.productId);
    const quantity = payload.quantity;
    if (!integer(quantity,1,6)) fail(400,'invalid_quantity');
    let keys = [p.id], details = {}, multiplier = 1;
    if (p.type === 'hotel') {
      const start=date(payload.checkIn), end=date(payload.checkOut);
      const nights=(end-start)/DAY;
      if (!integer(nights,1,14) || start<date(p.windowStart) || end>date(p.windowEnd)) fail(400,'invalid_stay');
      if (!integer(payload.guests,1,quantity*p.maxGuestsPerRoom)) fail(400,'invalid_occupancy');
      keys = Array.from({length:nights},(_,i)=>p.id+':'+new Date(start+i*DAY).toISOString().slice(0,10));
      details = { checkIn:payload.checkIn,checkOut:payload.checkOut,nights,guests:payload.guests };
      multiplier = nights;
    } else if (p.type === 'esim') {
      if (payload.compatible !== true) fail(400,'device_compatibility_required');
      details = { dataGb:p.dataGb,validityDays:p.validityDays };
      if(payload.deferredProvisioning===true)details.deferredProvisioning=true;
    } else if (p.type === 'visa') {
      if (payload.documentsReady !== true) fail(400,'document_checklist_required');
      details = { visaType:p.visaType,documentsReady:true };
    } else {
      const allowed=[p.departure,p.id==='TOUR-HALONG-01'?'2027-03-22':'2027-03-23'];
      if (!allowed.includes(payload.departure)) fail(400,'invalid_departure');
      keys=[p.id+':'+payload.departure];
      if(this.cancelledDepartures.has(keys[0]))fail(409,'departure_cancelled');
      details = { departure:payload.departure };
    }
    const available = Math.min(...keys.map(k=>this.available(k,p.capacity)));
    if (quantity>available) fail(409,'insufficient_inventory');
    const subtotal=p.unitPrice*quantity*multiplier;
    let discount=0;
    if(payload.promoCode!==undefined){
      if(payload.promoCode==='DEMO-EXPIRED')fail(400,'promotion_expired');
      if(payload.promoCode!=='DEMO-SAVE10')fail(400,'invalid_promotion');
      discount=Math.floor(subtotal/10);
    }
    return {p,keys,quote:{productId:p.id,type:p.type,quantity,unitPrice:p.unitPrice,amount:subtotal-discount,currency:'VND',available,details,...(discount?{subtotal,discount,promoCode:payload.promoCode}:{})}};
  }

  quote(payload) { return this.calculate(payload).quote; }

  create(payload,ownerId=null) {
    const {p,keys,quote} = this.calculate(payload);
    // Synthetic customer identifier only; no real documents, passport, phone or card data.
    if (typeof payload.customerRef !== 'string' || !/^DEMO-[A-Z0-9-]{1,24}$/.test(payload.customerRef)) fail(400,'synthetic_customer_required');
    const order = { id:randomUUID(), ...quote, customerRef:payload.customerRef, status:'PENDING_PAYMENT', fulfillment:null };
    delete order.available;
    for (const key of keys) this.stock.set(key,this.available(key,p.capacity)-quote.quantity);
    this.orders.set(order.id,{order,keys,reserved:true,capacity:p.capacity,ownerId});
    return clone(order);
  }

  record(id) {
    const found=this.orders.get(id);
    if (!found) fail(404,'order_not_found');
    return found;
  }

  get(id) { return clone(this.record(id).order); }

  release(record) {
    if (!record.reserved) return;
    for (const key of record.keys) this.stock.set(key,this.available(key,record.capacity)+record.order.quantity);
    record.reserved=false;
  }

  pay(event, raw) {
    if (!event || typeof event !== 'object' || Array.isArray(event) ||
        typeof event.eventId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(event.eventId) ||
        typeof event.orderId !== 'string' || !Number.isSafeInteger(event.amount) ||
        !['PAID','FAILED'].includes(event.status)) fail(400,'invalid_payment_event');
    const hash=createHash('sha256').update(raw).digest('hex');
    if (this.events.has(event.eventId)) {
      if (this.events.get(event.eventId)!==hash) fail(409,'event_id_conflict');
      return { processed:false,duplicate:true };
    }
    const record=this.record(event.orderId), order=record.order;
    if (event.amount!==order.amount) fail(422,'amount_mismatch');
    if (order.status!=='PENDING_PAYMENT') fail(409,'invalid_status_transition');
    if (event.status==='FAILED') {
      order.status='PAYMENT_FAILED';
      this.release(record);
    } else if (order.type==='esim') {
      if(order.details.deferredProvisioning)order.status='PAID_PENDING_PROVISION';
      else {order.status='ISSUED';order.fulfillment={kind:'synthetic-esim-reference',reference:'DEMO-ESIM-'+order.id,quantity:order.quantity};}
    } else if (order.type==='visa') {
      order.status='SUBMITTED';
      order.details.checklistHistory=[{version:1,reference:'DEMO-CHECK-1'}];
      order.fulfillment={ kind:'synthetic-application-reference',reference:'DEMO-VISA-'+order.id };
    } else {
      order.status='CONFIRMED';
      order.fulfillment={ kind:'synthetic-booking-reference',reference:'DEMO-BOOKING-'+order.id };
    }
    if(event.status==='PAID')this.ledger.set(order.id,{captured:order.amount,refunds:[]});
    this.events.set(event.eventId,hash);
    return { processed:true,duplicate:false,order:clone(order) };
  }

  provision(id){
    const o=this.record(id).order;
    if(o.type!=='esim'||!o.details.deferredProvisioning)fail(409,'provision_not_allowed');
    if(['ISSUED','ACTIVATED'].includes(o.status))return {duplicate:true,order:clone(o)};
    if(o.status!=='PAID_PENDING_PROVISION'||!this.ledger.has(id))fail(409,'invalid_status_transition');
    o.status='ISSUED';o.fulfillment={kind:'synthetic-esim-reference',reference:'DEMO-ESIM-'+id,quantity:o.quantity};
    return {duplicate:false,order:clone(o)};
  }
  // Independent synthetic statement; signed fixture records a capture without delivering its callback.
  recordGatewayCapture(event,raw){
    if(!event||typeof event.eventId!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(event.eventId)||typeof event.orderId!=='string'||!integer(event.amount,1,Number.MAX_SAFE_INTEGER)||event.status!=='PAID')fail(400,'invalid_payment_event');
    const o=this.record(event.orderId).order;
    const clean={eventId:event.eventId,orderId:event.orderId,amount:event.amount,status:'PAID'};
    const prior=this.gatewayEvents.get(clean.eventId);
    if(prior){if(prior.raw!==raw)fail(409,'event_id_conflict');return {duplicate:true,event:clone(prior.event)};}
    if(o.status!=='PENDING_PAYMENT'||[...this.gatewayEvents.values()].some(x=>x.event.orderId===o.id))fail(409,'capture_already_recorded');
    this.gatewayEvents.set(clean.eventId,{event:clean,raw});return {duplicate:false,event:clone(clean)};
  }
  reconcileGateway(id){
    const o=this.record(id).order,entry=[...this.gatewayEvents.values()].find(e=>e.event.orderId===id),l=this.ledger.get(id);
    if(!entry)return {orderId:id,status:'NO_STATEMENT',recovered:false};
    const statement=entry.event;
    if(statement.amount!==o.amount)return {orderId:id,status:'AMOUNT_MISMATCH',recovered:false,expected:o.amount,gatewayAmount:statement.amount};
    if(l)return {orderId:id,status:l.captured===statement.amount?'MATCHED':'AMOUNT_MISMATCH',recovered:false,gatewayAmount:statement.amount};
    if(o.status!=='PENDING_PAYMENT')return {orderId:id,status:'STATE_MISMATCH',recovered:false};
    this.pay(statement,entry.raw);
    return {orderId:id,status:'MISSING_CALLBACK_RECOVERED',recovered:true,gatewayAmount:statement.amount};
  }
  operatorCancel(payload){
    const p=this.product(payload?.productId);
    if(p.type!=='tour'||![p.departure,p.id==='TOUR-HALONG-01'?'2027-03-22':'2027-03-23'].includes(payload.departure))fail(400,'invalid_departure');
    const key=p.id+':'+payload.departure;
    if(this.cancelledDepartures.has(key))return {duplicate:true,affected:0};
    this.cancelledDepartures.set(key,true);
    let affected=0;
    for(const r of this.orders.values()){
      const o=r.order;
      if(o.productId!==p.id||o.details.departure!==payload.departure)continue;
      if(o.status==='CONFIRMED'){this.refund(o.id);affected++;}
      else if(o.status==='PENDING_PAYMENT'){this.cancel(o.id);affected++;}
    }
    return {duplicate:false,affected};
  }
  cancel(id) {
    const r=this.record(id);
    if (!['PENDING_PAYMENT','PAYMENT_FAILED'].includes(r.order.status)) fail(409,'invalid_status_transition');
    r.order.status='CANCELLED';this.release(r);return clone(r.order);
  }

  refund(id) {
    const r=this.record(id);
    if (r.order.status!=='CONFIRMED' || !['hotel','tour'].includes(r.order.type)) fail(409,'refund_not_allowed');
    const l=this.ledger.get(id);
    if(!l)fail(409,'payment_not_captured');
    const remaining=l.captured-l.refunds.reduce((sum,x)=>sum+x.amount,0);
    if(remaining>0)l.refunds.push({reference:'FULL-'+id,amount:remaining});
    r.order.status='REFUNDED';this.release(r);return clone(r.order);
  }

  partialRefund(id,payload) {
    const r=this.record(id),l=this.ledger.get(id);
    if(!payload||!integer(payload.amount,1,Number.MAX_SAFE_INTEGER)||typeof payload.reference!=='string'||!/^DEMO-[A-Z0-9-]{1,24}$/.test(payload.reference))fail(400,'invalid_refund');
    if(!l||!['hotel','tour'].includes(r.order.type))fail(409,'refund_not_allowed');
    const prior=l.refunds.find(x=>x.reference===payload.reference);
    if(prior){if(prior.amount!==payload.amount)fail(409,'refund_reference_conflict');return {...prior,duplicate:true};}
    if(r.order.status!=='CONFIRMED')fail(409,'refund_not_allowed');
    const remaining=l.captured-l.refunds.reduce((sum,x)=>sum+x.amount,0);
    if(payload.amount>remaining)fail(422,'refund_exceeds_capture');
    const entry={reference:payload.reference,amount:payload.amount};l.refunds.push(entry);
    if(payload.amount===remaining){r.order.status='REFUNDED';this.release(r);}
    return {...entry,duplicate:false};
  }
  reconciliation(id) {
    const o=this.record(id).order,l=this.ledger.get(id)||{captured:0,refunds:[]};
    const refunded=l.refunds.reduce((sum,x)=>sum+x.amount,0);
    return {orderId:id,captured:l.captured,refunded,net:l.captured-refunded,balanced:refunded<=l.captured&&(o.status==='REFUNDED'?refunded===l.captured:true)};
  }
  cancelUnusedEsim(id) {
    const r=this.record(id),o=r.order;
    if(o.type!=='esim'||o.status!=='ISSUED')fail(409,'invalid_status_transition');
    const l=this.ledger.get(id);l.refunds.push({reference:'FULL-'+id,amount:l.captured});
    o.status='REFUNDED';this.release(r);return clone(o);
  }
  amendVisa(id,payload) {
    const o=this.record(id).order;
    if(o.type!=='visa'||o.status!=='SUBMITTED')fail(409,'invalid_status_transition');
    if(!payload||payload.documentsReady!==true||typeof payload.checklistReference!=='string'||!/^DEMO-[A-Z0-9-]{1,24}$/.test(payload.checklistReference))fail(400,'invalid_checklist');
    const history=o.details.checklistHistory??=[{version:1,reference:'DEMO-CHECK-1'}];
    if(history.at(-1).reference!==payload.checklistReference)history.push({version:history.length+1,reference:payload.checklistReference});
    o.details.checklistReference=payload.checklistReference;return clone(o);
  }
  activate(id) {
    const r=this.record(id),o=r.order;
    if(o.type!=='esim'||o.status!=='ISSUED')fail(409,'invalid_status_transition');
    o.status='ACTIVATED';o.fulfillment.activatedAt=new Date().toISOString();
    return clone(o);
  }
  topup(id,payload) {
    const o=this.record(id).order;
    if(o.type!=='esim'||o.status!=='ACTIVATED')fail(409,'invalid_status_transition');
    if(!payload||!integer(payload.gb,1,10)||typeof payload.reference!=='string'||!/^DEMO-[A-Z0-9-]{1,24}$/.test(payload.reference))fail(400,'invalid_topup');
    const ledger=o.fulfillment.topups??={};
    if(Object.hasOwn(ledger,payload.reference)){
      if(ledger[payload.reference]!==payload.gb)fail(409,'topup_reference_conflict');
      return clone(o);
    }
    ledger[payload.reference]=payload.gb;
    return clone(o);
  }
  consume(id,payload) {
    const o=this.record(id).order;
    const usage=this.usage(id);
    if(!payload||!integer(payload.gb,1,usage.remainingGb))fail(400,'invalid_usage');
    o.fulfillment.consumedGb=(o.fulfillment.consumedGb||0)+payload.gb;
    return this.usage(id);
  }
  expire(id) {
    const o=this.record(id).order;
    if(o.type!=='esim'||o.status!=='ACTIVATED')fail(409,'invalid_status_transition');
    o.status='EXPIRED';return clone(o);
  }
  withdraw(id) {
    const o=this.record(id).order;
    if(o.type!=='visa'||o.status!=='SUBMITTED')fail(409,'invalid_status_transition');
    const r=this.record(id),l=this.ledger.get(id);if(!l)fail(409,'payment_not_captured');
    const fee=Math.floor(l.captured/5),refund=l.captured-fee;l.refunds.push({reference:'WITHDRAW-'+id,amount:refund});
    o.withdrawal={policy:'DEMO_20_PERCENT',fee,refund};o.status='WITHDRAWN';this.release(r);return clone(o);
  }
  usage(id) {
    const o=this.record(id).order;
    if(o.type!=='esim'||o.status!=='ACTIVATED')fail(409,'invalid_status_transition');
    return {orderId:id,remainingGb:o.details.dataGb*o.quantity+Object.values(o.fulfillment.topups||{}).reduce((a,b)=>a+b,0)-(o.fulfillment.consumedGb||0),validityDays:o.details.validityDays};
  }
  amend(id,payload) {
    const r=this.record(id),o=r.order;
    if(o.type!=='hotel'||o.status!=='CONFIRMED')fail(409,'invalid_status_transition');
    if(!payload||typeof payload!=='object')fail(400,'invalid_order');
    // Demo supports same-price date changes only; paid amount stays unchanged.
    this.release(r);
    let next;
    try {
      next=this.calculate({...payload,productId:o.productId,quantity:o.quantity,guests:o.details.guests,promoCode:o.promoCode});
      if(next.quote.amount!==o.amount)fail(409,'price_difference_requires_payment');
    } catch(e) {
      for(const key of r.keys)this.stock.set(key,this.available(key,r.capacity)-o.quantity);
      r.reserved=true;throw e;
    }
    for(const key of next.keys)this.stock.set(key,this.available(key,r.capacity)-o.quantity);
    r.keys=next.keys;r.reserved=true;o.details=next.quote.details;return clone(o);
  }
  changeReservation(id,payload) {
    const r=this.record(id),o=r.order,l=this.ledger.get(id);
    if(o.status!=='CONFIRMED'||!['hotel','tour'].includes(o.type)||!l||l.refunds.length)fail(409,'amendment_not_allowed');
    if(!payload||typeof payload!=='object'||Array.isArray(payload))fail(400,'invalid_order');
    const oldQuantity=o.quantity;
    this.release(r);
    let next;
    try{
      const input=o.type==='hotel'?{productId:o.productId,quantity:oldQuantity,guests:o.details.guests,checkIn:payload.checkIn,checkOut:payload.checkOut}:{productId:o.productId,quantity:payload.quantity??oldQuantity,departure:payload.departure??o.details.departure};
      next=this.calculate({...input,promoCode:o.promoCode});
      const difference=next.quote.amount-o.amount;
      if(payload.demoPaidDifference!==Math.max(0,difference))fail(422,'amount_mismatch');
      if(difference<0)l.refunds.push({reference:'CHANGE-'+randomUUID(),amount:-difference});
      if(difference>0)l.captured+=difference;
    }catch(e){
      for(const key of r.keys)this.stock.set(key,this.available(key,r.capacity)-oldQuantity);
      r.reserved=true;throw e;
    }
    for(const key of next.keys)this.stock.set(key,this.available(key,r.capacity)-next.quote.quantity);
    r.keys=next.keys;r.reserved=true;
    o.quantity=next.quote.quantity;o.amount=next.quote.amount;o.details=next.quote.details;
    if(next.quote.promoCode){o.subtotal=next.quote.subtotal;o.discount=next.quote.discount;}
    return clone(o);
  }
  cancellationQuote(id){
    const o=this.record(id).order,l=this.ledger.get(id);
    if(o.type!=='hotel'||o.status!=='CONFIRMED'||!l||l.refunds.length)fail(409,'refund_not_allowed');
    const fee=Math.floor(o.amount/10);
    return {orderId:id,fee,refund:o.amount-fee,currency:o.currency,policy:'DEMO_10_PERCENT'};
  }
  cancelWithFee(id){
    const q=this.cancellationQuote(id),r=this.record(id),l=this.ledger.get(id);
    l.refunds.push({reference:'CANCEL-'+id,amount:q.refund});r.order.status='CANCELLED_WITH_FEE';this.release(r);
    return {...q,status:r.order.status};
  }
  reviewVisa(id, decision) {
    const r=this.record(id);
    if (r.order.type!=='visa' || r.order.status!=='SUBMITTED') fail(409,'invalid_status_transition');
    if (!['APPROVED','REJECTED'].includes(decision)) fail(400,'invalid_demo_decision');
    r.order.status=decision;
    return clone(r.order);
  }
}
module.exports={ TravelDomain };
