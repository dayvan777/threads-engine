// Відносні шляхи навмисно: Xcode збирає віджет окремо і псевдонім @/ там не працює.
import { FAMILY } from '../domain/widget-empty';
import metrics from '../theme/metrics.json';
import glyphs from './glyphs.json';
import type { Tables } from './place';
import { CLOTH_INK, ISLAND, ON_CLOTH, PAPER, SKINS } from './skins';

/** Усе незмінне, що знає віджет: літери-малюнки, кольори, ширини знаків. */
export const TABLES = {
  glyphs: { pictures: glyphs.pictures, patterns: glyphs.patterns, ring: glyphs.ring },
  skins: SKINS,
  island: ISLAND,
  paper: PAPER,
  cloth: ON_CLOTH,
  clothInk: CLOTH_INK,
  widths: { bold: metrics['DINish-Bold'], text: metrics['DINish-Medium'] },
  family: FAMILY,
} as unknown as Tables;
