// Only targets the isolated Firebase Emulator Suite.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const auth='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:';
const base='http://127.0.0.1:8080/v1/projects/demo-lifeos/databases/(default)/documents/';
const files='http://127.0.0.1:9199/v0/b/demo-lifeos.appspot.com/o';
async function post(action,body){
 const r=await fetch(auth+action+'?key=local',{method:'POST',headers:{'Content-type':'application/json'},body:JSON.stringify(body)});
 assert.equal(r.status,200,action);return r.json();
}
const credentials=()=>({email:randomUUID()+'@example.invalid',password:randomUUID(),returnSecureToken:true});
const headers=user=>user?{Authorization:'Bearer '+user.idToken}:{};
async function check(){
 const login=credentials(),a=await post('signUp',login),b=await post('signUp',credentials());
 try{
 assert.equal((await post('signInWithPassword',login)).localId,a.localId);
 const path='lifeos/'+a.localId+'/lifeosRecords/health';
 const read=(user,p=path)=>fetch(base+p,{headers:headers(user)}).then(r=>r.status);
 const commit=(user,n,p=path,extra={})=>fetch(base.slice(0,-1)+':commit',{method:'POST',headers:{...headers(user),'Content-type':'application/json'},body:JSON.stringify({writes:[{update:{name:'projects/demo-lifeos/databases/(default)/documents/'+p,fields:{revision:{integerValue:String(n)},uid:{stringValue:a.localId},json:{stringValue:'{"dashboard":{},"medicines":[],"appointments":[]}'},...extra}},updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]}]})}).then(r=>r.status);
 assert.equal(await commit(a,1),200);
 assert.equal(await read(a),200);
 assert.equal(await read(b),403);
 assert.equal(await read(null),403);
 assert.equal(await commit(a,1),403);
 assert.equal(await commit(a,2,path,{premium:{booleanValue:true}}),403);
 assert.equal(await commit(b,2),403);
 assert.equal(await commit(a,2),200);
 assert.equal(await commit(a,1,'lifeosEntitlements/'+a.localId),403);
 assert.equal(await read(a,'lifeosOrders/order_unknown'),403);
 const name=encodeURIComponent('lifeos/'+a.localId+'/photos/'+randomUUID().slice(0,21));
 const upload=await fetch(files+'?uploadType=media&name='+name,{method:'POST',headers:{...headers(a),'Content-Type':'image/png'},body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')});
 assert.equal(upload.status,200,'storage upload');
 assert.equal((await fetch(files+'/'+name+'?alt=media',{headers:headers(b)})).status,403);
 assert.ok((await fetch(files+'/'+name,{method:'DELETE',headers:headers(a)})).ok);
 console.log('Auth, record creation and update, isolation, revision checks, billing restrictions and storage passed.');
 }finally{
 await fetch(base+'lifeos/'+a.localId+'/lifeosRecords/health',{method:'DELETE',headers:{Authorization:'Bearer owner'}});
 for(const user of [a,b])await post('delete',{idToken:user.idToken});
 }
}
check().catch(e=>{console.error(e);process.exitCode=1});
