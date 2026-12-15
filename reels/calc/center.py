import numpy as np, geonamescache as g, json, collections
gc=g.GeonamesCache(); C=gc.get_cities(); K=gc.get_countries()
by=collections.defaultdict(list)
for c in C.values(): by[c['countrycode']].append(c)
pts=[]
for cc,k in K.items():
    cs=by.get(cc,[]); tot=sum(c['population'] for c in cs)
    if not cs or tot==0: continue
    f=k['population']/tot
    for c in cs: pts.append((c['latitude'],c['longitude'],c['population']*f))
P=np.array(pts); print(len(P), P[:,2].sum()/1e9)
# aggregate on 0.5 deg grid
key=np.round(P[:,0]*2)/2*1000+np.round(P[:,1]*2)/2
la=np.round(P[:,0]*2)/2; lo=np.round(P[:,1]*2)/2
d=collections.defaultdict(float)
for a,b,w in zip(la,lo,P[:,2]): d[(a,b)]+=w
A=np.array([(a,b,w) for (a,b),w in d.items()]); print(len(A))
W=A[:,2]/A[:,2].sum()
def xyz(lat,lon):
    lat=np.radians(lat); lon=np.radians(lon); return np.stack([np.cos(lat)*np.cos(lon),np.cos(lat)*np.sin(lon),np.sin(lat)],-1)
X=xyz(A[:,0],A[:,1])
def avg(lat,lon,full=False):
    q=xyz(np.atleast_1d(lat),np.atleast_1d(lon))
    D=np.arccos(np.clip(q@X.T,-1,1))*6371.0
    if full: return D
    return D@W
lats=np.arange(-89.5,90,1); lons=np.arange(-179.5,180,1)
G=np.zeros((len(lats),len(lons)))
for i,la_ in enumerate(lats): G[i]=avg(np.full(len(lons),la_),lons)
np.save('avg_grid.npy',G)
i,j=np.unravel_index(G.argmin(),G.shape); print('min',lats[i],lons[j],G.min())
i2,j2=np.unravel_index(G.argmax(),G.shape); print('max',lats[i2],lons[j2],G.max())
# refine
best=(1e9,0,0)
for la_ in np.arange(lats[i]-2,lats[i]+2,0.05):
    v=avg(np.full(80,la_),np.arange(lons[j]-2,lons[j]+2,0.05)); k=v.argmin()
    if v[k]<best[0]: best=(v[k],la_,lons[j]-2+k*0.05)
print('refined min',best)
D=avg(best[1],best[2],True)[0]; o=np.argsort(D); cw=np.cumsum(W[o])
for p in (.25,.5,.75,.9): print('quantile',p,D[o][np.searchsorted(cw,p)])
for r in (2000,3000,4000,5000): print('within',r,W[D<r].sum())
cities={'Delhi':(28.61,77.21),'Dubai':(25.2,55.27),'Kabul':(34.53,69.17),'Islamabad':(33.69,73.05),'Almaty':(43.24,76.89),'Dushanbe':(38.56,68.78),'Tashkent':(41.3,69.24),'Tehran':(35.69,51.39),'Moscow':(55.75,37.62),'Istanbul':(41.01,28.98),'Beijing':(39.9,116.4),'Shanghai':(31.23,121.47),'Tokyo':(35.68,139.69),'Singapore':(1.35,103.82),'Jakarta':(-6.2,106.85),'Cairo':(30.04,31.24),'Lagos':(6.52,3.38),'Nairobi':(-1.29,36.82),'Johannesburg':(-26.2,28.05),'London':(51.51,-0.13),'Paris':(48.86,2.35),'Berlin':(52.52,13.4),'Madrid':(40.42,-3.7),'Rome':(41.9,12.5),'New York':(40.71,-74.01),'Los Angeles':(34.05,-118.24),'Toronto':(43.65,-79.38),'Mexico City':(19.43,-99.13),'São Paulo':(-23.55,-46.63),'Buenos Aires':(-34.6,-58.38),'Santiago':(-33.45,-70.67),'Lima':(-12.05,-77.04),'Sydney':(-33.87,151.21),'Auckland':(-36.85,174.76),'Honolulu':(21.31,-157.86),'Bangkok':(13.76,100.5),'Mumbai':(19.08,72.88),'Dhaka':(23.81,90.41),'Karachi':(24.86,67.0),'Lahore':(31.55,74.34),'Seoul':(37.57,126.98),'Kyiv':(50.45,30.52),'Riyadh':(24.71,46.68),'Chicago':(41.88,-87.63),'Miami':(25.76,-80.19),'Vancouver':(49.28,-123.12),'Bogotá':(4.71,-74.07),'Cape Town':(-33.92,18.42),'Kathmandu':(27.72,85.32),'Srinagar':(34.08,74.8),'Peshawar':(34.01,71.58),'Urumqi':(43.83,87.62),'Lhasa':(29.65,91.1),'Hong Kong':(22.32,114.17),'Warsaw':(52.23,21.01),'Stockholm':(59.33,18.07),'Lisbon':(38.72,-9.14),'Houston':(29.76,-95.37),'Rio de Janeiro':(-22.91,-43.17),'Melbourne':(-37.81,144.96),'Perth':(-31.95,115.86),'Addis Ababa':(9.03,38.74),'Kinshasa':(-4.44,15.27),'Manila':(14.6,120.98),'Ho Chi Minh':(10.82,106.63)}
R=sorted((float(avg(a,b)[0]),n) for n,(a,b) in cities.items())
for v,n in R: print(f'{n:16s}{v:8.0f}')
json.dump({'best':best,'rank':R,'max':[float(lats[i2]),float(lons[j2]),float(G.max())]},open('center.json','w'))
