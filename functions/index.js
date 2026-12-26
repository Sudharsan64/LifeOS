const {onRequest}=require('firebase-functions/v2/https');
const {defineSecret}=require('firebase-functions/params');
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,Timestamp}=require('firebase-admin/firestore');
const Razorpay=require('razorpay');
const {validSignature,plan}=require('./billing');
initializeApp();
const db=getFirestore();
const key=defineSecret('RAZORPAY_KEY_ID'),secret=defineSecret('RAZORPAY_KEY_SECRET'),webhook=defineSecret('RAZORPAY_WEBHOOK_SECRET');
const options={region:'us-central1',maxInstances:5,invoker:'public',secrets:[key,secret]};
function gateway(){
 if(process.env.FUNCTIONS_EMULATOR==='true'&&!key.value().startsWith('rzp_test_'))throw new Error('Test keys required');
 return new Razorpay({key_id:key.value(),key_secret:secret.value()});
}
const orders=db.collection('lifeosOrders');
const entitlement=uid=>db.doc('lifeosEntitlements/'+uid);
const orderId=id=>typeof id==='string'&&/^order_[a-zA-Z0-9]+$/.test(id);
const paymentId=id=>typeof id==='string'&&/^pay_[a-zA-Z0-9]+$/.test(id);
function api(handler){
 return onRequest(options,async(req,res)=>{
   res.set('Cache-Control','no-store');
   if(req.method!=='POST')return res.sendStatus(405);
   const token=req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
   if(!token)return res.sendStatus(401);
   let uid;
   try{({uid}=await getAuth().verifyIdToken(token,true))}catch{return res.sendStatus(401)}
   try{return res.json(await handler(uid,req.body||{}))}
   catch{return res.status(503).json({error:'Billing unavailable. Check your plan before retrying.'})}
 });
}
exports.premiumPlan=api(async()=>({...plan(),test:key.value().startsWith('rzp_test_')}));
exports.createPremiumOrder=api(async(uid,quote)=>{
 const price=plan();
 if(price.amount!==quote.amount||price.days!==quote.days)throw new Error('Price changed');
 const lock=db.doc('lifeosCheckout/'+uid);
 const now=Date.now(),keyId=key.value();
 const prior=await db.runTransaction(async tx=>{
   const active=(await tx.get(entitlement(uid))).data();
   if(active?.expiresAt.toMillis()>now)throw new Error('Already active');
   const existing=(await tx.get(lock)).data();
   if(existing?.validUntil>now){
     if(!existing.id)throw new Error('Order pending');
     const order=(await tx.get(orders.doc(existing.id))).data();
     if(order?.keyId===keyId&&order.amount===price.amount&&order.days===price.days&&!order.paymentId)return order;
   }
   tx.set(lock,{validUntil:now+60000});
   return null;
 });
 let order=prior;
 if(!order){
   const receipt=orders.doc().id;
   const result=await gateway().orders.create({amount:price.amount,currency:price.currency,receipt});
   if(!orderId(result.id))throw new Error('Bad order');
   order={...price,keyId,uid,id:result.id,createdAt:Timestamp.now()};
   const batch=db.batch();
   batch.create(orders.doc(order.id),order);
   batch.set(lock,{validUntil:now+1200000,id:order.id});
   await batch.commit();
 }
 return {...price,keyId,id:order.id};
});
const reconcile=require('./reconcile');
exports.verifyPremiumPayment=api(async(uid,body)=>{
 const {razorpay_order_id:id,razorpay_payment_id:pid,razorpay_signature:signature}=body;
 if(!orderId(id)||!paymentId(pid))throw new Error('Invalid reference');
 const order=(await orders.doc(id).get()).data();
 if(order?.uid!==uid||order.keyId!==key.value()||!validSignature(order.id+'|'+pid,signature,secret.value()))throw new Error('Not verified');
 const payment=await gateway().payments.fetch(pid);
 if(payment.id!==pid)throw new Error('Unexpected payment');
 return reconcile(db,order,payment);
});
exports.razorpayWebhook=onRequest({...options,secrets:[key,secret,webhook]},async(req,res)=>{
 if(req.method!=='POST'||!validSignature(req.rawBody,req.get('x-razorpay-signature'),webhook.value()))return res.sendStatus(403);
 if(!['payment.captured','order.paid','refund.processed'].includes(req.body.event))return res.sendStatus(204);
 const payload=req.body.payload;
 const pid=payload?.payment?.entity?.id||payload?.refund?.entity?.payment_id;
 if(!paymentId(pid))return res.sendStatus(400);
 try{
   const payment=await gateway().payments.fetch(pid);
   if(!orderId(payment.order_id))return res.sendStatus(204);
   const order=(await orders.doc(payment.order_id).get()).data();
   if(order&&order.keyId===key.value())await reconcile(db,order,payment);
   return res.sendStatus(204);
 }catch{return res.sendStatus(503)}
});

// Remove cloud images after the record change commits. Never accept a storage
// path from the device, and recheck references on out-of-order events.
const {onDocumentUpdated}=require('firebase-functions/v2/firestore');
const {getStorage}=require('firebase-admin/storage');
function photoIds(snapshot){
 const ids=new Set();
 if(!snapshot.exists)return ids;
 const record=JSON.parse(snapshot.data().json);
 const collect=id=>{if(typeof id==='string'&&/^[-a-zA-Z0-9_]{21}$/.test(id))ids.add(id)};
 for(const memory of record.memories||[])for(const photo of memory.photos||[])collect(photo.id);
 for(const medicine of record.medicines||[])for(const dose of medicine.sessions||[])collect(dose.proof?.id);
 return ids;
}
exports.deleteRemovedPhotos=onDocumentUpdated({document:'lifeos/{uid}/lifeosRecords/{section}',region:'us-central1',maxInstances:3},async event=>{
 const {section,uid}=event.params;
 if(!['health','relationship'].includes(section))return;
 const old=photoIds(event.data.before),after=photoIds(event.data.after);
 const removed=[...old].filter(id=>!after.has(id));
 if(!removed.length)return;
 const current=photoIds(await event.data.after.ref.get());
 for(const id of removed)if(!current.has(id))await getStorage().bucket().file('lifeos/'+uid+'/photos/'+id).delete({ignoreNotFound:true});
});
