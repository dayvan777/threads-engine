import numpy as np, json, collections
from scipy.spatial import cKDTree
from shapely.geometry import shape
from shapely.ops import unary_union
from common import xyz, rings, dens, load, UN
d=json.load(open('/tmp/claude-0/s/917213940212/scratchpad/ne/ne_50m_admin_0_map_subunits.geojson'))
g=collections.defaultdict(list); nm={}
for f in d['features']:
    p=f['properties']
    if p['ADM0_A3']=='ATA': continue
    g[p['ADM0_A3']].append(shape(f['geometry']).buffer(0)); nm[p['ADM0_A3']]=(p['ADMIN'],p['SOV_A3'])
P=[];O=[]
for a,v in g.items():
    geo=unary_union(v); pts=np.concatenate([dens(r,2) for r in rings(geo)]); P.append(pts); O+=[a]*len(pts)
P=np.concatenate(P); O=np.array(O); T=cKDTree(xyz(P[:,1],P[:,0]))
pt=(-34.689,135.391)
dd,ii=T.query(xyz(np.array([pt[0]]),np.array([pt[1]])),k=200000)
seen={}
for dv,iv in zip(dd[0],ii[0]):
    o=O[iv]
    if o not in seen: seen[o]=(round(float(2*np.arcsin(dv/2)*6371)),[round(float(x),2) for x in P[iv]])
for k,v in list(seen.items())[:14]: print(k,nm[k],v)
# same radius around the crowd spot
G,names=load()
trees={c:cKDTree(xyz(*np.concatenate([dens(r) for r in rings(G[c])])[:,::-1].T)) for c in G if c in UN}
for name,(a,b) in {'crowd':(50.225,15.396),'half':(27.06,16.44)}.items():
    q=xyz(np.array([a]),np.array([b])); n=sum(2*np.arcsin(t.query(q)[0][0]/2)*6371<=2890 for t in trees.values()); print(name,'UN within 2890:',n)
