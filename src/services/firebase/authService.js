import {identity} from './client';

function profile(user){
 if(!user)return null;
 const {uid,email,displayName,photoURL}=user;
 return {uid,email,displayName,photoURL};
}
export const subscribeToAuthChanges=callback=>identity.onAuthStateChanged(user=>callback(profile(user)));
export const signOutUser=()=>identity.signOut();
export const sendPasswordReset=email=>identity.sendPasswordResetEmail(email.trim());
export async function signInWithEmail(email,password){
 const {user}=await identity.signInWithEmailAndPassword(email.trim(),password);
 return profile(user);
}
export async function registerWithEmail(name,email,password){
 if(!name.trim())throw new Error('Enter your name.');
 const {user}=await identity.createUserWithEmailAndPassword(email.trim(),password);
 await user.updateProfile({displayName:name.trim()});
 if(identity.currentUser?.uid!==user.uid)throw new Error('Session changed');
 return {...profile(user),displayName:name.trim()};
}
export async function changeName(displayName){
 const user=identity.currentUser;
 await user.updateProfile({displayName});
 return {...profile(user),displayName};
}
