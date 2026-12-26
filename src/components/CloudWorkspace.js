import React,{useState,useEffect} from 'react';
import {View,Text,Alert} from 'react-native';
import {useSelector,useStore} from 'react-redux';
import {connect} from '../services/firebase/sync';
import {db,configured,emulator} from '../services/firebase/client';
import {signOutUser} from '../services/firebase/authService';
import {useTheme} from '../theme/ThemeProvider';
import {Button} from './common';
import MainTabs from '../navigation/MainTabs';

import {Context} from '../hooks/useCloud';
export default function CloudWorkspace(){
 const uid=useSelector(s=>s.auth.user?.uid);
 const store=useStore();
 const {colors}=useTheme();
 const [attempt,retry]=useState(0);
 const [sync,setSync]=useState({});
 const [expires,setExpires]=useState(0);
 const [now,setNow]=useState(Date.now());
 useEffect(()=>connect(uid,store,setSync),[uid,store,attempt]);
 useEffect(()=>{
   if(!uid)return;
   let stop,active=true;
   configured.then(()=>{
    if(active)stop=db.doc('lifeosEntitlements/'+uid).onSnapshot(snap=>{
      setExpires(snap.data()?.expiresAt?.toMillis?.()||0);setNow(Date.now());
    },()=>setExpires(0));
   }).catch(()=>setExpires(0));
   const timer=setInterval(()=>setNow(Date.now()),30000);
   return ()=>{active=false;stop?.();clearInterval(timer)};
 },[uid]);
 const refresh=()=>{setSync({});retry(n=>n+1)};
 if(!sync.ready)return <View style={{flex:1,padding:28,gap:16,justifyContent:'center',backgroundColor:colors.background}}>
 <Text style={{color:colors.textPrimary,fontSize:18}}>{sync.text||'Opening your records…'}</Text>
 <Text style={{color:colors.textSecondary}}>The first sync requires a connection.</Text>
 <Button title="Retry" onPress={refresh}/><Button title="Sign out" variant="outline" onPress={()=>signOutUser().catch(()=>Alert.alert('Sign out failed'))}/>
 </View>;
 const manage=()=>sync.problem?Alert.alert('Resolve '+sync.problem+' conflict','Choose the version to keep. The other version will be overwritten.',[
 {text:'Cancel',style:'cancel'},{text:'Use cloud',onPress:()=>sync.resolve(sync.problem,false)},{text:'Keep this device',onPress:()=>sync.resolve(sync.problem,true)}
 ]):refresh();
 return <Context.Provider value={{premium:expires>now,expires,status:(emulator?'Local emulator · ':'Firebase · ')+sync.text,manage}}>
 <MainTabs/>
 </Context.Provider>
}
