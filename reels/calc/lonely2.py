# group land by SOVEREIGN state; for every sovereign find its land point farthest from any other sovereign's land
import numpy as np, json, collections
from scipy.spatial import cKDTree
from shapely.geometry import shape
from shapely.ops import unary_union
from shapely import contains_xy
from common import xyz, rings, dens
d=json.load(open('/tmp/claude-0/s/917213940212/scratchpad/ne/ne_50m_admin_0_map_subunits.geojson'))
g=collections.defaultdict(list); names={}; parts=collections.defaultdict(set)
for f in d['features']:
    p=f['properties']; s=p['SOV_A3']
    if p['ADM0_A3']=='ATA': continue
    g[s].append(shape(f['geometry']).buffer(0)); names[s]=p['SOVEREIGNT']; parts[s].add(p['ADM0_A3'])
G={a:unary_union(v) for a,v in g.items()}
P=[];O=[]
for a,geo in G.items():
    pts=np.concatenate([dens(r,5) for r in rings(geo)]); P.append(pts); O+=[a]*len(pts)
P=np.concatenate(P); O=np.array(O)
res=[]
for c,geo in G.items():
    m=O!=c; T=cKDTree(xyz(P[m,1],P[m,0])); own=O[m]
    polys=[geo] if geo.geom_type=='Polygon' else list(geo.geoms)
    cand=[(q.representative_point().y,q.representative_point().x) for q in polys]
    x0,y0,x1,y1=geo.bounds
    lo=np.arange(max(x0,-180),min(x1,180),.5); la=np.arange(y0,y1,.5); A,B=np.meshgrid(la,lo,indexing='ij'); A=A.ravel();B=B.ravel()
    ins=contains_xy(geo,B,A); A=np.r_[A[ins],[a for a,b in cand]]; B=np.r_[B[ins],[b for a,b in cand]]
    dd,ii=T.query(xyz(A,B)); km=2*np.arcsin(dd/2)*6371; k=km.argmax(); a,b=A[k],B[k]
    la=np.arange(a-.6,a+.6,.02); lo=np.arange(b-.6,b+.6,.02); A,B=np.meshgrid(la,lo,indexing='ij'); A=A.ravel();B=B.ravel()
    ins=contains_xy(geo,B,A); A,B=np.r_[A[ins],a],np.r_[B[ins],b]
    dd,ii=T.query(xyz(A,B)); km=2*np.arcsin(dd/2)*6371; k=km.argmax()
    res.append((round(float(km[k])),round(float(A[k]),3),round(float(B[k]),3),c,names[c],own[ii[k]]))
res.sort(reverse=True)
for r in res[:15]: print(r)
json.dump([list(map(lambda x: x if not isinstance(x,np.generic) else x.item(),r)) for r in res],open('lonely2.json','w'),indent=0)
