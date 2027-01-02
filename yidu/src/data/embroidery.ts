import type { Motif } from './motifs';

/** Як лягає нитка: звичайний хрестик, біле по білому з тінню, самі контури, світлий візерунок на темному шитві. */
export type Stitching = 'cross' | 'relief' | 'outline' | 'ground';

export type StyleId =
  'naddnipro' | 'poltava' | 'sloboda' | 'polissia' | 'podillia' | 'borshchiv' | 'bukovyna' | 'kosmach' | 'sokal' | 'zakarpattia';

/** Тема рушника. Назва завжди «за мотивами»: це наш малюнок, а не музейний зразок. */
export type Style = {
  id: StyleId;
  title: string;
  /** «За мотивами борщівської вишивки» */
  label: string;
  about: string;
  cloth: string;
  main: readonly string[];
  second: readonly string[];
  /** Мотиви для довгих поїздок і вузькі для коротких. */
  tall: readonly Motif[];
  thin: readonly Motif[];
  stitching: Stitching;
};

/** Кольори ниток підібрано за словесними описами вишивки, а не виміряно з тканини. */
export const STYLES: readonly Style[] = [
  {
    id: 'naddnipro',
    title: 'Наддніпрянська',
    label: 'За мотивами наддніпрянської вишивки',
    about: 'Червоне з чорним: квітуче дерево у вазоні й птахи на гілках.',
    cloth: '#F6F0E4',
    main: ['#B71F33'],
    second: ['#1A1718'],
    tall: ['tree', 'birds', 'rose'],
    thin: ['chain', 'wave'],
    stitching: 'cross',
  },
  {
    id: 'poltava',
    title: 'Полтавська',
    label: 'За мотивами полтавської вишивки білим по білому',
    about: 'Гілки й листя, що оживають, коли на них падає світло.',
    cloth: '#DDD0B5',
    main: ['#FFFFFF'],
    second: ['#F3EDDF'],
    tall: ['tree', 'oak', 'kalyna'],
    thin: ['chain', 'endless'],
    stitching: 'relief',
  },
  {
    id: 'sloboda',
    title: 'Слобожанська',
    label: 'За мотивами слобожанської вишивки',
    about: 'Червоне з синім на білому: дубове листя, калина й ромби з відростками.',
    cloth: '#FAF6EC',
    main: ['#B7282E'],
    second: ['#2F4F8A'],
    tall: ['oak', 'hooks', 'kalyna'],
    thin: ['chain', 'teeth'],
    stitching: 'cross',
  },
  {
    id: 'polissia',
    title: 'Поліська',
    label: 'За мотивами поліської вишивки',
    about: 'Червоні ромби й зорі рівними смугами, схожі на ткання.',
    cloth: '#EEE5D2',
    main: ['#B8232B'],
    second: ['#B8232B'],
    tall: ['rose', 'hooks'],
    thin: ['chain', 'wave'],
    stitching: 'cross',
  },
  {
    id: 'podillia',
    title: 'Подільська',
    label: 'За мотивами подільської вишивки',
    about: 'Чорний графічний малюнок із червоним: ромби, «баранячі роги», безконечник.',
    cloth: '#F5EFE2',
    main: ['#1E1A1B'],
    second: ['#B2262C'],
    tall: ['horns', 'rose'],
    thin: ['endless', 'chain'],
    stitching: 'cross',
  },
  {
    id: 'borshchiv',
    title: 'Борщівська',
    label: 'За мотивами борщівської вишивки',
    about: 'Густе чорне шиття, крізь яке проблискують кольорові цятки.',
    cloth: '#F1EADB',
    main: ['#1B1718'],
    second: ['#D9A930', '#C23A46', '#5C9A5C'],
    tall: ['horns', 'hooks'],
    thin: ['chain', 'endless'],
    stitching: 'ground',
  },
  {
    id: 'bukovyna',
    title: 'Буковинська',
    label: 'За мотивами буковинської вишивки',
    about: 'Різнобарвний дрібний візерунок, у якому поблискують бісер і металева нитка.',
    cloth: '#F4EDDF',
    main: ['#8C1D33', '#1A1518'],
    second: ['#2F6B4F', '#C08E1C', '#2D4F8F'],
    tall: ['tree', 'horns', 'rose'],
    thin: ['chain', 'wave'],
    stitching: 'cross',
  },
  {
    id: 'kosmach',
    title: 'Космацька',
    label: 'За мотивами космацької вишивки',
    about: 'Дрібний густий хрестик у жовтому, помаранчевому й червоному, з краплею зеленого.',
    cloth: '#F6EFE1',
    main: ['#DD6E1C', '#C3262E', '#E0A015'],
    second: ['#3E7D4A', '#E0A015', '#C3262E'],
    tall: ['hooks', 'oak'],
    thin: ['endless', 'teeth'],
    stitching: 'cross',
  },
  {
    id: 'sokal',
    title: 'Сокальська',
    label: 'За мотивами сокальської вишивки',
    about: 'Чорний візерунок на білому, легкий, як мереживо.',
    cloth: '#FCFAF5',
    main: ['#17161A'],
    second: ['#17161A'],
    tall: ['rose', 'oak'],
    thin: ['chain', 'endless'],
    stitching: 'outline',
  },
  {
    id: 'zakarpattia',
    title: 'Закарпатська',
    label: 'За мотивами закарпатської вишивки',
    about: 'Синьо-червона кривуля і зірки, які тут звали «косичками».',
    cloth: '#F6F0E3',
    main: ['#2C4F86'],
    second: ['#B52A24'],
    tall: ['rose', 'hooks'],
    thin: ['wave', 'teeth'],
    stitching: 'cross',
  },
];

export const styleOf = (id: StyleId): Style => STYLES.find((s) => s.id === id) ?? STYLES[0];

/**
 * «Звідки твій рід?» Для краю без окремої теми показуємо найближчі за мотивами і чесно про це кажемо.
 * Для Криму теми немає: орьнек має малювати кримськотатарський художник, і це не «українська вишиванка».
 */
export type Region = { name: string; styles: readonly StyleId[]; own?: boolean };
export const REGIONS: readonly Region[] = [
  { name: 'Вінниччина', styles: ['podillia'], own: true },
  { name: 'Волинь', styles: ['polissia'], own: true },
  { name: 'Дніпропетровщина', styles: ['naddnipro', 'sloboda'] },
  { name: 'Донеччина', styles: ['sloboda', 'naddnipro'] },
  { name: 'Житомирщина', styles: ['polissia', 'podillia'], own: true },
  { name: 'Закарпаття', styles: ['zakarpattia'], own: true },
  { name: 'Запоріжжя', styles: ['naddnipro', 'sloboda'] },
  { name: 'Івано-Франківщина', styles: ['kosmach', 'bukovyna'], own: true },
  { name: 'Київщина', styles: ['naddnipro'], own: true },
  { name: 'Кіровоградщина', styles: ['naddnipro', 'podillia'] },
  { name: 'Крим', styles: [] },
  { name: 'Луганщина', styles: ['sloboda'], own: true },
  { name: 'Львівщина', styles: ['sokal'], own: true },
  { name: 'Миколаївщина', styles: ['naddnipro', 'poltava'] },
  { name: 'Одещина', styles: ['podillia', 'naddnipro'] },
  { name: 'Полтавщина', styles: ['poltava'], own: true },
  { name: 'Рівненщина', styles: ['polissia'], own: true },
  { name: 'Сумщина', styles: ['sloboda', 'poltava'] },
  { name: 'Тернопільщина', styles: ['borshchiv', 'podillia'], own: true },
  { name: 'Харківщина', styles: ['sloboda'], own: true },
  { name: 'Херсонщина', styles: ['naddnipro', 'poltava'] },
  { name: 'Хмельниччина', styles: ['podillia'], own: true },
  { name: 'Черкащина', styles: ['naddnipro'], own: true },
  { name: 'Чернівеччина', styles: ['bukovyna'], own: true },
  { name: 'Чернігівщина', styles: ['poltava', 'polissia'] },
];
