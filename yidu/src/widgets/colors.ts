// Відносні шляхи навмисно: Xcode збирає віджет окремо і псевдонім @/ там не працює.
import { dark, light, type Theme, type Verdict } from '../theme/tokens';
import { flatten } from '../theme/flatten';

/** Віджет не бачить теми застосунку, тому кольори їдуть до нього разом із даними. */
export type Tone = { bg: string; ink: string; sub: string; empty: string };
export type Tones = { light: Tone; dark: Tone };

const tone = (theme: Theme, state: Verdict | 'neutral'): Tone => {
  const f = theme.field[state];
  return { bg: f.bg, ink: f.ink, sub: flatten(f.sub, f.bg), empty: flatten(f.line, f.bg) };
};

export const tonesOf = (state: Verdict | 'neutral'): Tones => ({ light: tone(light, state), dark: tone(dark, state) });

/** Dynamic Island завжди чорний, тому там лише світлі тони. */
export const islandTone = (state: Verdict): string => dark.text[state];
