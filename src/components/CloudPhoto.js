import React,{useEffect,useState,useRef} from 'react';
import {Image,View,Text} from 'react-native';
import {useSelector} from 'react-redux';
import RNFS from 'react-native-fs';
import {nanoid} from '@reduxjs/toolkit';
import {photoRef} from '../services/firebase/photos';

// Use authenticated downloads, never public download URLs from a record.
export default function CloudPhoto({id,onError,...props}){
 const uid=useSelector(s=>s.auth.user?.uid);
 const [uri,setUri]=useState(null);
 const callback=useRef(onError);
 callback.current=onError;
 useEffect(()=>{
   let active=true;
   setUri(null);
   const path=RNFS.CachesDirectoryPath+'/lifeos-'+nanoid()+'.img';
   const clean=()=>RNFS.unlink(path).catch(()=>{});
   Promise.resolve().then(()=>photoRef(uid,id).writeToFile(path)).then(()=>{
     if(active)setUri('file://'+path);
     else clean();
   }).catch(()=>{clean();if(active){setUri(false);callback.current?.()}});
   return ()=>{active=false;clean()};
 },[id,uid]);
 return uri?<Image {...props} source={{uri}} onError={onError}/>:<View style={props.style}><Text accessibilityLabel={uri===false?'Photo unavailable':'Loading photo'}>{uri===false?'×':'…'}</Text></View>
}
