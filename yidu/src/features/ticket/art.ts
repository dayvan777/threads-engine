import { type Art, at, felt } from '@/art/shape';
import { THREAD as C } from '@/art/thread';

/** Паперовий квиток із відривним корінцем. Поле 96×60. */
const ticketArt: Art[] = [
  ...felt(
    'M8 0L54 0C54 8 70 8 70 0L88 0C93 0 96 3 96 8L96 52C96 57 93 60 88 60L70 60C70 52 54 52 54 60L8 60C3 60 0 57 0 52L0 8C0 3 3 0 8 0Z',
    {
      fill: C.white,
      edge: C.whiteEdge,
      thick: 4,
      print: [
        { d: 'M62 -2L98 -2L98 62L62 62Z', fill: C.yellow },
        { d: 'M14 20H44', stroke: C.whiteEdge, width: 3, dash: [4, 5], cap: 'butt' },
        { d: 'M10 20A5 5 0 1 0 20 20A5 5 0 1 0 10 20Z', fill: C.blue },
        { d: 'M38 20A5 5 0 1 0 48 20A5 5 0 1 0 38 20Z', fill: C.red },
        { d: 'M12 36H46M12 46H34', stroke: C.whiteEdge, width: 4 },
      ],
    },
  ),
  { d: 'M62 11V50', stroke: C.yellowEdge, width: 2, dash: [4, 4], cap: 'butt' },
];
/** Той самий квиток у дзьобі Клека. */
export const TICKET = [at(238, 86, ticketArt, { rotate: 7 })];
