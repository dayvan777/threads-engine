import * as SplashScreen from 'expo-splash-screen';

/** Заставка висить, поки не готові шрифти й дані, тому порожнього екрана не буває. */
export const keepSplash = (): void => void SplashScreen.preventAutoHideAsync();
export const hideSplash = (): void => void SplashScreen.hideAsync();
