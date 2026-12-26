import { createContext, use } from 'react';

/** Закриває вікно з анімацією. На iOS цим займається система, тому тут null. */
export const DialogContext = createContext<(() => void) | null>(null);
export const useDialogClose = () => use(DialogContext);
