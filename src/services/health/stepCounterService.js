import { Platform } from 'react-native';
import {
  aggregateRecord,
  getSdkStatus,
  initialize,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

const STEPS_PERMISSION = { accessType: 'read', recordType: 'Steps' };

export const readTodaySteps = async () => {
  if (Platform.OS !== 'android') {
    throw new Error('Automatic step tracking is currently available on Android only.');
  }

  const status = await getSdkStatus();
  if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE) {
    throw new Error('Health Connect is not available on this device.');
  }
  if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
    throw new Error('Install or update Health Connect, then try connecting again.');
  }

  const initialized = await initialize();
  if (!initialized) throw new Error('LifeOS could not connect to Health Connect.');

  const granted = await requestPermission([STEPS_PERMISSION]);
  if (!granted.some((permission) => permission.accessType === 'read' && permission.recordType === 'Steps')) {
    throw new Error('Step access was not granted. You can allow it in Health Connect settings.');
  }

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const result = await aggregateRecord({
    recordType: 'Steps',
    timeRangeFilter: {
      operator: 'between',
      startTime: start.toISOString(),
      endTime: new Date().toISOString(),
    },
  });

  return Math.max(0, Math.round(Number(result.COUNT_TOTAL) || 0));
};
