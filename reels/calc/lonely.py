# land point farthest from any OTHER country/territory (all NE subunits, grouped by ADM0_A3)
import numpy as np, json, collections
from scipy.spatial import cKDTree
from shapely.geometry import shape
from shapely.ops import unary_union
from shapely import contains_xy
from common import xyz, rings, dens
d=json.load(open('/tmp/claude-0/s/917213940212/scratchpad/ne/ne_50m_admin_0_map_subunits.geojson'))
g=collections.defaultdict(list); names={}
for f in d['features']:
    p=f['properties']; a=p['ADM0_A3']
    if a=='ATA': continue
    g[a].append(shape(f['geometry']).buffer(0)); names[a]=p['ADMIN']
G={a:unary_union(v) for a,v in g.items()}
P=[];O=[]
for a,geo in G.items():
    pts=np.concatenate([dens(r,5) for r in rings(geo)]); P.append(pts); O+= [a]*len(pts)
P=np.concatenate(P); O=np.array(O); print(len(P))
res=[]
for c in ['AUS','RUS','CAN','BRA','USA','CHN','GRL','KAZ','DZA','ARG','IND','COD','SAU','MNG','LBY','NZL','ISL','MDG']:
    m=O!=c; T=cKDTree(xyz(P[m,1],P[m,0])); own=O[m]
    x0,y0,x1,y1=G[c].bounds
    best=None
    for step in (0.5,):
        lo=np.arange(max(x0,-180),min(x1,180),step); la=np.arange(y0,y1,step); A,B=np.meshgrid(la,lo,indexing='ij'); A=A.ravel();B=B.ravel()
        ins=contains_xy(G[c],B,A); A,B=A[ins],B[ins]
        dd,ii=T.query(xyz(A,B)); km=2*np.arcsin(dd/2)*6371; k=km.argmax(); best=(km[k],A[k],B[k],own[ii[k]])
    # refine
    a,b=best[1],best[2]
    la=np.arange(a-.6,a+.6,.02); lo=np.arange(b-.6,b+.6,.02); A,B=np.meshgrid(la,lo,indexing='ij'); A=A.ravel();B=B.ravel()
    ins=contains_xy(G[c],B,A); A,B=A[ins],B[ins]
    dd,ii=T.query(xyz(A,B)); km=2*np.arcsin(dd/2)*6371; k=km.argmax()
    # 3 nearest distinct foreign
    dd2,ii2=T.query(xyz(A[k:k+1],B[k:k+1]),k=4000); seen={}
    for dv,iv in zip(dd2[0],ii2[0]):
        o=own[iv]
        if o not in seen: seen[o]=round(float(2*np.arcsin(dv/2)*6371))
    r=(round(float(km[k])),float(A[k]),float(B[k]),names[c],seen); print(r); res.append(r)
json.dump(res,open('lonely.json','w'),indent=0)
