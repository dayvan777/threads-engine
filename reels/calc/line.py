import numpy as np, json
from PIL import Image, ImageDraw
from common import *
G,names=load(); codes=[c for c in UN if c in G]+[e for e in EXTRA if e in G]
RES=0.05; Wd,Ht=int(360/RES),int(180/RES)
img=Image.new('I;16',(Wd,Ht),0); dr=ImageDraw.Draw(img)
order=sorted(codes,key=lambda c:-G[c].area)
for c in order:
    idx=codes.index(c)+1
    polys=[G[c]] if G[c].geom_type=='Polygon' else list(G[c].geoms)
    for p in polys:
        xy=[((x+180)/RES,(90-y)/RES) for x,y in p.exterior.coords]
        if len(xy)>=3: dr.polygon(xy,fill=idx)
R=np.array(img).astype(np.int16); np.save('raster.npy',R)
nUN=sum(c in UN for c in codes)
def circles(plat,plon,n=7200):
    p=xyz(plat,plon)                                   # (m,3)
    z=np.array([0,0,1.0]); u=np.cross(p,z); bad=np.linalg.norm(u,axis=1)<1e-9; u[bad]=[1,0,0]
    u/=np.linalg.norm(u,axis=1)[:,None]; v=np.cross(p,u)
    th=np.linspace(0,2*np.pi,n,endpoint=False)
    P=u[:,None,:]*np.cos(th)[None,:,None]+v[:,None,:]*np.sin(th)[None,:,None]
    lat=np.degrees(np.arcsin(np.clip(P[...,2],-1,1))); lon=np.degrees(np.arctan2(P[...,1],P[...,0]))
    return lat,lon
def count(plat,plon,n=7200,ret=False):
    lat,lon=circles(plat,plon,n)
    ii=np.clip(((90-lat)/RES).astype(int),0,Ht-1); jj=((lon+180)/RES).astype(int)%Wd
    ids=R[ii,jj]; M=np.zeros((len(plat),len(codes)+1),bool); M[np.arange(len(plat))[:,None],ids]=True
    if ret: return M[:,1:]
    return M[:,1:nUN+1].sum(1)
pl=np.arange(0,90.01,1.0); po=np.arange(-180,180,1.0); A,B=np.meshgrid(pl,po,indexing='ij'); a=A.ravel(); b=B.ravel()
out=np.zeros(len(a),int)
for s in range(0,len(a),400): out[s:s+400]=count(a[s:s+400],b[s:s+400],3600)
np.save('line_coarse.npy',out.reshape(A.shape))
top=np.argsort(-out)[:25]; print('coarse top',[(int(out[k]),float(a[k]),float(b[k])) for k in top[:10]])
best=(0,0,0)
for k in top:
    la=np.arange(a[k]-1,a[k]+1.01,.1); lo=np.arange(b[k]-1.5,b[k]+1.51,.1); X,Y=np.meshgrid(la,lo,indexing='ij'); x=np.clip(X.ravel(),0,90); y=Y.ravel()
    c=np.concatenate([count(x[s:s+200],y[s:s+200],14400) for s in range(0,len(x),200)]); m=c.argmax()
    if c[m]>best[0]: best=(int(c[m]),float(x[m]),float(y[m])); print('refined',best)
n,pa,pb=best
M=count(np.array([pa]),np.array([pb]),28800,True)[0]
lst=[codes[k] for k in np.where(M)[0]]; print(n,[names[c] for c in lst])
json.dump({'n':n,'pole':[pa,pb],'list':lst},open('line.json','w'))
