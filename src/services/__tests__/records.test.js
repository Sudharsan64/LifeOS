import {reconcile,decode} from '../firebase/records';
import auth,{setUser,updatePreferences} from '../../redux/slices/authSlice';
test('a stale offline edit requires an explicit choice',()=>{
 expect(reconcile({json:'a',revision:1,dirty:true},{revision:2,json:'b'})).toBe('conflict');
 expect(reconcile({json:'a',revision:1,dirty:true},{revision:1,json:'b'})).toBe('upload');
 expect(reconcile({json:'a',revision:1,dirty:true},{revision:2,json:'a'})).toBe('remote');
});
test('malformed sections do not replace local records',()=>{
 expect(()=>decode('wealth','{"transactions":{}}')).toThrow();
});
test('switching Firebase accounts clears user preferences and keeps device protection',()=>{
 let state=auth(undefined,setUser({uid:'first'}));
 state=auth(state,updatePreferences({notifications:true,biometricLock:true,lastBackup:'yesterday'}));
 state=auth(state,setUser({uid:'second'}));
 expect(state.preferences).toMatchObject({notifications:false,biometricLock:true});
 expect(state.preferences.lastBackup).toBeUndefined();
});
