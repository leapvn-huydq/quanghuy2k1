'use strict';

const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { ApiError, DemoBookingDomain, signPayload, verifySignature } = require('./domain');

const { TravelDomain } = require('./travel-domain');
const {Accounts}=require('./accounts');
const {attachStore}=require('./travel-store');

const {partnerResponse}=require('./partner-mock');
const MAX_BODY_BYTES = 32 * 1024;
const PUBLIC_FILES = Object.freeze({
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'application/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/travel': ['travel.html', 'text/html; charset=utf-8'],
  '/travel.js': ['travel.js', 'application/javascript; charset=utf-8'],
  '/travel.css': ['travel.css', 'text/css; charset=utf-8'],
});

function send(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > MAX_BODY_BYTES) throw new ApiError(413, 'request_too_large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  try { return { raw, json: JSON.parse(raw) }; }
  catch { throw new ApiError(400, 'invalid_json'); }
}

function createAppServer({ webhookSecret = 'DEMO_ONLY_CHANGE_ME', now=Date.now, sessionTtl=900000, databasePath=null } = {}) {
  const domain = new DemoBookingDomain();
  const travel = new TravelDomain();
  const accounts=new Accounts({now,ttl:sessionTtl});
  const store=databasePath?attachStore(databasePath,travel,accounts):null;
  function authorize(req,id){
    const owner=travel.record(id).ownerId;
    if(owner && accounts.require(req.headers.authorization)!==owner)throw new ApiError(403,'forbidden');
  }
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'GET' && PUBLIC_FILES[url.pathname]) {
        const [file, mime] = PUBLIC_FILES[url.pathname];
        const content = await fs.readFile(path.join(__dirname, 'public', file));
        res.writeHead(200, { 'content-type': mime, 'cache-control': 'no-store' });
        return res.end(content);
      }
      if (req.method === 'GET' && url.pathname === '/health') {
        return send(res, 200, { status: 'ok', system: 'synthetic-qa-booking-demo' });
      }
      if(req.method==='POST' && url.pathname==='/api/account/register')return send(res,201,accounts.register((await readBody(req)).json));
      if(req.method==='POST' && url.pathname==='/api/account/login')return send(res,200,accounts.login((await readBody(req)).json));
      if(req.method==='POST' && url.pathname==='/api/account/logout')return send(res,200,accounts.logout(req.headers.authorization));
      if(req.method==='POST' && url.pathname==='/api/account/demo/reset-request')return send(res,200,accounts.requestReset((await readBody(req)).json));
      if(req.method==='POST' && url.pathname==='/api/account/demo/reset-confirm')return send(res,200,accounts.resetPassword((await readBody(req)).json));
      if(req.method==='GET' && url.pathname==='/api/account/bookings'){
        const owner=accounts.require(req.headers.authorization);
        const type=url.searchParams.get('type'),status=url.searchParams.get('status');
        if(type&&!['hotel','esim','visa','tour'].includes(type))throw new ApiError(400,'invalid_product_type');
        if(status&&!['PENDING_PAYMENT','PAYMENT_FAILED','CONFIRMED','CANCELLED','REFUNDED','ISSUED','ACTIVATED','EXPIRED','SUBMITTED','APPROVED','REJECTED','WITHDRAWN','PAID_PENDING_PROVISION','CANCELLED_WITH_FEE'].includes(status))throw new ApiError(400,'invalid_order_status');
        return send(res,200,{orders:[...travel.orders.values()].filter(r=>r.ownerId===owner&&(!type||r.order.type===type)&&(!status||r.order.status===status)).map(r=>travel.get(r.order.id))});
      }
      // Separate multi-product sandbox; original flight API remains unchanged.
      if (req.method === 'GET' && url.pathname === '/api/travel/products') {
        return send(res,200,await partnerResponse(url.searchParams.get('scenario') || 'success',{products:travel.list(url.searchParams.get('type'),url.searchParams.get('q') || '',{roomType:url.searchParams.get('roomType'),meal:url.searchParams.get('meal')})}));
      }
      if (req.method === 'POST' && url.pathname === '/api/travel/quote') {
        return send(res,200,travel.quote((await readBody(req)).json));
      }
      if (req.method === 'POST' && url.pathname === '/api/travel/orders') {
        const {json}=await readBody(req);
        await partnerResponse(url.searchParams.get('scenario') || 'success',null);
        const owner=req.headers.authorization===undefined?null:accounts.require(req.headers.authorization);
        const order=travel.create(json,owner);
        return send(res,201,order);
      }
      if (req.method === 'POST' && url.pathname === '/api/travel/payments/webhook') {
        const {raw,json}=await readBody(req);
        if (!verifySignature(raw,req.headers['x-demo-signature'],webhookSecret)) throw new ApiError(401,'invalid_signature');
        return send(res,200,travel.pay(json,raw));
      }
      if (req.method === 'POST' && url.pathname === '/api/travel/demo/payment') {
        const {json}=await readBody(req);
        if (!json || !['PAID','FAILED'].includes(json.status) || typeof json.orderId !== 'string') throw new ApiError(400,'invalid_demo_payment');
        authorize(req,json.orderId);
        const order=travel.get(json.orderId);
        const event={eventId:'demo_'+randomUUID(),orderId:order.id,amount:order.amount,status:json.status};
        return send(res,200,travel.pay(event,JSON.stringify(event)));
      }
      if(req.method==='POST'&&['/api/travel/demo/gateway-capture','/api/travel/demo/operator-cancel'].includes(url.pathname)){
        const {raw,json}=await readBody(req);
        if(!verifySignature(raw,req.headers['x-demo-signature'],webhookSecret))throw new ApiError(401,'invalid_signature');
        return send(res,200,url.pathname.endsWith('gateway-capture')?travel.recordGatewayCapture(json,raw):travel.operatorCancel(json));
      }
      const travelMatch=/^\/api\/travel\/orders\/([a-zA-Z0-9-]+)(?:\/(cancel|refund|review|activate|usage|amend|topup|consume|expire|withdraw|partial-refund|reconciliation|cancel-unused|amend-visa|voucher|change-reservation|cancellation-quote|cancel-with-fee|provision|reconcile-gateway))?$/.exec(url.pathname);
      if (travelMatch) {
        const [,id,action]=travelMatch;
        authorize(req,id);
        if(req.method==='POST'&&action==='provision'){
          await partnerResponse(url.searchParams.get('scenario')||'success',null);
          return send(res,200,travel.provision(id));
        }
        if(req.method==='POST'&&action==='reconcile-gateway')return send(res,200,travel.reconcileGateway(id));
        if(req.method==='POST' && action==='change-reservation')return send(res,200,travel.changeReservation(id,(await readBody(req)).json));
        if(req.method==='GET' && action==='cancellation-quote')return send(res,200,travel.cancellationQuote(id));
        if(req.method==='POST' && action==='cancel-with-fee')return send(res,200,travel.cancelWithFee(id));
        if(req.method==='POST' && action==='partial-refund')return send(res,200,travel.partialRefund(id,(await readBody(req)).json));
        if(req.method==='GET' && action==='reconciliation')return send(res,200,travel.reconciliation(id));
        if(req.method==='POST' && action==='cancel-unused')return send(res,200,travel.cancelUnusedEsim(id));
        if(req.method==='POST' && action==='amend-visa')return send(res,200,travel.amendVisa(id,(await readBody(req)).json));
        if(req.method==='GET' && action==='voucher'){
          const o=travel.get(id);
          if(!['CONFIRMED','ISSUED','ACTIVATED','SUBMITTED','APPROVED'].includes(o.status)||!o.fulfillment)throw new ApiError(409,'voucher_not_available');
          const voucher={orderId:id,reference:o.fulfillment.reference,productId:o.productId,details:o.details,synthetic:true};
          if(url.searchParams.get('download')==='1'){
            res.writeHead(200,{'content-type':'application/json; charset=utf-8','content-disposition':'attachment; filename="demo-voucher-'+id+'.json"','cache-control':'no-store'});
            return res.end(JSON.stringify(voucher,null,2));
          }
          return send(res,200,voucher);
        }
        if (req.method==='GET' && !action) return send(res,200,travel.get(id));
        if (req.method==='POST' && action==='cancel') return send(res,200,travel.cancel(id));
        if (req.method==='POST' && action==='refund') return send(res,200,travel.refund(id));
        if (req.method==='POST' && action==='topup') return send(res,200,travel.topup(id,(await readBody(req)).json));
        if (req.method==='POST' && action==='consume') return send(res,200,travel.consume(id,(await readBody(req)).json));
        if (req.method==='POST' && action==='expire') return send(res,200,travel.expire(id));
        if (req.method==='POST' && action==='withdraw') return send(res,200,travel.withdraw(id));
        if (req.method==='POST' && action==='activate') return send(res,200,travel.activate(id));
        if (req.method==='GET' && action==='usage') return send(res,200,travel.usage(id));
        if (req.method==='POST' && action==='amend') return send(res,200,travel.amend(id,(await readBody(req)).json));
        if (req.method==='POST' && action==='review') {
          const {json}=await readBody(req);
          return send(res,200,travel.reviewVisa(id,json?.decision));
        }
      }
      if(req.method==='POST'&&url.pathname==='/api/flights/search')return send(res,200,domain.searchFlights((await readBody(req)).json));
      if(req.method==='POST'&&url.pathname==='/api/flights/reprice')return send(res,200,domain.reprice((await readBody(req)).json,now()));
      const flightLedger=/^\/api\/bookings\/([a-zA-Z0-9-]+)\/reconciliation$/.exec(url.pathname);
      if(req.method==='GET'&&flightLedger)return send(res,200,domain.flightReconciliation(flightLedger[1]));
      if (req.method === 'GET' && url.pathname === '/api/offers') {
        const scenario = url.searchParams.get('scenario') || 'success';
        if (scenario === 'unavailable') throw new ApiError(503, 'partner_unavailable');
        if (scenario === 'invalid') throw new ApiError(502, 'invalid_partner_response');
        if (scenario !== 'success') throw new ApiError(400, 'unsupported_mock_scenario');
        return send(res, 200, { offers: [domain.getOffer()] });
      }
      if (req.method === 'POST' && url.pathname === '/api/bookings') {
        const { json } = await readBody(req);
        return send(res, 201, domain.createBooking(json,now()));
      }
      const ticketMatch=/^\/api\/bookings\/([a-zA-Z0-9-]+)\/(issue|void|reissue-quote|reissue-confirm)$/.exec(url.pathname);
      if(req.method==='POST' && ticketMatch)return send(res,200,domain.ticketAction(ticketMatch[1],ticketMatch[2],(await readBody(req)).json,now()));
      const bookingMatch = /^\/api\/bookings\/([a-zA-Z0-9-]+)$/.exec(url.pathname);
      if (req.method === 'GET' && bookingMatch) {
        return send(res, 200, domain.getBooking(bookingMatch[1]));
      }
      const cancelMatch = /^\/api\/bookings\/([a-zA-Z0-9-]+)\/cancel$/.exec(url.pathname);
      if (req.method === 'POST' && cancelMatch) {
        return send(res, 200, domain.cancelBooking(cancelMatch[1]));
      }
      const refundMatch = /^\/api\/bookings\/([a-zA-Z0-9-]+)\/refund$/.exec(url.pathname);
      if (req.method === 'POST' && refundMatch) {
        return send(res, 200, domain.refundBooking(refundMatch[1]));
      }
      if (req.method === 'POST' && url.pathname === '/api/payments/webhook') {
        const { raw, json } = await readBody(req);
        if (!verifySignature(raw, req.headers['x-demo-signature'], webhookSecret)) {
          throw new ApiError(401, 'invalid_signature');
        }
        return send(res, 200, domain.processPaymentEvent(json, raw));
      }
      // Local demo-only convenience endpoint: mimics a trusted payment sandbox,
      // never handles money, is never deployed to production and does not expose the secret.
      if (req.method === 'POST' && url.pathname === '/api/demo/payments') {
        const { json } = await readBody(req);
        if (!json || typeof json.bookingId !== 'string' || !['PAID', 'FAILED'].includes(json.status)) {
          throw new ApiError(400, 'invalid_demo_payment');
        }
        const booking = domain.getBooking(json.bookingId);
        const event = { eventId: `demo_${randomUUID()}`, bookingId: json.bookingId, amount: booking.amount, status: json.status };
        const raw = JSON.stringify(event);
        // Use the exact production-like event path, including an HMAC, internally.
        const signature = signPayload(raw, webhookSecret);
        if (!verifySignature(raw, signature, webhookSecret)) throw new ApiError(500, 'signature_self_check_failed');
        return send(res, 200, domain.processPaymentEvent(event, raw));
      }
      throw new ApiError(404, 'route_not_found');
    } catch (error) {
      if (error instanceof ApiError) return send(res, error.status, { error: error.code });
      return send(res, 500, { error: 'internal_error' });
    }
  });
  if(store)server.once('close',()=>store.close());
  return { server, domain };
}

function run() {
  const port = Number(process.env.PORT || 3100);
  const { server } = createAppServer({ webhookSecret: process.env.DEMO_WEBHOOK_SECRET || 'local-demo-test-only', databasePath:process.env.DEMO_DB_PATH||null });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Synthetic booking demo: http://127.0.0.1:${server.address().port}`);
    console.log('This server binds to localhost only; it performs no external API calls.');
  });
}

if (require.main === module) run();
module.exports = { createAppServer, readBody };
