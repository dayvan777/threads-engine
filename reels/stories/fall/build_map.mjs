// The small locator map: coast only (Natural Earth 1:50m land from the world-atlas package, public domain), no borders. node stories/fall/build_map.mjs
import { geoAzimuthalEqualArea, geoPath, geoCircle } from 'd3-geo'; import { feature } from 'topojson-client'; import fs from 'fs';
const W = 420, H = 330, land = feature(JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json')), 'land'), KOLA = [30.6100, 69.3965];
const p = geoAzimuthalEqualArea().rotate([-19, -58]).translate([W * .50, H * .60]).scale(470).clipExtent([[0, 0], [W, H]]).clipAngle(60);
const d = geoPath(p).digits(1)(land); fs.writeFileSync('stories/fall/europe.json', JSON.stringify({ w: W, h: H, d, at: p(KOLA).map(v => +v.toFixed(1)) })); console.log(d.length, p(KOLA));
