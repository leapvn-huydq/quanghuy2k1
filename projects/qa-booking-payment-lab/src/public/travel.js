'use strict';
const $=id=>document.getElementById(id);
const money=n=>n.toLocaleString('en-US')+' VND';
let type='hotel',selected=null,order=null,busy=false,searchVersion=0;
async function call(path,body){
  const res=await fetch('/api/travel/'+path,body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const json=await res.json();if(!res.ok)throw Error(json.error+' (HTTP '+res.status+')');return json;
}
function tell(message){$('feedback').textContent=message;}
function render(){
  $('fields').disabled=busy||!selected||!!order;
  $('status').textContent=order?.status||'NOT CREATED';
  $('reference').textContent=order?.fulfillment?.reference||'';
  for(const b of document.querySelectorAll('[data-action]')){
    const action=b.dataset.action,s=order?.status;
    b.disabled=busy||!order||!((['paid','failed'].includes(action)&&s==='PENDING_PAYMENT')||(action==='cancel'&&['PENDING_PAYMENT','PAYMENT_FAILED'].includes(s))||(action==='refund'&&s==='CONFIRMED'&&['hotel','tour'].includes(order.type))||(['approve','reject'].includes(action)&&order.type==='visa'&&s==='SUBMITTED'));
  }
  for(const b of document.querySelectorAll('nav button'))b.disabled=busy;
}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){tell(e.message);}finally{busy=false;render();}}
function field(label,id,kind,value){const el=document.createElement('label');el.append(label);const input=document.createElement('input');input.id=id;input.type=kind;if(kind==='checkbox'){input.checked=value;}else{input.value=value;}el.append(input);$('specific').append(el);}
function choose(p){
  selected=p;order=null;$('selected').textContent=p.name;$('quantity').value=1;$('price').textContent='—';$('specific').replaceChildren();
  if(p.type==='hotel'){field('Check-in','checkIn','date','2027-03-10');field('Check-out','checkOut','date','2027-03-12');field('Guests','guests','number','2');}
  if(p.type==='esim')field('Device supports eSIM','compatible','checkbox',false);
  if(p.type==='visa')field('Synthetic document checklist complete','documentsReady','checkbox',false);
  if(p.type==='tour')field('Departure date','departure','date',p.departure);
  tell('Product selected. Calculate a quote or create a synthetic order.');render();
}
async function search(){
  const version=++searchVersion;
  $('catalog-title').textContent={hotel:'Hotels',esim:'eSIM plans',visa:'Visa assistance',tour:'Tours'}[type];
  const data=await call('products?type='+type+'&q='+encodeURIComponent($('query').value));
  if(version!==searchVersion)return;
  $('catalog').replaceChildren();
  for(const p of data.products){const card=document.createElement('article');card.className='product';const name=document.createElement('h3');name.textContent=p.name;const desc=document.createElement('p');desc.textContent=p.destination+' · '+money(p.unitPrice)+' / '+p.unit;const button=document.createElement('button');button.textContent='Select';button.dataset.testid='select-'+p.id;button.addEventListener('click',()=>{if(!busy)choose(p);});card.append(name,desc,button);$('catalog').append(card);}
  if(!data.products.length)$('catalog').textContent='No products found.';
}
function payload(){
  const data={productId:selected.id,quantity:Number($('quantity').value),customerRef:$('customer').value};
  if(typeOf()==='hotel')Object.assign(data,{checkIn:$('checkIn').value,checkOut:$('checkOut').value,guests:Number($('guests').value)});
  if(typeOf()==='esim')data.compatible=$('compatible').checked;
  if(typeOf()==='visa')data.documentsReady=$('documentsReady').checked;
  if(typeOf()==='tour')data.departure=$('departure').value;
  return data;
}
function typeOf(){return selected.type;}
for(const b of document.querySelectorAll('nav button'))b.addEventListener('click',()=>run(async()=>{type=b.dataset.type;for(const other of document.querySelectorAll('nav button'))other.setAttribute('aria-pressed',String(other===b));$('query').value='';await search();}));
$('search').addEventListener('submit',e=>{e.preventDefault();run(search);});
$('quote').addEventListener('click',()=>run(async()=>{const q=await call('quote',payload());$('price').textContent=money(q.amount);tell('Server quote calculated.');}));
$('checkout').addEventListener('submit',e=>{e.preventDefault();run(async()=>{order=await call('orders',payload());$('price').textContent=money(order.amount);tell('Order created: '+order.id);});});
for(const b of document.querySelectorAll('[data-action]'))b.addEventListener('click',()=>run(async()=>{const action=b.dataset.action;if(['paid','failed'].includes(action)){order=(await call('demo/payment',{orderId:order.id,status:action==='paid'?'PAID':'FAILED'})).order;}else if(['approve','reject'].includes(action)){order=await call('orders/'+order.id+'/review',{decision:action==='approve'?'APPROVED':'REJECTED'});}else{order=await call('orders/'+order.id+'/'+action,{});}tell('Order status: '+order.status);}));
document.querySelector('[data-type=hotel]').setAttribute('aria-pressed','true');render();run(search);