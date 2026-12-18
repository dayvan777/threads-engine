import numpy as np, json, os, geonamescache, shapely
from scipy.spatial import cKDTree
import people as P
from common import load, UN, rings, dens
from common import xyz as cxyz
ST='/home/user/threads-engine/reels/stories/people/'; os.makedirs(ST,exist_ok=True)
SP=json.load(open('people.json')); a,b=SP['pt']; W=SP['world']
# cumulative population vs radius
d=2*np.arcsin(np.clip(np.linalg.norm(P.xyz(P.LA,P.LO)-P.xyz(a,b),axis=1)/2,0,1))*6371
rs=np.arange(0,1001,10); cum=[float(P.w[d<=r].sum()) for r in rs]
print('cum',[round(c/1e6) for c in cum[::10]])
# countries reached
G,names=load(); cs=[]
q=cxyz(np.array([a]),np.array([b]))
for c in UN:
    if c not in G: continue
    t=cKDTree(cxyz(*np.concatenate([dens(r) for r in rings(G[c])])[:,::-1].T)); km=2*np.arcsin(t.query(q)[0][0]/2)*6371
    if shapely.contains_xy(G[c],b,a): km=0
    if km<=1000: cs.append((round(float(km)),names[c]))
print('countries',sorted(cs))
# big cities inside
gc=geonamescache.GeonamesCache(); C=sorted(gc.get_cities().values(),key=lambda c:-c['population'])
ins=[]
for c in C:
    if c['population']<1.5e6: break
    dk=2*np.arcsin(np.linalg.norm(P.xyz(c['latitude'],c['longitude'])-P.xyz(a,b))/2)*6371
    if dk<=1000: ins.append({'name':c['name'],'km':round(float(dk)),'pop':c['population'],'at':[c['longitude'],c['latitude']]})
ins.sort(key=lambda x:x['km']); print(len(ins),[(x['name'],x['km']) for x in ins])
json.dump({'pt':[a,b],'n':SP['n'],'world':W,'rs':rs.tolist(),'cum':cum,'cities':ins,'countries':sorted(cs)},open(ST+'data.json','w'))
# heat: population cells at 0.5°
A=P.A.reshape(360,2,720,2).sum((1,3)); la=90-.25-np.arange(360)*.5; lo=-180+.25+np.arange(720)*.5
pts=[[round(float(lo[j]),2),round(float(la[i]),2),int(A[i,j])] for i,j in zip(*np.nonzero(A>=30000))]
print('pop cells',len(pts),max(p[2] for p in pts))
# heat: people within 1000 km, 1.5° sunflower rows
G1=np.load('people1000.npy'); gl=np.arange(-59.5,75,1.); go=np.arange(-179.5,180,1.)
p2=[]; step=1.5
for y in np.arange(-58.5,74,step):
    n=max(1,int(round(360/step*np.cos(np.radians(y)))))
    for k in range(n):
        x=-180+(k+.5)*360/n; v=G1[int(round(y-gl[0])),int(round(x-go[0]))%360]
        if v>=2e6: p2.append([round(x,2),round(float(y),2),int(v/1e6)])
print('p1000 pts',len(p2))
json.dump({'pop':{'step':.5,'pts':pts},'p1000':{'step':step,'pts':p2}},open(ST+'heat.json','w'),separators=(',',':'))
# cities table
seen=set(); rows=[]
for c in C:
    if c['name'] in seen: continue
    seen.add(c['name'])
    if len(seen)>500: break
    rows.append((float(P.within(c['latitude'],c['longitude'])[0]),c['name'],c['countrycode']))
rows.sort(reverse=True)
open(ST+'cities.md','w').write('# People within 1,000 km of a city (GPW v4, 2020)\n\n| City | Country | People within 1,000 km | Share of world |\n|---|---|---|---|\n'+''.join(f'| {n} | {cc} | {v/1e6:,.0f} M | {100*v/W:.1f}% |\n' for v,n,cc in rows))
print(rows[:6],rows[-6:])
print('cap share %.3f%%'%(100*(1-np.cos(1000/6371))/2))
