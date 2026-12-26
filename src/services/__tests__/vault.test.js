jest.mock('react-native', () => ({
  NativeModules: { LifeVault: { getItem: jest.fn(), setItem: jest.fn() } },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  removeItem: jest.fn(),
}));
import legacy from '@react-native-async-storage/async-storage';
import { vault, prepareVault } from '../vault';

beforeEach(() => jest.resetAllMocks());
test('failed verification leaves the original data intact', async () => {
  legacy.getItem.mockResolvedValueOnce('{}');
  vault.getItem.mockResolvedValueOnce(null).mockResolvedValueOnce('other');
  await expect(prepareVault()).rejects.toThrow();
  expect(legacy.removeItem).not.toHaveBeenCalled();
});
test('only a verified copy removes the legacy key', async () => {
  legacy.getItem.mockResolvedValueOnce('{}');
  vault.getItem.mockResolvedValueOnce(null).mockResolvedValueOnce('{}');
  await prepareVault();
  expect(vault.setItem).toHaveBeenCalledWith('persist:lifeos_root', '{}');
  expect(legacy.removeItem).toHaveBeenCalledTimes(1);
});
test('unavailable keystore never writes plaintext', async () => {
  vault.getItem.mockRejectedValueOnce(new Error('locked'));
  await expect(prepareVault()).rejects.toThrow('locked');
  expect(legacy.getItem).not.toHaveBeenCalled();
});
