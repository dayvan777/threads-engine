import { ctx } from 'expo-router/_ctx';
import { ExpoRoot } from 'expo-router/build/ExpoRoot';
import Head from 'expo-router/head';

/** Той самий застосунок, але адреса чужого вікна нічого не каже про екран: завжди з головної. */
export const App = () => (
  <Head.Provider>
    <ExpoRoot context={ctx} location="/" />
  </Head.Provider>
);
