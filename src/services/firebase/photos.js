import {nanoid} from '@reduxjs/toolkit';
import {bucket,identity} from './client';

export function photoRef(uid,id){
 if(!uid||uid!==identity.currentUser?.uid||!/^[-_a-zA-Z0-9]{21}$/.test(id))throw new Error('Invalid photo reference');
 return bucket.ref('lifeos/'+uid+'/photos/'+id);
}
export async function uploadPhotos(assets){
 const uid=identity.currentUser?.uid;
 const saved=[];
 try{
  for(const item of assets){
    const id=nanoid();
    const type=item.type||'image/jpeg';
    if(item.fileSize>10*1024*1024||!/^image\/(jpeg|png|webp|heic|heif)$/.test(type))throw new Error('Choose a supported photo under 10 MB.');
    await photoRef(uid,id).putFile(item.uri.replace(/^file:\/\//,''),{contentType:type});
    saved.push({id,fileName:item.fileName||'Photo',width:item.width||null,height:item.height||null});
  }
  if(identity.currentUser?.uid!==uid)throw new Error('Account changed');
  return saved;
 }catch(error){
  if(identity.currentUser?.uid===uid)await Promise.all(saved.map(item=>photoRef(uid,item.id).delete().catch(()=>{})));
  throw error;
 }
}
