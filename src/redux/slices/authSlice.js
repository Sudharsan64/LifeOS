import {createSlice} from '@reduxjs/toolkit';
const initialState={
 user:null,isAuthenticated:false,isOnboarded:false,authLoading:true,
 preferences:{notifications:false,biometricLock:false,privateMode:false},error:null
};
const slice=createSlice({
 name:'auth',initialState,reducers:{
   setUser(state,{payload:user}){
     if(state.user?.uid!==user?.uid){
       const {biometricLock,privateMode,reduceMotion=false}=state.preferences;
       state.preferences={...initialState.preferences,biometricLock,privateMode,reduceMotion};
     }
     state.user=user;state.isAuthenticated=!!user;state.authLoading=false;state.error=null;
   },
   setOnboarded(state,action){state.isOnboarded=action.payload},
   setAuthError(state,action){state.error=action.payload;state.authLoading=false;state.isAuthenticated=false},
   updateUser(state,action){if(state.user?.uid===action.payload.uid)state.user=action.payload},
   updatePreferences(state,action){Object.assign(state.preferences,action.payload)}
 }
});
export const {setUser,setOnboarded,setAuthError,updateUser,updatePreferences}=slice.actions;
export default slice.reducer;
