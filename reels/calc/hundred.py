# People within 100 km of every point on Earth.
# Source: NASA SEDAC GPW v4 rev11, population count 2020, 0.25 deg cells (world total 7.97 billion).
# A 100 km circle spans only ~7 of those cells, so each cell is first split into 5x5 sub-cells (0.05 deg, ~5.5 km):
# sea sub-cells (Natural Earth 10m land mask) get nothing, and the cell's people are shared among its land sub-cells
# in proportion to a baseline plus a kernel around every GeoNames place of 15,000+ people, then smoothed across cell
# edges (pycnophylactic: blur, re-mask the sea, restore each cell's total; 10 rounds). Cell totals are preserved.
import numpy as np, json, sys, math
from scipy.spatial import cKDTree
import rasterio.features, rasterio.transform
import geonamescache
F='/tmp/claude-0/s/917213940212/scratchpad/gpw/gpw15.asc'
TOPO='/home/user/threads-engine/reels/node_modules/world-atlas/land-10m.json'
K=5; d=.25/K; NY,NX=720*K,1440*K
A=np.loadtxt(F,skiprows=6); A[A<0]=0; W=A.sum()

def land_mask():
    t=json.load(open(TOPO)); sc,tr=t['transform']['scale'],t['transform']['translate']
    arcs=[]
    for a in t['arcs']:
        p=np.cumsum(np.array(a,float),0); arcs.append(p*sc+tr)
    def ring(r):
        pts=[]
        for i in r:
            a=arcs[i] if i>=0 else arcs[~i][::-1]
            pts.extend(a.tolist() if not pts else a[1:].tolist())
        return pts
    geoms=[]
    def add(g):
        if g['type']=='Polygon': geoms.append({'type':'Polygon','coordinates':[ring(r) for r in g['arcs']]})
        elif g['type']=='MultiPolygon':
            for p in g['arcs']: geoms.append({'type':'Polygon','coordinates':[ring(r) for r in p]})
        elif g['type']=='GeometryCollection':
            for x in g['geometries']: add(x)
    add(t['objects']['land'])
    T=rasterio.transform.from_origin(-180,90,d,d)
    return rasterio.features.rasterize([(g,1) for g in geoms],out_shape=(NY,NX),transform=T,fill=0,dtype='uint8')

def city_density():
    D=np.zeros((NY,NX),np.float32)
    for c in geonamescache.GeonamesCache().get_cities().values():
        p=c['population']; la,lo=c['latitude'],c['longitude']
        if p<=0: continue
        s=max(3.,math.sqrt(p/(math.pi*6000))/1.2)                      # km; a city of p people at ~6,000 per km2
        kmx=111.32*math.cos(math.radians(la))*d; kmy=110.57*d
        ry,rx=int(3*s/kmy)+1,int(3*s/max(kmx,.5))+1
        i0,j0=int((90-la)/d),int((lo+180)/d)
        ii=np.arange(max(0,i0-ry),min(NY,i0+ry+1)); jj=np.arange(j0-rx,j0+rx+1)
        y=((90-(ii+.5)*d)-la)*110.57; x=((-180+(jj+.5)*d)-lo)*111.32*math.cos(math.radians(la))
        g=np.exp(-(y[:,None]**2+x[None,:]**2)/(2*s*s))*p/(2*math.pi*s*s)
        D[np.ix_(ii,jj%NX)]+=g
    return D

def build():
    L=land_mask(); D=city_density()
    w=L*(40.+D)                                                      # baseline 40 per km2 on land
    wc=w.reshape(720,K,1440,K).sum((1,3))
    u=np.repeat(np.repeat(np.where(wc>0,A/np.where(wc>0,wc,1),0),K,0),K,1)
    B=w*u
    lost=np.repeat(np.repeat(np.where(wc>0,0,A)/K/K,K,0),K,1)        # cells the mask calls sea: spread evenly
    B=B+lost
    # Tobler-style pycnophylactic smoothing: blur, keep the sea empty, then restore every 0.25 deg cell's own total
    from scipy.ndimage import gaussian_filter
    Lf=np.where(np.repeat(np.repeat(wc>0,K,0),K,1),L,1).astype(np.float64)
    for _ in range(10):
        Sm=gaussian_filter(B,1.2,mode=('nearest','wrap'))*Lf
        sc=Sm.reshape(720,K,1440,K).sum((1,3))
        B=Sm*np.repeat(np.repeat(np.where(sc>0,A/np.where(sc>0,sc,1),0),K,0),K,1)
    return B.astype(np.float32),L

lat=90-d/2-np.arange(NY)*d; lon=-180+d/2+np.arange(NX)*d
xyz=lambda la,lo: np.stack([np.cos(np.radians(la))*np.cos(np.radians(lo)),np.cos(np.radians(la))*np.sin(np.radians(lo)),np.sin(np.radians(la))],-1)
chord=lambda km: 2*np.sin(km/6371/2)
try:
    B=np.load('hundred_fine.npy')
except FileNotFoundError:
    B,_=build(); np.save('hundred_fine.npy',B)
ii,jj=np.nonzero(B); w=B[ii,jj].astype(float); LA,LO=lat[ii],lon[jj]; P3=xyz(LA,LO); T=cKDTree(P3)
def within(la,lo,R=100):
    idx=T.query_ball_point(xyz(np.atleast_1d(la),np.atleast_1d(lo)),chord(R))
    return np.array([w[i].sum() for i in idx])
def hav(a,b,c,e):
    p=np.radians; return 2*6371*np.arcsin(np.sqrt(np.sin(p(c-a)/2)**2+np.cos(p(a))*np.cos(p(c))*np.sin(p(e-b)/2)**2))

if __name__=='__main__':
    print('world',W/1e9,'fine total',B.sum()/1e9,'points',len(w))
    ci,cj=np.nonzero(A>0); cla=90-.125-ci*.25; clo=-180+.125+cj*.25
    P=np.concatenate([within(cla[k:k+20000],clo[k:k+20000]) for k in range(0,len(cla),20000)])
    G=np.zeros(A.shape); G[ci,cj]=P; np.save('hundred_p100.npy',G); print('points checked',len(cla))
    # regional peaks: non-max suppression at 300 km, then refine to 0.01 deg
    o=np.argsort(-P); peaks=[]
    for k in o[:4000]:
        if all(hav(cla[k],clo[k],a,b)>300 for a,b,_ in peaks): peaks.append((cla[k],clo[k],P[k]))
        if len(peaks)>=25: break
    out=[]
    for a,b,_ in peaks:
        for step,span in ((.05,.3),(.01,.06)):
            la=np.arange(a-span,a+span+1e-9,step); lo=np.arange(b-span,b+span+1e-9,step); AA,BB=np.meshgrid(la,lo,indexing='ij')
            p=within(AA.ravel(),BB.ravel()); k=p.argmax(); a,b=AA.ravel()[k],BB.ravel()[k]
        out.append((float(a),float(b),float(p[k]))); print('peak %.2f %.2f  %.1f M  %.2f%%'%(a,b,p[k]/1e6,100*p[k]/W))
    out.sort(key=lambda x:-x[2])
    json.dump({'world':float(W),'points':int(len(cla)),'peaks':out},open('hundred.json','w'))
