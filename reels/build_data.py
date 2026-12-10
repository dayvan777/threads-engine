"""Bundle map geometry into data/geo.json (rivers, lakes, Louisiana Purchase polygon)."""
import json
R = json.load(open("data/ne_10m_rivers_lake_centerlines.geojson"))
L = json.load(open("data/ne_50m_lakes.geojson"))

def segs(name):
    out = []
    for f in R["features"]:
        if f["properties"].get("name") == name:
            g = f["geometry"]
            out += [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
    return out

def chain(name, start):
    pool, path = [s for s in segs(name) if len(s) > 2], [start]
    close = lambda a, b: abs(a[0] - b[0]) < 0.03 and abs(a[1] - b[1]) < 0.03
    while True:
        for s in pool:
            if close(s[0], path[-1]): pool.remove(s); path += s[1:]; break
            if close(s[-1], path[-1]): pool.remove(s); path += s[::-1][1:]; break
        else:
            return path

miss = chain("Mississippi", [-95.18, 47.22])          # source -> mouth
miss_up = [p for p in miss[::-1] if p[1] >= 30.42]     # north of Bayou Manchac, going north
divide = [(-113.95, 49.0), (-113.6, 48.4), (-112.95, 47.7), (-112.4, 46.9), (-112.6, 46.0),
          (-112.9, 45.4), (-111.6, 44.6), (-110.6, 44.4), (-109.9, 43.6), (-109.2, 42.8),
          (-108.6, 42.3), (-107.6, 41.6), (-107.0, 40.9), (-106.7, 40.2), (-106.3, 39.5), (-106.38, 39.22)]
ark = [p for p in chain("Arkansas", [-106.38, 39.22]) if p[0] <= -100.0]
red_main = [s for s in segs("Red") if len(s) == 426][0] + []  # (-96.54,33.83)->(-91.66,31.0)
red_mid = [s for s in segs("Red") if len(s) == 161][0]        # (-96.99,33.9)->(-99.98,34.58)
red_west = red_mid[::-1] + [s for s in segs("Red") if len(s) == 51][0][::-1] + red_main  # 100W -> mouth
red_west = [p for p in red_west if p[0] <= -94.04]
ring = ([(-89.0, 28.7), (-89.45, 30.15), (-90.1, 30.38), (-90.95, 30.38)] + miss_up +
        [(-95.2, 48.2), (-95.15, 49.0)] + divide + ark +
        [(-100.0, 37.6), (-100.0, 34.56)] + red_west +
        [(-94.04, 33.55), (-94.04, 32.0), (-93.75, 31.0), (-93.8, 29.75), (-93.8, 28.9), (-89.0, 28.7)])
ring = [[round(x, 3), round(y, 3)] for x, y in ring]

def rivers(names):
    return {"type": "MultiLineString", "coordinates": [s for n in names for s in segs(n)]}

lakes = [f for f in L["features"] if -125 < f["geometry"]["coordinates"][0][0][0][0] < -60] if False else \
        [f for f in L["features"] if (f["properties"].get("name") or "") in
         ("Lake Superior", "Lake Michigan", "Lake Huron", "Lake Erie", "Lake Ontario", "Lake of the Woods",
          "Lake Winnipeg", "Great Salt Lake", "Lake Pontchartrain")]
out = {
    "purchase": {"type": "Polygon", "coordinates": [ring]},
    "mississippi": {"type": "LineString", "coordinates": miss},
    "ohio": {"type": "LineString", "coordinates": chain("Ohio", [-79.99, 40.45])},
    "rivers": rivers(["Missouri", "Arkansas", "Red", "Platte", "Ohio", "Mississippi"]),
    "lakes": {"type": "FeatureCollection", "features": lakes},
}
json.dump(out, open("data/geo.json", "w"))
print(len(miss), len(ring), [f["properties"]["name"] for f in lakes])
