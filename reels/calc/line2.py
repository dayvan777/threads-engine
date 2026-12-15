import numpy as np, json, shapely
from common import *
G,names=load(); codes=[c for c in UN if c in G]+[e for e in EXTRA if e in G]
R=np.load('raster.npy'); RES=0.05; Wd,Ht=R.shape[1],R.shape[0]; nUN=sum(c in UN for c in codes)
def circles(plat,plon,n):
    p=xyz(plat,plon); z=np.array([0,0,1.0]); u=np.cross(p,z); bad=np.linalg.norm(u,axis=1)<1e-9; u[bad]=[1,0,0]
    u/=np.linalg.norm(u,axis=1)[:,None]; v=np.cross(p,u); th=np.linspace(0,2*np.pi,n,endpoint=False)
    P=u[:,None,:]*np.cos(th)[None,:,None]+v[:,None,:]*np.sin(th)[None,:,None]
    return np.degrees(np.arcsin(np.clip(P[...,2],-1,1))),np.degrees(np.arctan2(P[...,1],P[...,0]))
def count(plat,plon,n=14400):
    lat,lon=circles(plat,plon,n); ii=np.clip(((90-lat)/RES).astype(int),0,Ht-1); jj=((lon+180)/RES).astype(int)%Wd
    ids=R[ii,jj]; M=np.zeros((len(plat),len(codes)+1),bool); M[np.arange(len(plat))[:,None],ids]=True
    return M[:,1:nUN+1].sum(1)
def exact(pa,pb,n=360000):
    lat,lon=circles(np.array([pa]),np.array([pb]),n); lat=lat[0]; lon=lon[0]; step=40030/n
    res={}
    for c in codes:
        g=G[c]; x0,y0,x1,y1=g.bounds; m=(lon>=x0)&(lon<=x1)&(lat>=y0)&(lat<=y1)
        if not m.any(): continue
        k=shapely.contains_xy(g,lon[m],lat[m]).sum()
        if k: res[c]=round(float(k*step),1)
    return res
co=np.load('line_coarse.npy'); pl=np.arange(0,90.01,1.0); po=np.arange(-180,180,1.0)
idx=np.argsort(-co.ravel())[:300]; cands=[]
for k in idx:
    i,j=divmod(int(k),co.shape[1]); a,b=pl[i],po[j]
    la=np.arange(a-.6,a+.61,.1); lo=np.arange(b-.8,b+.81,.1); X,Y=np.meshgrid(la,lo,indexing='ij'); x=np.clip(X.ravel(),0,90); y=Y.ravel()
    c=np.concatenate([count(x[s:s+150],y[s:s+150]) for s in range(0,len(x),150)]); m=c.argmax(); cands.append((int(c[m]),round(float(x[m]),2),round(float(y[m]),2)))
cands=sorted(set(cands),reverse=True)[:12]; print(cands,flush=True)
out=[]
for n,a,b in cands[:8]:
    # fine local search with raster, then exact
    la=np.arange(a-.1,a+.101,.02); lo=np.arange(b-.14,b+.141,.02); X,Y=np.meshgrid(la,lo,indexing='ij'); x=X.ravel(); y=Y.ravel()
    c=np.concatenate([count(x[s:s+60],y[s:s+60],36000) for s in range(0,len(x),60)])
    for m in np.argsort(-c)[:6]:
        e=exact(float(x[m]),float(y[m])); un={k:v for k,v in e.items() if k in UN}
        out.append((len(un),min(un.values()),float(x[m]),float(y[m]),e)); print(len(un),min(un.values()),round(float(x[m]),2),round(float(y[m]),2),flush=True)
out.sort(key=lambda t:(-t[0],-t[1])); json.dump(out[:10],open('line2.json','w'))
n,mn,a,b,e=out[0]; print('BEST',n,mn,a,b); print({names[k]:v for k,v in e.items()})
