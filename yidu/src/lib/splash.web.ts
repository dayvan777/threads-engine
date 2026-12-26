/** Заставка вже лежить у public/index.html: скрипт важкий, і на повільній мережі екран був би порожнім. */
export const keepSplash = (): void => {};
export const hideSplash = (): void => document.getElementById('splash')?.remove();
