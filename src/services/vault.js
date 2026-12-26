import { NativeModules, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const vault = NativeModules.LifeVault;
export const BACKUP_KEY = '@lifeos_local_backup_v1';
export const storage = {
  getItem: (key) => vault.getItem(key),
  setItem: (key, value) => vault.setItem(key, value),
  removeItem: (key) => vault.setItem(key, null),
};

// Finish and verify every migration before Redux can write initial state.
export async function prepareVault() {
  for (const key of ['persist:lifeos_root', BACKUP_KEY]) {
    let saved = await storage.getItem(key);
    const legacy = await AsyncStorage.getItem(key);
    if (saved == null && legacy != null) {
      await storage.setItem(key, legacy);
      saved = await storage.getItem(key);
      if (saved !== legacy) throw new Error('Migration incomplete');
    }
    if (saved != null) {
      const record = JSON.parse(saved);
      if (key.startsWith('persist:')) Object.values(record).forEach((value) => JSON.parse(value));
    }
    if (legacy != null) await AsyncStorage.removeItem(key);
  }
}

export function reportWriteFailure() {
  Alert.alert('Changes could not be saved', 'Check device storage before closing LifeOS.');
}
