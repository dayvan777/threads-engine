// Which moment of the simulated wave each picture shows. pac: the whole North Pacific, run backwards; cas: the coast of Cascadia, finer.
// node stories/orphan/when.js > plan.txt feeds calc/tsunami.c, which writes exactly these moments (number = picture of the film at 60 per second).
import { mono } from '../../engine/kit.js';
const H = 3600, back = mono([[19.4, 10.62 * H], [20.85, 10.34 * H], [21.45, 9.5 * H], [25.1, .92 * H], [25.72, .12 * H], [26.1, 0], [30, 0]]), out = mono([[50.8, 0], [51.4, 0], [59.4, .82 * H]]);
export const PAC = [19.4, 29.6], CAS = [[24.4, 29.6], [50.8, 59.2]];
export const simPac = t => back(t), simCas = t => t < 40 ? back(t) : out(t);
export const no = t => Math.round(t * 60);
