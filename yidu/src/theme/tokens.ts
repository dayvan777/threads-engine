/**
 * Усе зшите з клаптиків: лляне тло, кольорові нитки, товщина знизу.
 * Колір неба це відповідь: синій день «можна», бурштиновий вечір «обережно», червоні сутінки «стоп».
 */
export type Verdict = 'go' | 'warn' | 'stop';

export type FieldColors = {
  bg: string;
  /** Головний текст на полі. */
  ink: string;
  /** Другорядний текст на полі, контраст не нижче 4.5:1. */
  sub: string;
  line: string;
  /** Табличка або тиха кнопка на полі та її бік. */
  chip: string;
  chipEdge: string;
  /** Головна кнопка на полі та її бік. */
  solid: string;
  solidEdge: string;
  onSolid: string;
};

/** Пейзаж над дорогою. Далекі пагорби ближчі до кольору неба. */
export type SceneColors = {
  /** Верхня нитка числа, нижня нитка і тінь під ним. */
  thread: string;
  threadBack: string;
  under: string;
  sun: string;
  sunEdge: string;
  far: string;
  farEdge: string;
  farSeam: string;
  mid: string;
  midEdge: string;
  midSeam: string;
  near: string;
  nearEdge: string;
  nearSeam: string;
  tree: string;
  treeEdge: string;
  wall: string;
  cloud: string;
  cloudEdge: string;
  road: string;
  roadEdge: string;
  /** Текст на дорозі, риски «ще можна» і риски «вже був». */
  onRoad: string;
  used: string;
};

/** Клапоть, який натискається: обличчя, бік, нитка шва і текст. */
export type PatchColors = { face: string; edge: string; seam: string; ink: string };

export type Theme = {
  dark: boolean;
  paper: string;
  /** Переплетення ниток на тлі. */
  weave: string;
  card: string;
  raised: string;
  /** Бік білої картки. */
  edge: string;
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
  scene: Record<Verdict, SceneColors>;
  patch: Record<'blue' | 'yellow' | 'red' | 'linen' | 'navy', PatchColors>;
  scrim: string;
  shadow: string;
};

const NAVY = '#161F30';
const PLUM = '#3A1B3F';

export const light: Theme = {
  dark: false,
  paper: '#E9EEF5',
  weave: 'rgba(60,92,146,0.11)',
  card: '#FFFFFF',
  raised: '#FFFFFF',
  edge: '#CBD5E4',
  ink: NAVY,
  sub: '#53617A',
  faint: '#5E6C85',
  line: '#D9E1EC',
  fill: '#EFF3F9',
  fillStrong: '#DFE7F2',
  text: { go: '#1B52B8', warn: '#8A5A00', stop: '#C2280F' },
  dot: { go: '#2B6FE8', warn: '#FFB42B', stop: '#F2452E' },
  field: {
    go: {
      bg: '#2567DE',
      ink: '#FFFFFF',
      sub: '#F1F6FF',
      line: 'rgba(255,255,255,0.3)',
      chip: '#1B52B8',
      chipEdge: '#15429A',
      solid: '#FFCB3D',
      solidEdge: '#CC930F',
      onSolid: NAVY,
    },
    warn: {
      bg: '#FFB42B',
      ink: PLUM,
      sub: '#5B2F4C',
      line: 'rgba(58,27,63,0.26)',
      chip: '#EE9C0E',
      chipEdge: '#C47B03',
      solid: PLUM,
      solidEdge: '#210D25',
      onSolid: '#FFFFFF',
    },
    stop: {
      bg: '#C9342B',
      ink: '#FFFFFF',
      sub: '#FFF1ED',
      line: 'rgba(255,255,255,0.3)',
      chip: '#A9231E',
      chipEdge: '#861613',
      solid: '#FFFFFF',
      solidEdge: '#E3B3AA',
      onSolid: '#7D1511',
    },
    neutral: {
      bg: '#FFFFFF',
      ink: NAVY,
      sub: '#53617A',
      line: '#D9E1EC',
      chip: '#E9EEF5',
      chipEdge: '#CBD5E4',
      solid: '#2567DE',
      solidEdge: '#1948A3',
      onSolid: '#FFFFFF',
    },
  },
  scene: {
    go: {
      thread: '#FFFFFF',
      threadBack: '#C6DAFF',
      under: '#1A53BD',
      sun: '#FFCB3D',
      sunEdge: '#DB9B10',
      far: '#4C8BF0',
      farEdge: '#3877DB',
      farSeam: '#A9C8FF',
      mid: '#3FAE68',
      midEdge: '#27854A',
      midSeam: '#A3E6BC',
      near: '#FFC93C',
      nearEdge: '#D69B17',
      nearSeam: '#A87405',
      tree: '#1F7A43',
      treeEdge: '#155C31',
      wall: '#FFFFFF',
      cloud: '#FFFFFF',
      cloudEdge: '#B9D1FB',
      road: '#232E45',
      roadEdge: '#131A29',
      onRoad: '#FFFFFF',
      used: '#FFCB3D',
    },
    warn: {
      thread: PLUM,
      threadBack: '#75405F',
      under: '#E3950B',
      sun: '#FF6B3D',
      sunEdge: '#CF4319',
      far: '#F6964A',
      farEdge: '#DE7B2E',
      farSeam: '#FFD2A3',
      mid: '#D9583B',
      midEdge: '#A93A26',
      midSeam: '#FFA98F',
      near: '#7B2F56',
      nearEdge: '#571B3B',
      nearSeam: '#D48BB2',
      tree: '#8E2F2B',
      treeEdge: '#6B1F1E',
      wall: '#FFE9C7',
      cloud: '#FFE6B0',
      cloudEdge: '#EDB850',
      road: '#2C1A3A',
      roadEdge: '#170B21',
      onRoad: '#FFFFFF',
      used: '#FFB42B',
    },
    stop: {
      thread: '#FFFFFF',
      threadBack: '#FFC9BE',
      under: '#A5221D',
      sun: '#FFB59E',
      sunEdge: '#DB8369',
      far: '#AC2A2D',
      farEdge: '#8A1D22',
      farSeam: '#E07B74',
      mid: '#7F1F2E',
      midEdge: '#5B1220',
      midSeam: '#C76A75',
      near: '#4C1428',
      nearEdge: '#330A19',
      nearSeam: '#A0596F',
      tree: '#5A1522',
      treeEdge: '#3E0C17',
      wall: '#E9A79B',
      cloud: '#E8695C',
      cloudEdge: '#B8453B',
      road: '#200A18',
      roadEdge: '#10040C',
      onRoad: '#FFFFFF',
      used: '#FFB59E',
    },
  },
  patch: {
    blue: { face: '#2567DE', edge: '#1948A3', seam: '#B9D1FF', ink: '#FFFFFF' },
    yellow: { face: '#FFCB3D', edge: '#CC930F', seam: '#A87405', ink: NAVY },
    red: { face: '#D3321C', edge: '#981F0E', seam: '#FFBBAF', ink: '#FFFFFF' },
    linen: { face: '#FFFFFF', edge: '#CBD5E4', seam: '#A9B7CE', ink: NAVY },
    navy: { face: '#232E45', edge: '#0F1625', seam: '#7F8FAF', ink: '#FFFFFF' },
  },
  scrim: 'rgba(14,20,32,0.5)',
  shadow: '0px 10px 28px rgba(22,31,48,0.12)',
};

export const dark: Theme = {
  dark: true,
  paper: '#0E1420',
  weave: 'rgba(150,180,235,0.055)',
  card: '#1A2232',
  raised: '#232D40',
  edge: '#080C14',
  ink: '#EEF3FB',
  sub: '#9DABC4',
  faint: '#8492AD',
  line: '#2A3448',
  fill: '#222C3F',
  fillStrong: '#2E3A51',
  text: { go: '#8DB4FF', warn: '#FFC94A', stop: '#FF9079' },
  dot: { go: '#4B8BFF', warn: '#FFB42B', stop: '#FF6A4D' },
  field: {
    go: {
      bg: '#132450',
      ink: '#FFFFFF',
      sub: '#C6D8FF',
      line: 'rgba(198,216,255,0.24)',
      chip: '#1F3670',
      chipEdge: '#0C1838',
      solid: '#FFCB3D',
      solidEdge: '#B07D08',
      onSolid: NAVY,
    },
    warn: {
      bg: '#3B1D3F',
      ink: '#FFD27A',
      sub: '#E9BE7F',
      line: 'rgba(255,210,122,0.24)',
      chip: '#54305A',
      chipEdge: '#271129',
      solid: '#FFC24D',
      solidEdge: '#B57A10',
      onSolid: '#2A1130',
    },
    stop: {
      bg: '#471318',
      ink: '#FFDAD3',
      sub: '#F3B4A9',
      line: 'rgba(255,185,171,0.26)',
      chip: '#641D22',
      chipEdge: '#2E090D',
      solid: '#FFB9AB',
      solidEdge: '#B5685A',
      onSolid: '#3A0A0C',
    },
    neutral: {
      bg: '#1A2232',
      ink: '#EEF3FB',
      sub: '#9DABC4',
      line: '#2A3448',
      chip: '#2A3650',
      chipEdge: '#0B101A',
      solid: '#4B8BFF',
      solidEdge: '#234E9E',
      onSolid: '#081020',
    },
  },
  scene: {
    go: {
      thread: '#FFFFFF',
      threadBack: '#93B4FF',
      under: '#0B1737',
      sun: '#F6EBC8',
      sunEdge: '#B9A877',
      far: '#1C356F',
      farEdge: '#142855',
      farSeam: '#4E70BE',
      mid: '#1C5A44',
      midEdge: '#113C2D',
      midSeam: '#4F9C80',
      near: '#7A5A18',
      nearEdge: '#523B0B',
      nearSeam: '#C79F45',
      tree: '#12402E',
      treeEdge: '#0B2A1E',
      wall: '#C3D2F2',
      cloud: '#2A4688',
      cloudEdge: '#1D3469',
      road: '#090E19',
      roadEdge: '#04070D',
      onRoad: '#FFFFFF',
      used: '#FFCB3D',
    },
    warn: {
      thread: '#FFD27A',
      threadBack: '#C78B45',
      under: '#251027',
      sun: '#FF8A4F',
      sunEdge: '#B84E20',
      far: '#5A2C4C',
      farEdge: '#421D37',
      farSeam: '#A8648F',
      mid: '#743129',
      midEdge: '#521E18',
      midSeam: '#C2705F',
      near: '#43183A',
      nearEdge: '#2B0C25',
      nearSeam: '#8F4C80',
      tree: '#4E1E1D',
      treeEdge: '#351110',
      wall: '#E0B687',
      cloud: '#6D3A56',
      cloudEdge: '#4F273E',
      road: '#150A1C',
      roadEdge: '#0A040E',
      onRoad: '#FFFFFF',
      used: '#FFC24D',
    },
    stop: {
      thread: '#FFDAD3',
      threadBack: '#E08B7E',
      under: '#2E090D',
      sun: '#E88D78',
      sunEdge: '#A5503F',
      far: '#5F1A20',
      farEdge: '#470F14',
      farSeam: '#A85A58',
      mid: '#451019',
      midEdge: '#2F080F',
      midSeam: '#8E4049',
      near: '#2C0A17',
      nearEdge: '#1B040D',
      nearSeam: '#6F3448',
      tree: '#380B14',
      treeEdge: '#23050B',
      wall: '#C08378',
      cloud: '#772A2E',
      cloudEdge: '#561A1E',
      road: '#12050D',
      roadEdge: '#080205',
      onRoad: '#FFFFFF',
      used: '#FFB9AB',
    },
  },
  patch: {
    blue: { face: '#2B6FE8', edge: '#16408F', seam: '#B9D1FF', ink: '#FFFFFF' },
    yellow: { face: '#FFCB3D', edge: '#B07D08', seam: '#A87405', ink: NAVY },
    red: { face: '#D3321C', edge: '#7E1608', seam: '#FFBBAF', ink: '#FFFFFF' },
    linen: { face: '#232D40', edge: '#080C14', seam: '#5D6D8C', ink: '#EEF3FB' },
    navy: { face: '#EEF3FB', edge: '#9FADC7', seam: '#8C9BB8', ink: NAVY },
  },
  scrim: 'rgba(4,7,13,0.68)',
  shadow: '0px 10px 28px rgba(0,0,0,0.3)',
};

/** Сітка 4/8. */
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { s: 10, m: 14, l: 18, xl: 24, full: 999 } as const;
export const time = { tap: 90, quick: 150, base: 220, slow: 320 } as const;
/** Мінімальна зона дотику. */
export const HIT = 44;
/** Скільки місця навколо кнопки займає контур фокуса: стрічки, які гортаються, не мають його обрізати. */
export const RING = 4;
/** Товщина клаптя знизу: на скільки втискається кнопка. */
export const EDGE = 5;
