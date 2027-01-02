/** Те саме шифрування, що в браузері: у тестах немає CryptoKit, а формат в обох однаковий. */
const { default: aes } = jest.requireActual('../../node_modules/expo-crypto/build/aes/ExpoCryptoAES.web');

/** Те, що бачить застосунок замість `expo-crypto`. */
export const module = {
  getRandomBytes: (n: number) => crypto.getRandomValues(new Uint8Array(n)),
  randomUUID: () => crypto.randomUUID(),
  AESEncryptionKey: aes.EncryptionKey,
  AESSealedData: aes.SealedData,
  aesEncryptAsync: aes.encryptAsync.bind(aes),
  aesDecryptAsync: aes.decryptAsync.bind(aes),
};
