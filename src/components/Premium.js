import React,{useEffect,useState} from 'react';
import {Text,View,Alert} from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import {identity,project,emulator} from '../services/firebase/client';
import {useTheme} from '../theme/ThemeProvider';
import {Button} from './common';

async function request(name,data={}){
 const base=emulator?'http://10.0.2.2:5001/'+project+'/us-central1':'https://us-central1-'+project+'.cloudfunctions.net';
 const token=await identity.currentUser.getIdToken();
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),15000);
 try{
 const result=await fetch(base+'/'+name,{method:'POST',signal:controller.signal,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!result.ok)throw new Error('Payment service unavailable');
 return await result.json();
 }finally{clearTimeout(timer)}
}
export default function Premium({premium,expires}){
 const {colors}=useTheme();
 const [price,setPrice]=useState(null);
 const [attempt,retry]=useState(0);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
   if(premium)return;
   let active=true;
   request('premiumPlan').then(p=>{if(active)setPrice(p)}).catch(()=>{if(active)setPrice(false)});
   return ()=>{active=false};
 },[attempt,premium]);
 async function buy(){
  setBusy(true);
  let submitted=false;
  try{
    const user=identity.currentUser;
    const order=await request('createPremiumOrder',price);
    if(order.amount!==price.amount||order.days!==price.days||order.keyId.startsWith('rzp_test_')!==price.test)throw new Error();
    const result=await RazorpayCheckout.open({name:'LifeOS',description:'Premium · '+order.days+' days',amount:order.amount,currency:order.currency,key:order.keyId,order_id:order.id,prefill:{email:user.email,name:user.displayName||''}});
    submitted=true;
    const verified=await request('verifyPremiumPayment',result);
    if(verified.state!=='captured')Alert.alert('Payment pending','Premium activates after Razorpay confirms capture.');
  }catch(e){
    Alert.alert(submitted?'Verification pending':'Checkout incomplete',submitted?'Check your plan before paying again.':e?.description||'Check your connection and retry.');
  }finally{setBusy(false)}
 }
 return <View style={{gap:16}}>
 <Text style={{color:colors.textPrimary,fontWeight:'700',fontSize:20}}>LifeOS Premium</Text>
 <Text style={{color:colors.textSecondary}}>Weekly activity totals, check-ins and spending by category.</Text>
 {premium?<Text style={{color:colors.success}}>Active until {new Date(expires).toLocaleDateString()}</Text>:price===false?<>
 <Text style={{color:colors.textPrimary}}>Checkout is unavailable. No payment has been taken.</Text>
 <Button title="Retry" variant="outline" onPress={()=>{setPrice(null);retry(x=>x+1)}}/></>:price?
 <><Text style={{color:colors.textPrimary}}>{price.test?'Test checkout · ':''}{price.days} days · One payment · No automatic renewal</Text>
 <Button title={'Pay ₹'+(price.amount/100).toFixed(2)+' with Razorpay'} loading={busy} onPress={buy}/></>:
 <Text style={{color:colors.textSecondary}}>Checking price…</Text>}
 </View>
}
