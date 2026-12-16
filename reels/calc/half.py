# smallest circle (on the sphere) that reaches half of all 193 UN members
import numpy as np, json
from scipy.spatial import cKDTree
from shapely import contains_xy
from common import *
G,names=load(); codes=[c for c in UN if c in G]; print(len(codes))
trees={c:cKDTree(xyz(*np.concatenate([dens(r) for r in rings(G[c])])[:,::-1].T)) for c in codes}
def dist(lat,lon):
    q=xyz(lat,lon); D=np.empty((len(q),len(codes)))
    for k,c in enumerate(codes):
        d,_=trees[c].query(q); D[:,k]=2*np.arcsin(np.clip(d/2,0,1))*6371
        ins=contains_xy(G[c],lon,lat); D[ins,k]=0
    return D
K=97
lats=np.arange(-60,76,1.); lons=np.arange(-180,180,1.)
A,B=np.meshgrid(lats,lons,indexing='ij'); D=dist(A.ravel(),B.ravel())
R=np.sort(D,1)[:,K-1]; i=R.argmin(); print('coarse',R[i],A.ravel()[i],B.ravel()[i])
np.save('half_R.npy',R.reshape(A.shape))
a,b=A.ravel()[i],B.ravel()[i]
for step,span in ((.1,1.5),(.02,.2)):
    la=np.arange(a-span,a+span+1e-9,step); lo=np.arange(b-span,b+span+1e-9,step); AA,BB=np.meshgrid(la,lo,indexing='ij')
    d=dist(AA.ravel(),BB.ravel()); r=np.sort(d,1)[:,K-1]; j=r.argmin(); a,b=AA.ravel()[j],BB.ravel()[j]; print('refined',r[j],a,b)
d=dist(np.array([a]),np.array([b]))[0]; o=np.argsort(d)
lst=[(codes[k],names[codes[k]],round(float(d[k]))) for k in o]
Rk=float(np.sort(d)[K-1]); inside=[x for x in lst if x[2]<=Rk]
print('R',Rk,'n inside',len(inside)); print(inside)
cap=2*np.pi*6371**2*(1-np.cos(Rk/6371)); print('cap share of Earth %.2f%%'%(100*cap/(4*np.pi*6371**2)))
# half of land?   continents of members inside
json.dump({'pt':[float(a),float(b)],'R':Rk,'order':lst},open('half.json','w'),indent=0)
