import numpy as np, json, shapely, collections, geonamescache as g
from scipy.spatial import cKDTree
from common import *
ST='/home/user/threads-engine/reels/stories/'
import os
for s in ('center','crowd','line38'): os.makedirs(ST+s,exist_ok=True)
G,names=load()
d=json.load(open('/tmp/claude-0/s/917213940212/scratchpad/ne/ne_50m_admin_0_map_subunits.geojson'))
N3={}
for f in d['features']:
    p=f['properties']
    if p['ADM0_A3']==p['SU_A3'] or p['ADM0_A3'] not in N3: N3[p['ADM0_A3']]=p['ISO_N3'] if p['ISO_N3']!='-99' else p['ISO_N3_EH']
N3.update({'FRA':'250','NOR':'578','KOS':None,'GBR':'826','USA':'840','NLD':'528','DNK':'208','FIN':'246','CHN':'156','AUS':'036','NZL':'554','KAZ':'398','ISR':'376','CUB':'192','PRT':'620','ESP':'724','ITA':'380','SRB':'688'})
print({k:N3[k] for k in ('FRA','NOR','SRB','ITA','PRT','ESP','RUS','IND','AUS','NZL','BRA','TLS','LAO','AND','SMR','MCO','LIE','VAT')})
# ---------- center heat ----------
A=np.load('avg_grid.npy'); lats=np.arange(-89.5,90,1); lons=np.arange(-179.5,180,1)
pts=[]; step=3
for i in range(1,180,step):
    n=max(1,int(round(360/step*np.cos(np.radians(lats[i]))))) 
    for k in range(n):
        lo=-180+(k+.5)*360/n; j=int((lo+180))%360
        pts.append([round(lo,2),float(lats[i]),int(A[i,j])])
json.dump({'avg':{'step':step,'pts':pts}},open(ST+'center/heat.json','w'),separators=(',',':')); print('center pts',len(pts))
# ---------- crowd heat + list ----------
C=np.load('crowd1000.npy'); cl=np.arange(-59.75,75,.5); co=np.arange(-179.75,180,.5)
pts=[]; step=1.5
for la in np.arange(-58.5,74,step):
    n=max(1,int(round(360/step*np.cos(np.radians(la)))))
    for k in range(n):
        lo=-180+(k+.5)*360/n; i=int(round((la-cl[0])/.5)); j=int(round((lo-co[0])/.5))%len(co); v=int(C[i,j])
        if v>=1: pts.append([round(lo,2),round(float(la),2),v])
json.dump({'cnt':{'step':step,'pts':pts}},open(ST+'crowd/heat.json','w'),separators=(',',':')); print('crowd pts',len(pts))
cr=json.load(open('crowd.json'))['1000']; P0=cr['pt']; print('crowd point',P0)
trees={c:cKDTree(xyz(*np.concatenate([dens(r) for r in rings(G[c])])[:,::-1].T)) for c in G}
def near(lat,lon,R=1000):
    q=xyz(np.array([lat]),np.array([lon])); out=[]
    for c,t in trees.items():
        dd,_=t.query(q); km=2*np.arcsin(dd[0]/2)*6371
        if shapely.contains_xy(G[c],lon,lat): km=0
        if km<=R: out.append((round(float(km)),c))
    return sorted(out)
L=near(P0[0],P0[1]); print(len(L),[(km,names[c]) for km,c in L])
json.dump({'pt':P0,'list':[{'a3':c,'name':names[c],'km':km,'id':N3.get(c),'un':c in UN} for km,c in L]},open(ST+'crowd/list.json','w'),indent=1)
# cities tables
gc=g.GeonamesCache(); cities=sorted(gc.get_cities().values(),key=lambda c:-c['population'])
seen=set(); top=[]
for c in cities:
    if c['name'] in seen: continue
    seen.add(c['name']); top.append(c)
    if len(top)>=400: break
rows=[]
for c in top:
    n=[x for x in near(c['latitude'],c['longitude']) if x[1] in UN]; rows.append((len(n),c['name'],c['countrycode']))
rows.sort(key=lambda r:(-r[0],r[1]))
open(ST+'crowd/cities.md','w').write('# Countries within 1,000 km of a city (UN members, own country included)\n\n| City | Country | Countries within 1,000 km |\n|---|---|---|\n'+''.join(f'| {n} | {cc} | {k} |\n' for k,n,cc in rows))
print(rows[:8],rows[-5:])
for nm,(a,b) in {'Kansas (center of USA)':(39.83,-98.58),'Alice Springs':(-23.7,133.88),'New York':(40.71,-74.01),'London':(51.51,-0.13),'Dubai':(25.2,55.27),'Tokyo':(35.68,139.69),'Singapore':(1.35,103.82),'Sao Paulo':(-23.55,-46.63),'Lagos':(6.52,3.38),'Moscow':(55.75,37.62),'Los Angeles':(34.05,-118.24),'Sydney':(-33.87,151.21),'Delhi':(28.61,77.21),'Istanbul':(41.01,28.98),'Vienna':(48.21,16.37),'Prague':(50.08,14.44),'Mexico City':(19.43,-99.13),'Toronto':(43.65,-79.38),'Beijing':(39.9,116.4),'Cairo':(30.04,31.24),'Berlin':(52.52,13.4),'Paris':(48.86,2.35)}.items():
    n=[x for x in near(a,b) if x[1] in UN]; print(nm,len(n),[names[x[1]] for x in n] if len(n)<6 else '')
# center cities table
exec(open('center.py').read().split("lats=np.arange")[0].split("gc=g.GeonamesCache()")[1].replace("C=gc.get_cities(); K=gc.get_countries()","C=gc.get_cities(); K=gc.get_countries()",1)) if False else None
