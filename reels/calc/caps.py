import numpy as np, json, geonamescache
from scipy.spatial import cKDTree
from shapely import contains_xy
from common import *
G,names=load(); codes=[c for c in UN if c in G]
gc=geonamescache.GeonamesCache(); C=gc.get_countries(); cities=gc.get_cities()
iso3={v['iso3']:k for k,v in C.items()}
alias={'SDS':'SSD','PSX':'PSE','KOS':'XKX'}
pc=[c for c in cities.values() if c.get('featurecode','')=='PPLC'] if 'featurecode' in next(iter(cities.values())) else []
print('PPLC',len(pc))
trees={c:cKDTree(xyz(*np.concatenate([dens(r) for r in rings(G[c])])[:,::-1].T)) for c in codes}
out=[]
for c in codes:
    i2=iso3.get(alias.get(c,c)); cap=C[i2]['capital'] if i2 else None
    m=[x for x in cities.values() if x['countrycode']==i2 and x['name']==cap]
    if not m: m=[x for x in cities.values() if x['countrycode']==i2 and cap and cap in x['name']]
    if not m: print('miss',c,cap); continue
    x=max(m,key=lambda z:z['population']); la,lo=x['latitude'],x['longitude']
    q=xyz(np.array([la]),np.array([lo]))
    n=[]
    for k in codes:
        if k==c: continue
        d,_=trees[k].query(q); km=2*np.arcsin(d[0]/2)*6371
        if km<=1000 or contains_xy(G[k],lo,la): n.append(k)
    out.append((len(n),cap,c,round(la,2),round(lo,2),n))
out.sort(key=lambda r:-r[0])
for r in out[:25]: print(r[:5])
print('...'); 
for r in out[-25:]: print(r[:5])
json.dump(out,open('caps.json','w'),indent=0)
