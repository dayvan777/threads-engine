/** Достатньо унікальний id для записів на одному пристрої. */
export const newId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
