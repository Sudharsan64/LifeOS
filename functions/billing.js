const {createHmac,timingSafeEqual}=require('node:crypto');
function validSignature(body,signature,secret){
 if(!secret||typeof signature!=='string'||!/^[a-f0-9]{64}$/i.test(signature))return false;
 const expected=createHmac('sha256',secret).update(body).digest();
 return timingSafeEqual(expected,Buffer.from(signature,'hex'));
}
function plan(){
 const amount=Number(process.env.PREMIUM_PAISE), days=Number(process.env.PREMIUM_DAYS);
 if(!Number.isSafeInteger(amount)||amount<100||amount>100000000||!Number.isSafeInteger(days)||days<1||days>3660)throw new Error('Plan unavailable');
 return {amount,days,currency:'INR'};
}
function paymentState(order,payment){
 if(!order||payment.order_id!==order.id||payment.currency!==order.currency||
    payment.amount!==order.amount||!/^pay_[A-Za-z0-9]+$/.test(payment.id))throw new Error('Order mismatch');
 if(payment.status==='refunded'||payment.amount_refunded>=order.amount)return 'refunded';
 if(payment.status==='captured'&&payment.captured===true)return 'captured';
 return 'pending';
}
module.exports={validSignature,plan,paymentState};
