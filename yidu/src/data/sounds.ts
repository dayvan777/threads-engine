/** Звуки синтезує scripts/build-sounds.py: короткі, теплі й тихі. */
export const SOUNDS = {
  /** Удар штампа. */
  stamp: require('@/assets/sounds/stamp.m4a'),
  /** Клек клекоче дзьобом. */
  clack: require('@/assets/sounds/clack.m4a'),
  /** Блискавка: щось пришито або застебнуто. */
  stitch: require('@/assets/sounds/stitch.m4a'),
  /** Вийшло: чотири струни цимбалів. */
  success: require('@/assets/sounds/success.m4a'),
  /** Ложечка торкає склянку. */
  tea: require('@/assets/sounds/tea.m4a'),
  /** Перемикач. */
  tick: require('@/assets/sounds/tick.m4a'),
} as const;

export type Sound = keyof typeof SOUNDS;
