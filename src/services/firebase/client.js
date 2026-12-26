/* global __DEV__ */
import firebase from '@react-native-firebase/app';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import storage from '@react-native-firebase/storage';

export const project=firebase.app().options.projectId;
export const emulator=project==='demo-lifeos';
export const identity=auth();
export const db=firestore();
export const bucket=storage();

if(emulator){
 if(!__DEV__)throw new Error('Firebase production configuration required');
 identity.useEmulator('http://10.0.2.2:9099');
 db.useEmulator('10.0.2.2',8080);
 bucket.useEmulator('10.0.2.2',9199);
}
// Keep offline records in the encrypted Android vault.
export const configured=db.settings({persistence:false});
