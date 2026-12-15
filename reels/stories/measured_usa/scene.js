// "The USA, measured": episode 2 of the per-country format. Numbers from reels/calc/country.py (USA 38.9 -77.04):
// most remote point 39.18°N 98.07°W (near Salina, Kansas), 1,090 km from any border or coast; 3.3% of humanity
// (~270 million) within 2,000 km of Washington; mean distance to a human 10,450 km; antipode of Washington
// 38.9°S 102.96°E in the Indian Ocean, ~1,250 km from the nearest town in Western Australia.
import { build } from '/engine/measured.js';
const [cfg, timing] = await Promise.all(['config', 'timing'].map(f => fetch(`/stories/measured_usa/${f}.json`).then(r => r.json())));
export default build(cfg, timing);
