import numpy as np, json, sys
from scipy.spatial import cKDTree
from common import *
G,names=load(); codes=UN+[e for e in EXTRA if e in G]
print(len(G), [c for c in UN if c not in G])
trees={}
for c in codes:
    if c not in G: continue
    pts=np.concatenate([dens(r) for r in rings(G[c])]); trees[c]=cKDTree(xyz(pts[:,1],pts[:,0]))
codes=[c for c in codes if c in trees]
chord=lambda km: 2*np.sin(km/6371/2)
def counts(lat,lon,R):
    q=xyz(lat,lon); D=np.zeros((len(q),len(codes)),bool)
    for k,c in enumerate(codes):
        d,_=trees[c].query(q,distance_upper_bound=chord(R)); D[:,k]=np.isfinite(d)
    return D
lats=np.arange(-59.75,75,.5); lons=np.arange(-179.75,180,.5)
LA,LO=np.meshgrid(lats,lons,indexing='ij'); nUN=sum(c in UN for c in codes)
res={}
for R in (500,1000):
    D=counts(LA.ravel(),LO.ravel(),R); cnt=D[:,:nUN].sum(1).reshape(LA.shape); np.save(f'crowd{R}.npy',cnt.astype(np.uint8))
    i,j=np.unravel_index(cnt.argmax(),cnt.shape); print(R,'coarse max',cnt.max(),lats[i],lons[j])
    # refine around top cells
    top=np.argwhere(cnt>=cnt.max()-1); best=(0,None)
    cand=set()
    for i,j in top: cand.add((round(float(lats[i]),2),round(float(lons[j]),2)))
    for (a,b) in list(cand)[:60]:
        la=np.arange(a-.25,a+.26,.05); lo=np.arange(b-.25,b+.26,.05); A,B=np.meshgrid(la,lo,indexing='ij')
        d=counts(A.ravel(),B.ravel(),R); c=d[:,:nUN].sum(1); k=c.argmax()
        if c[k]>best[0]: best=(int(c[k]),(float(A.ravel()[k]),float(B.ravel()[k])),d)
    n,(a,b),d=best
    # centre of the max region near it
    la=np.arange(a-1.5,a+1.5,.05); lo=np.arange(b-2,b+2,.05); A,B=np.meshgrid(la,lo,indexing='ij')
    dd=counts(A.ravel(),B.ravel(),R); c=dd[:,:nUN].sum(1); m=c==c.max()
    ca,cb=A.ravel()[m].mean(),B.ravel()[m].mean(); print(R,'refined',c.max(),'region centroid',ca,cb,'cells',m.sum())
    one=counts(np.array([ca]),np.array([cb]),R)[0]
    lst=[codes[k] for k in np.where(one)[0]]; print(len([x for x in lst if x in UN]),[names[x] for x in lst])
    res[R]={'n':int(c.max()),'pt':[float(ca),float(cb)],'list':lst}
    # regional maxima
    regs={'Europe':(35,72,-12,45),'Middle East':(12,43,30,62),'West Africa':(0,20,-20,12),'East Africa':(-15,16,22,52),'Central America':(5,25,-95,-58),'SE Asia':(-11,25,92,130),'South America':(-56,5,-82,-34),'Central Asia':(30,48,55,82),'North America':(25,72,-170,-52),'Australia':(-45,-10,110,155),'South Africa':(-35,-15,10,41)}
    for n_,(a0,a1,b0,b1) in regs.items():
        m=(LA>=a0)&(LA<=a1)&(LO>=b0)&(LO<=b1); v=np.where(m,cnt,0); i,j=np.unravel_index(v.argmax(),v.shape); print('  ',n_,v.max(),lats[i],lons[j])
json.dump(res,open('crowd.json','w'))
