// Builds stories/antipode/geo.json: the land of the whole planet moved to its antipodes (lat -> -lat, lon -> lon + 180).
// The antipodal map mirrors shapes, so every ring is reversed to keep d3's winding. usage: node stories/antipode/build_geo.js
const fs = require('fs'), path = require('path'), topojson = require('topojson-client');
const WA = path.join(__dirname, '../../node_modules/world-atlas/');
const land = JSON.parse(fs.readFileSync(WA + 'land-50m.json')), cs = JSON.parse(fs.readFileSync(WA + 'countries-50m.json'));
const r2 = x => Math.round(x * 100) / 100;
const flip = ([lon, lat]) => [r2(lon > 0 ? lon - 180 : lon + 180), r2(-lat)];
const ring = r => { const o = r.map(flip).reverse(); return o.filter((p, i) => !i || p[0] !== o[i - 1][0] || p[1] !== o[i - 1][1]); };
const polys = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : g.geometries.flatMap(polys);
const anti = (g, minPts = 0) => ({ type: 'Feature', properties: {},
  geometry: { type: 'MultiPolygon', coordinates: polys(g).map(p => p.map(ring).filter(r => r.length >= 4)).filter(p => p.length && p[0].length >= minPts) } });
const L = topojson.feature(land, land.objects.land);
const C = id => topojson.feature(cs, cs.objects.countries).features.find(f => f.id === id).geometry;
const out = { antiworld: anti(L.features ? { type: 'GeometryCollection', geometries: L.features.map(f => f.geometry) } : L.geometry, 8) };
for (const [k, id] of Object.entries({ usa: '840', china: '156', nz: '554', indonesia: '360', philippines: '608', argentina: '032', spain: '724' })) out['anti_' + k] = anti(C(id), 6);
fs.writeFileSync(path.join(__dirname, 'geo.json'), JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(JSON.stringify(v).length / 1024) + ' KB'])));
