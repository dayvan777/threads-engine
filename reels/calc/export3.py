# exports for the 'half' and 'lonely' reels
import numpy as np, json, collections, os
from scipy.spatial import cKDTree
from shapely.geometry import shape
from shapely.ops import unary_union
from shapely import contains_xy
from common import *
ST='/home/user/threads-engine/reels/stories/'
for s in ('half','lonely'): os.makedirs(ST+s,exist_ok=True)
d=json.load(open('/tmp/claude-0/s/917213940212/scratchpad/ne/ne_50m_admin_0_map_subunits.geojson'))
N3={}
for f in d['features']:
    p=f['properties']
    if p['ADM0_A3']==p['SU_A3'] or p['ADM0_A3'] not in N3: N3[p['ADM0_A3']]=p['ISO_N3'] if p['ISO_N3']!='-99' else p['ISO_N3_EH']
N3.update({'FRA':'250','NOR':'578','KOS':None,'GBR':'826','USA':'840','NLD':'528','DNK':'208','FIN':'246','CHN':'156','AUS':'036','NZL':'554','KAZ':'398','ISR':'376','CUB':'192','PRT':'620','ESP':'724','ITA':'380','SRB':'688'})
# ---------- half ----------
H=json.load(open('half.json'))
json.dump({'pt':H['pt'],'R':H['R'],'list':[{'a3':a,'name':n,'km':k,'id':N3.get(a)} for a,n,k in H['order']]},open(ST+'half/list.json','w'),indent=0)
R=np.load('half_R.npy'); lats=np.arange(-60,76,1.); lons=np.arange(-180,180,1.)
pts=[]; step=1.5
for la in np.arange(-58.5,75,step):
    n=max(1,int(round(360/step*np.cos(np.radians(la)))))
    for k in range(n):
        lo=-180+(k+.5)*360/n; i=int(round(la-lats[0])); j=int(round(lo-lons[0]))%360
        pts.append([round(lo,2),round(float(la),2),int(R[i,j])])
print('half heat',len(pts),min(p[2] for p in pts),max(p[2] for p in pts))
heat={'R':{'step':step,'pts':pts}}
json.dump(heat,open(ST+'half/heat.json','w'),separators=(',',':'))
# ---------- lonely: for every land point, distance to the nearest land of another sovereign ----------
g=collections.defaultdict(list)
for f in d['features']:
    p=f['properties']
    if p['ADM0_A3']=='ATA': continue
    g[p['SOV_A3']].append(shape(f['geometry']).buffer(0))
G={a:unary_union(v) for a,v in g.items()}
P=[];O=[]
for a,geo in G.items():
    pp=np.concatenate([dens(r,6) for r in rings(geo)]); P.append(pp); O+=[a]*len(pp)
P=np.concatenate(P); O=np.array(O)
grid=[]
for la in np.arange(-56.25,84,1.25):
    n=max(1,int(round(360/1.25*np.cos(np.radians(la)))))
    for k in range(n): grid.append((-180+(k+.5)*360/n,la))
grid=np.array(grid); owner=np.array(['']*len(grid),dtype=object)
for a,geo in G.items():
    m=contains_xy(geo,grid[:,0],grid[:,1]); owner[m]=a
land=owner!=''; print('land pts',land.sum())
out=[]
for a in set(owner[land]):
    m=owner==a; T=cKDTree(xyz(P[O!=a,1],P[O!=a,0]))
    dd,_=T.query(xyz(grid[m,1],grid[m,0])); km=2*np.arcsin(dd/2)*6371
    out+= [[round(float(x),2),round(float(y),2),int(v)] for (x,y),v in zip(grid[m],km)]
print('lonely heat',len(out),max(p[2] for p in out))
json.dump({'far':{'step':1.25,'pts':out}},open(ST+'lonely/heat.json','w'),separators=(',',':'))
