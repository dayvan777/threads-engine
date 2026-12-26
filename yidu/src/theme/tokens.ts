/**
 * Колір це відповідь: зелений «можна», жовтий «обережно», червоний «стоп».
 * Решта інтерфейсу чорнило на папері.
 */
export type Verdict = 'go' | 'warn' | 'stop';

export type FieldColors = {
  bg: string;
  /** Головний текст на полі. */
  ink: string;
  /** Другорядний текст на полі, контраст не нижче 4.5:1. */
  sub: string;
  line: string;
  /** Тло кнопок на полі. */
  chip: string;
  /** Заповнена кнопка на полі. */
  solid: string;
  onSolid: string;
};

export type Theme = {
  dark: boolean;
  paper: string;
  card: string;
  raised: string;
  ink: string;
  sub: string;
  faint: string;
  line: string;
  fill: string;
  fillStrong: string;
  /** Текст і дрібні значки статусів на картці. */
  text: Record<Verdict, string>;
  /** Заповнені точки, смуги і стовпчики. */
  dot: Record<Verdict, string>;
  field: Record<Verdict | 'neutral', FieldColors>;
  scrim: string;
  shadow: string;
};

const INK = '#0D1411';

const lightField = (bg: string): FieldColors => ({
  bg,
  ink: INK,
  sub: 'rgba(13,20,17,0.8)',
  line: 'rgba(13,20,17,0.24)',
  chip: 'rgba(13,20,17,0.1)',
  solid: INK,
  onSolid: '#FFFFFF',
});

const darkField = (bg: string, ink: string, sub: string, line: string, chip: string): FieldColors => ({
  bg,
  ink,
  sub,
  line,
  chip,
  solid: ink,
  onSolid: bg,
});

export const light: Theme = {
  dark: false,
  paper: '#F3F4F1',
  card: '#FFFFFF',
  raised: '#FFFFFF',
  ink: INK,
  sub: '#55605A',
  faint: '#6B756F',
  line: 'rgba(11,20,16,0.1)',
  fill: 'rgba(11,20,16,0.05)',
  fillStrong: 'rgba(11,20,16,0.09)',
  text: { go: '#0A7746', warn: '#855600', stop: '#BC2D15' },
  dot: { go: '#19B36B', warn: '#FFB800', stop: '#FF5A3C' },
  field: {
    go: lightField('#19B36B'),
    warn: lightField('#FFB800'),
    stop: lightField('#FF5A3C'),
    neutral: lightField('#DDE0DA'),
  },
  scrim: 'rgba(11,20,16,0.4)',
  shadow: '0px 8px 24px rgba(11,20,16,0.07)',
};

export const dark: Theme = {
  dark: true,
  paper: '#0B0F0D',
  card: '#151A17',
  raised: '#2A332E',
  ink: '#F1F4F2',
  sub: '#A4AFA9',
  faint: '#7B8680',
  line: 'rgba(255,255,255,0.1)',
  fill: 'rgba(255,255,255,0.07)',
  fillStrong: 'rgba(255,255,255,0.12)',
  text: { go: '#5FE0A0', warn: '#FFC94A', stop: '#FF9079' },
  dot: { go: '#2BC97D', warn: '#FFB800', stop: '#FF6A4D' },
  field: {
    go: darkField('#0D3422', '#7CF0B0', '#A9D6BE', 'rgba(124,240,176,0.26)', 'rgba(124,240,176,0.13)'),
    warn: darkField('#392A00', '#FFCF57', '#E2CB91', 'rgba(255,207,87,0.26)', 'rgba(255,207,87,0.13)'),
    stop: darkField('#48190E', '#FFA08B', '#EBB9AD', 'rgba(255,160,139,0.28)', 'rgba(255,160,139,0.14)'),
    neutral: darkField('#1D2420', '#F1F4F2', '#A4AFA9', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.08)'),
  },
  scrim: 'rgba(0,0,0,0.6)',
  shadow: '0px 8px 24px rgba(0,0,0,0.07)',
};

/** Сітка 4/8. */
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { s: 8, m: 12, l: 16, xl: 24, full: 999 } as const;
export const time = { tap: 100, quick: 150, base: 200, slow: 300 } as const;
/** Мінімальна зона дотику. */
export const HIT = 44;
/** Скільки місця навколо кнопки займає контур фокуса: стрічки, які гортаються, не мають його обрізати. */
export const RING = 4;
