# Dig straight through the Earth: where do you come out? Antipodes of all land, all people and 500 cities.
# Land and countries: Natural Earth 10m (world-atlas), rasterised to 0.05 deg. People: the 0.05 deg split of
# NASA GPW v4 2020 made by hundred.py (hundred_fine.npy). The antipode of (lat, lon) is (-lat, lon + 180).
import numpy as np, json, math, os
import rasterio.features, rasterio.transform
import geonamescache
from scipy.spatial import cKDTree
WA='/home/user/threads-engine/reels/node_modules/world-atlas/'
d=.05; NY,NX=3600,7200
def topo(path,obj):
    t=json.load(open(path)); sc,tr=t['transform']['scale'],t['transform']['translate']
    arcs=[np.cumsum(np.array(a,float),0)*sc+tr for a in t['arcs']]
    def ring(r):
        pts=[]
        for i in r:
            a=arcs[i] if i>=0 else arcs[~i][::-1]
            pts.extend(a.tolist() if not pts else a[1:].tolist())
        return pts
    out=[]
    def add(g,pr):
        if g['type']=='Polygon': out.append(({'type':'Polygon','coordinates':[ring(r) for r in g['arcs']]},pr))
        elif g['type']=='MultiPolygon':
            for p in g['arcs']: out.append(({'type':'Polygon','coordinates':[ring(r) for r in p]},pr))
        elif g['type']=='GeometryCollection':
            for x in g['geometries']: add(x,{'id':x.get('id'),**x.get('properties',{})})
    add(t['objects'][obj],{})
    return out
T=rasterio.transform.from_origin(-180,90,d,d)
anti=lambda M: np.roll(M[::-1],NX//2,axis=1)                     # value at the antipode of every cell
if __name__=='__main__':
    L=rasterio.features.rasterize([(g,1) for g,_ in topo(WA+'land-10m.json','land')],out_shape=(NY,NX),transform=T,fill=0,dtype='uint8')
    cs=topo(WA+'countries-10m.json','countries'); names={}; code={}
    for g,p in cs:
        if p.get('id') is None: continue
        code.setdefault(p['id'],len(code)+1); names.setdefault(code[p['id']],p.get('name'))
    C=rasterio.features.rasterize([(g,code[p['id']]) for g,p in cs if p.get('id') is not None],out_shape=(NY,NX),transform=T,fill=0,dtype='uint16')
    lat=90-d/2-np.arange(NY)*d; area=np.repeat(np.cos(np.radians(lat))[:,None],NX,1)
    AL=anti(L); AC=anti(C); both=(L==1)&(AL==1)
    ant=[k for k,v in names.items() if v=='Antarctica'][0]
    land=area[L==1].sum(); tot=area.sum()
    print('land share of Earth %.2f%%'%(100*land/tot))
    print('land whose antipode is land: %.2f%% of land, %.2f%% of Earth'%(100*area[both].sum()/land,100*area[both].sum()/tot))
    noant=(L==1)&(C!=ant); b2=noant&(AL==1)&(AC!=ant)
    print('same without Antarctica (either end): %.2f%% of that land'%(100*area[b2].sum()/area[noant].sum()))
    B=np.load('hundred_fine.npy').astype(float); W=B.sum()
    pl=B*(AL==1); print('people whose antipode is land: %.1f M = %.2f%% (1 in %.1f)'%(pl.sum()/1e6,100*pl.sum()/W,W/pl.sum()))
    # per country: share of area and of people that come out on land, and where
    rows=[]
    for k,n in names.items():
        m=C==k; a=area[m].sum()
        if a==0: continue
        p=B[m].sum(); ml=m&(AL==1)
        dest={}
        ks,cnt=np.unique(AC[ml],return_counts=False),None
        for k2 in ks:
            mm=ml&(AC==k2); dest[names.get(int(k2),'(no country)')]=[float(area[mm].sum()/a),float(B[mm].sum())]
        rows.append({'name':n,'area_land':float(area[ml].sum()/a),'pop':float(p),'pop_land':float(B[ml].sum()),'dest':dest})
    rows.sort(key=lambda r:-r['pop_land'])
    print('\npeople who come out on land, by country:')
    for r in rows[:22]:
        top=sorted(r['dest'].items(),key=lambda x:-x[1][1])[:3]
        print(f"{r['name']:22s} {r['pop_land']/1e6:7.1f} M of {r['pop']/1e6:7.1f} ({100*r['pop_land']/max(r['pop'],1):5.1f}%)  area {100*r['area_land']:5.1f}%  -> "+', '.join(f"{n} {v[1]/1e6:.0f}M" for n,v in top))
    print('\nbig countries, share of people on land:')
    for n in ['United States of America','India','Brazil','Russia','Japan','Germany','United Kingdom','France','Nigeria','Mexico','Pakistan','Bangladesh','Egypt','Turkey','Italy','Spain','Australia','Canada','Argentina','Chile','New Zealand','Indonesia','Philippines','Vietnam','Thailand','Malaysia','South Korea','Peru','Colombia']:
        r=next(x for x in rows if x['name']==n); print(f"{n:26s} people {100*r['pop_land']/max(r['pop'],1):6.2f}%  area {100*r['area_land']:6.2f}%")
    # continents by simple boxes: where do they come out
    json.dump({'land_share':float(land/tot),'both_of_land':float(area[both].sum()/land),'both_of_earth':float(area[both].sum()/tot),
      'people_land':float(pl.sum()),'world':float(W),'countries':rows},open('antipode.json','w'))
    np.save('antipode_land.npy',L); np.save('antipode_country.npy',C); json.dump(names,open('antipode_names.json','w'))
