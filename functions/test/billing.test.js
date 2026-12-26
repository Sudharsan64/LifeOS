const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validSignature,plan,paymentState}=require('../billing');
const {createHmac}=require('node:crypto');
test('server requires a valid amount and period',()=>{
 process.env.PREMIUM_PAISE='-1'; process.env.PREMIUM_DAYS='30';
 assert.throws(plan);
 process.env.PREMIUM_PAISE='100';
 assert.equal(plan().currency,'INR');
});
test('only correctly signed payloads are accepted',()=>{
 const secret='test-only',body=Buffer.from('order_local|pay_local');
 const signature=createHmac('sha256',secret).update(body).digest('hex');
 assert.ok(validSignature(body,signature,secret));
 assert.ok(!validSignature('different',signature,secret));
 assert.ok(!validSignature(body,'',secret));
});
const order={id:'order_local',amount:100,currency:'INR'};
const payment={id:'pay_local',order_id:order.id,amount:100,currency:'INR',status:'captured',captured:true};
test('only matching captured payments qualify',()=>{
 assert.equal(paymentState(order,payment),'captured');
 assert.equal(paymentState(order,{...payment,status:'authorized'}),'pending');
 assert.equal(paymentState(order,{...payment,amount_refunded:100}),'refunded');
 for(const change of [{amount:50},{currency:'USD'},{order_id:'other'}])assert.throws(()=>paymentState(order,{...payment,...change}));
});
