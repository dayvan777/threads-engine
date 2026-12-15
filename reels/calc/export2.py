import numpy as np, json, shapely, collections, geonamescache as g
from common import *
ST='/home/user/threads-engine/reels/stories/'
gc=g.GeonamesCache(); C=gc.get_cities(); K=gc.get_countries()
by=collections.defaultdict(list)
for c in C.values(): by[c['countrycode']].append(c)
pts=[]
for cc,k in K.items():
    cs=by.get(cc,[]); tot=sum(c['population'] for c in cs)
    if cs and tot:
        for c in cs: pts.append((c['latitude'],c['longitude'],c['population']*k['population']/tot))
P=np.array(pts); X=xyz(P[:,0],P[:,1]); W=P[:,2]/P[:,2].sum()
avg=lambda la,lo: float(((np.arccos(np.clip(xyz(np.array([la]),np.array([lo]))@X.T,-1,1))*6371)@W)[0])
cities=sorted(C.values(),key=lambda c:-c['population']); seen=set(); rows=[]
for c in cities:
    if c['name'] in seen: continue
    seen.add(c['name']); rows.append((round(avg(c['latitude'],c['longitude'])/10)*10,c['name'],c['countrycode']))
    if len(rows)>=500: break
rows.sort()
open(ST+'center/cities.md','w').write('# Average distance from a city to every human on Earth, km\n\nPopulation: GeoNames cities scaled to country totals. Great-circle distance.\n\n| # | City | Country | Avg distance to a human, km |\n|---|---|---|---|\n'+''.join(f'| {i+1} | {n} | {cc} | {k:,} |\n' for i,(k,n,cc) in enumerate(rows)))
print(rows[:5],rows[-5:])
# ---------- line ----------
G,names=load()
pa,pb=44.14,-151.12
p=xyz(np.array([pa]),np.array([pb]))[0]; u=np.cross(p,[0,0,1.0]); u/=np.linalg.norm(u); v=np.cross(p,u)
def pt(th): q=u*np.cos(th)+v*np.sin(th); return np.degrees(np.arctan2(q[1],q[0])),np.degrees(np.arcsin(q[2]))
n=720000; th=np.linspace(0,2*np.pi,n,endpoint=False); Q=u[None]*np.cos(th)[:,None]+v[None]*np.sin(th)[:,None]
lon=np.degrees(np.arctan2(Q[:,1],Q[:,0])); lat=np.degrees(np.arcsin(Q[:,2]))
ent={}
for c in UN:
    if c not in G: continue
    gm=G[c]; x0,y0,x1,y1=gm.bounds; m=(lon>=x0)&(lon<=x1)&(lat>=y0)&(lat<=y1)
    if not m.any(): continue
    idx=np.where(m)[0]; ins=idx[shapely.contains_xy(gm,lon[idx],lat[idx])]
    if len(ins): ent[c]=ins
# start: find theta near lon -25, lat ~35 (Atlantic west of Portugal)
prt=ent['PRT']; esp=ent['ESP']
direction=1 if ((esp.min()-prt.min())%n)<n/2 else -1
start=(prt.min()-direction*int(n*0.045))%n if direction==1 else (prt.max()+int(n*0.045))%n
def rel(i): return ((i-start)*direction)%n/n
order=sorted(((min(rel(i) for i in (ins.min(),ins.max())) if False else float(np.min(((ins-start)*direction)%n))/n),c,float(np.max(((ins-start)*direction)%n))/n) for c,ins in ent.items())
d=json.load(open('/tmp/claude-0/s/917213940212/scratchpad/ne/ne_50m_admin_0_map_subunits.geojson'))
N3={}
for f in d['features']:
    q=f['properties']
    if q['ADM0_A3'] not in N3 or q['ADM0_A3']==q['SU_A3']: N3[q['ADM0_A3']]=q['ISO_N3'] if q['ISO_N3']!='-99' else q['ISO_N3_EH']
N3.update({'FRA':'250','NOR':'578'})
pts=[]
for k in range(0,721):
    i=(start+direction*int(k/720*n))%n; pts.append([round(float(lon[i]),3),round(float(lat[i]),3)])
out={'pole':[pa,pb],'points':pts,'countries':[{'a3':c,'name':names[c],'id':N3[c],'k0':round(a,4),'k1':round(b,4)} for a,c,b in order]}
json.dump(out,open(ST+'line38/line.json','w'),separators=(',',':'))
print(len(order)); print([(c,round(a,3)) for a,c,b in order]); print(pts[0],pts[40],pts[360])
