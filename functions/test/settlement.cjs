const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8080';
const app=require('firebase-admin/app').initializeApp({projectId:'demo-lifeos'});
const db=require('firebase-admin/firestore').getFirestore(app);
const reconcile=require('../reconcile');
const uid=randomUUID(),order={id:'order_'+uid.replaceAll('-',''),uid,amount:100,currency:'INR',days:30};
const ref=db.doc('lifeosOrders/'+order.id),access=db.doc('lifeosEntitlements/'+uid);
const payment={id:'pay_local',order_id:order.id,captured:true,amount:100,currency:'INR',status:'captured'};
(async()=>{
 try{
   await ref.create(order);
   await reconcile(db,order,{...payment,status:'authorized'});
   assert.equal((await access.get()).exists,false);
   await reconcile(db,order,payment);
   const expiry=(await access.get()).data().expiresAt.toMillis();
   assert.ok(expiry>Date.now());
   await reconcile(db,order,payment);
   assert.equal((await access.get()).data().expiresAt.toMillis(),expiry);
   await reconcile(db,order,{...payment,status:'refunded'});
   await reconcile(db,order,payment);
   assert.equal((await access.get()).exists,false);
   console.log('Pending, captured, replay, full refund and late webhook verified.');
 }finally{await ref.delete();await access.delete();await db.terminate()}
})().catch(e=>{console.error(e);process.exitCode=1});
