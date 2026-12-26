const {Timestamp}=require('firebase-admin/firestore');
const {paymentState}=require('./billing');
async function reconcile(db,order,payment){
 const state=paymentState(order,payment);
 if(state==='pending')return {state};
 const access=db.doc('lifeosEntitlements/'+order.uid),ref=db.doc('lifeosOrders/'+order.id);
 return db.runTransaction(async tx=>{
   const saved=(await tx.get(ref)).data();
   const current=(await tx.get(access)).data();
   if(saved.paymentId&&saved.paymentId!==payment.id)throw new Error('Payment mismatch');
   if(saved.state==='refunded')return {state:'refunded'};
   if(saved.state===state)return {state};
   tx.update(ref,{paymentId:payment.id,state});
   if(state==='refunded'){
     if(current?.orderId===order.id)tx.delete(access);
   }else{
     const expiresAt=Timestamp.fromMillis(Math.max(Date.now(),current?.expiresAt.toMillis()||0)+order.days*86400000);
     tx.set(access,{orderId:order.id,expiresAt});
   }
   return {state};
 });
}
module.exports=reconcile;
