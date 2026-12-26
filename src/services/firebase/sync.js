import firestore from '@react-native-firebase/firestore';
import {dayKey} from '../calendar';
import {startDay} from '../../redux/slices/healthSlice';
import {startMonth} from '../../redux/slices/wealthSlice';
import {normalizeRecords} from '../../redux/migrate';
import {storage,reportWriteFailure} from '../vault';
import {db,configured,project} from './client';
import {sections,decode,reconcile} from './records';

export const accountKey=uid=>'cloud:'+project+':'+uid;
export function connect(uid,store,render){
 if(!uid)return;
 const key=accountKey(uid);
 const blank=normalizeRecords({});
 const cache={}, synced=new Set(), writing=new Set(), conflicts={},errors=new Set();
 const subscriptions=[];
 let closed=false,ready=false,applying=false,previous,queue=Promise.resolve();
 const active=()=>!closed&&store.getState().auth.user?.uid===uid;
 const ref=k=>db.doc('lifeos/'+uid+'/lifeosRecords/'+k);
 function status(){
  if(!active())return;
  const problem=Object.keys(conflicts)[0];
  const text=problem?'Conflicting changes in '+problem:errors.size?'Sync failed · Retry':synced.size<3?'Waiting for Firebase':writing.size||sections.some(k=>cache[k]?.dirty)?'Saving changes…':'Synced';
  render({ready,text,problem,resolve});
 }
 function save(){
   const value=JSON.stringify(cache);
   queue=queue.then(()=>storage.setItem(key,value)).catch(reportWriteFailure);
 }
 function apply(k){
   applying=true;
   try{
     store.dispatch({type:'cloud/apply',uid,records:{[k]:decode(k,cache[k].json)}});
     previous=store.getState();
   }finally{applying=false}
 }
 function rollover(){
   const today=dayKey();
   store.dispatch(startDay(today));store.dispatch(startMonth(today.slice(0,7)));
 }
 function changed(){
  if(!active()||applying)return;
  const next=store.getState();
  let dirty=false;
  for(const k of sections){
   if(previous[k]===next[k])continue;
   const json=JSON.stringify(next[k]);
   if(json===cache[k]?.json)continue;
   cache[k]={revision:cache[k]?.revision||0,json,dirty:true};
   dirty=true;
  }
  previous=next;
  if(dirty){save();sections.forEach(send);status()}
 }
 function start(){
   if(ready||!sections.every(k=>cache[k]))return;
   sections.forEach(apply);
   ready=true;
   subscriptions.push(store.subscribe(changed));
   rollover();
 }
 async function send(k){
   if(!active()||!synced.has(k)||!cache[k]?.dirty||writing.has(k)||conflicts[k])return;
   const {json,revision}=cache[k];
   writing.add(k);errors.delete(k);
   try{
    await ref(k).set({uid,json,revision:revision+1,updatedAt:firestore.FieldValue.serverTimestamp()});
    if(!active())return;
    cache[k]={...cache[k],revision:revision+1,dirty:cache[k].json!==json};
    save();
   }catch{
    if(active())errors.add(k);
   }finally{
    writing.delete(k);
    if(active()){
     // Re-read after acknowledgement or a rejected stale revision.
     try{const snapshot=await ref(k).get({source:'server'});
       if(active())receive(k,snapshot,true)
     }catch{if(active()){errors.add(k);status()}}
    }
   }
 }
 function receive(k,snapshot,afterWrite=false){
  if(!active()||snapshot.metadata?.hasPendingWrites||writing.has(k))return;
  if(snapshot.metadata?.fromCache){synced.delete(k);status();return}
  try{
   const data=snapshot.exists?snapshot.data():{revision:0,json:JSON.stringify(blank[k])};
   decode(k,data.json);
   const remote={revision:data.revision,json:data.json,dirty:false};
   synced.add(k);
   if(afterWrite&&data.revision<(cache[k]?.revision||0))return;
   const decision=reconcile(cache[k],remote);
   if(decision==='conflict')conflicts[k]=remote;
   else if(decision==='remote'){
      delete conflicts[k];errors.delete(k);
      const different=cache[k]?.json!==remote.json;
      cache[k]=remote;
      if(different&&ready){apply(k);rollover()}
      save();
   }else if(!afterWrite||!errors.has(k))send(k);
   start();status();
  }catch{errors.add(k);status()}
 }
 function resolve(k,keepMine){
   if(!active()||!conflicts[k])return;
   const remote=conflicts[k];delete conflicts[k];
   if(keepMine){cache[k].revision=remote.revision;send(k)}
   else{cache[k]=remote;apply(k);rollover()}
   save();status();
 }
 async function begin(){
   await configured;
   const saved=JSON.parse(await storage.getItem(key)||'{}');
   if(!active())return;
   for(const k of sections)if(saved[k]){decode(k,saved[k].json);cache[k]=saved[k]}
   start();status();
   for(const k of sections)subscriptions.push(ref(k).onSnapshot({includeMetadataChanges:true},
    snap=>receive(k,snap),()=>{errors.add(k);synced.delete(k);status()}));
 }
 begin().catch(()=>{errors.add('storage');status()});
 return ()=>{closed=true;subscriptions.forEach(stop=>stop())};
}
