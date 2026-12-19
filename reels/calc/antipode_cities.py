# Antipodes of the 500 biggest cities, and big cities that sit almost exactly opposite each other.
import numpy as np, json, geonamescache
from scipy.spatial import cKDTree
L=np.load('antipode_land.npy'); C=np.load('antipode_country.npy'); names={int(k):v for k,v in json.load(open('antipode_names.json')).items()}
d=.05
xyz=lambda la,lo: np.stack([np.cos(np.radians(la))*np.cos(np.radians(lo)),np.cos(np.radians(la))*np.sin(np.radians(lo)),np.sin(np.radians(la))],-1)
km=lambda ch: 2*6371*np.arcsin(np.clip(ch/2,0,1))
cell=lambda la,lo: (min(3599,int((90-la)/d)),int((lo+180)/d)%7200)
def anti(la,lo): return -la,(lo+180 if lo<=0 else lo-180)
ii,jj=np.nonzero(L[::4,::4]); TL=cKDTree(xyz(90-.1-ii*.2,-180+.1+jj*.2))
G=[c for c in geonamescache.GeonamesCache().get_cities().values() if c['population']>=100000]
TC=cKDTree(xyz(np.array([c['latitude'] for c in G]),np.array([c['longitude'] for c in G])))
def ocean(la,lo):
    if la<-60: return 'Southern Ocean'
    if la>70: return 'Arctic Ocean'
    if 20<=lo<147 and la<31 and not (lo>100 and la>-8): return 'Indian Ocean'
    if -70<=lo<20 or (lo<-70 and la>9 and lo>-98 and la<31): return 'Atlantic Ocean'
    return 'Pacific Ocean'
def info(la,lo):
    a,b=anti(la,lo); i,j=cell(a,b); land=bool(L[i,j])
    dc,k=TC.query(xyz(a,b)); near=G[k]
    r={'anti':[round(a,2),round(b,2)],'land':land,'near':near['name'],'near_cc':near['countrycode'],'near_km':round(float(km(dc)))}
    if land: r['country']=names.get(int(C[i,j]),'')
    else: r['ocean']=ocean(a,b); r['land_km']=round(float(km(TL.query(xyz(a,b))[0])))
    return r
if __name__=='__main__':
    big=sorted(geonamescache.GeonamesCache().get_cities().values(),key=lambda c:-c['population']); rows=[]
    for c in big:
        if any(km(np.linalg.norm(xyz(c['latitude'],c['longitude'])-xyz(r[1],r[2])))<25 for r in rows): continue
        rows.append([c['name'],c['latitude'],c['longitude'],c['countrycode'],c['population']])
        if len(rows)>=500: break
    out=[(r,info(r[1],r[2])) for r in rows]
    nl=sum(o['land'] for _,o in out); print('cities that come out on land:',nl,'of',len(out))
    S='/home/user/threads-engine/reels/stories/antipode/'
    import os; os.makedirs(S,exist_ok=True)
    with open(S+'cities.md','w') as f:
        f.write('# Dig straight down from 500 cities: where you come out\n\n| City | Country | Comes out in | Nearest big city there |\n|---|---|---|---|\n')
        for r,o in sorted(out,key=lambda x:x[0][0]):
            where=(o['country']+' (land)') if o['land'] else f"{o['ocean']}, {o['land_km']:,} km from land"
            f.write(f"| {r[0]} | {r[3]} | {where} | {o['near']} ({o['near_cc']}), {o['near_km']:,} km |\n")
    # twins: big cities almost exactly opposite each other
    tw=[]
    for c in G:
        if c['population']<400000: continue
        a,b=anti(c['latitude'],c['longitude'])
        for k in TC.query_ball_point(xyz(a,b),2*np.sin(200/6371/2)):
            o=G[k]
            if o['population']>=200000 and c['population']>=o['population']:
                tw.append((round(float(km(np.linalg.norm(xyz(a,b)-xyz(o['latitude'],o['longitude']))))),c['name'],c['countrycode'],c['population'],o['name'],o['countrycode'],o['population']))
    tw.sort(key=lambda x:-min(x[3],x[6]))
    for t in tw[:40]: print(t)
    for n in ['New York City','Los Angeles','London','Paris','Berlin','Moscow','Lagos','Cairo','Delhi','Mumbai','Tokyo','Sydney','Beijing','Shanghai','Hong Kong','Taipei','Singapore','Jakarta','Manila','Madrid','Auckland','Buenos Aires','Santiago','Lima','Bogotá','São Paulo','Mexico City','Honolulu','Xi’an','Wuhan','Chicago','Toronto','Istanbul','Dubai','Kyiv']:
        r=[x for x in out if x[0][0]==n]
        if r: print(n,r[0][1])
    json.dump([{'name':r[0],'at':[r[2],r[1]],**o} for r,o in out],open('antipode_cities.json','w'))
