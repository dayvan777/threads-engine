import json, numpy as np, collections
from shapely.geometry import shape
from shapely.ops import unary_union
ALL186=['AFG','AGO','ALB','AND','ARE','ARG','ARM','ATA','ATG','AUT','AZE','BDI','BEL','BEN','BFA','BGD','BGR','BHR','BHS','BIH','BLR','BLZ','BOL','BRA','BRB','BRN','BTN','BWA','CAF','CAN','CHE','CHL','CIV','CMR','COD','COG','COL','COM','CPV','CRI','CYN','CYP','CZE','DEU','DJI','DMA','DOM','DZA','ECU','EGY','ERI','ESP','EST','ETH','FJI','FSM','GAB','GEO','GHA','GIN','GMB','GNB','GNQ','GRC','GRD','GTM','GUY','HND','HRV','HTI','HUN','IDN','IND','IRL','IRN','IRQ','ISL','ITA','JAM','JOR','JPN','KEN','KGZ','KHM','KIR','KNA','KOR','KWT','LAO','LBN','LBR','LBY','LCA','LIE','LKA','LSO','LTU','LUX','LVA','MAR','MCO','MDA','MDG','MDV','MEX','MHL','MKD','MLI','MLT','MMR','MNE','MNG','MOZ','MRT','MUS','MWI','MYS','NAM','NER','NGA','NIC','NOR','NPL','NRU','OMN','PAK','PAN','PER','PHL','PLW','PNG','POL','PRK','PRT','PRY','QAT','ROU','RUS','RWA','SAU','SDN','SDS','SEN','SGP','SLB','SLE','SLV','SMR','SOL','SOM','SRB','STP','SUR','SVK','SVN','SWE','SWZ','SYC','SYR','TCD','TGO','THA','TJK','TKM','TLS','TON','TTO','TUN','TUR','TUV','TWN','TZA','UGA','UKR','URY','UZB','VAT','VCT','VEN','VNM','VUT','WSM','YEM','ZAF','ZMB','ZWE']
UN=[c for c in ALL186 if c not in('ATA','CYN','SOL','TWN','VAT')]+['USA','GBR','NZL','NLD','KAZ','ISR','FRA','FIN','DNK','CUB','CHN','AUS']
EXTRA=['KOS','VAT','PSX','TWN']
assert len(UN)==193
def load():
    d=json.load(open('/tmp/claude-0/s/917213940212/scratchpad/ne/ne_50m_admin_0_map_subunits.geojson'))
    g=collections.defaultdict(list); names={}
    for f in d['features']:
        p=f['properties']; a=p['ADM0_A3']
        if a in UN or a in EXTRA:
            g[a].append(shape(f['geometry']).buffer(0)); names[a]=p['ADMIN']
    return {a:unary_union(v) for a,v in g.items()}, names
def xyz(lat,lon):
    lat=np.radians(lat); lon=np.radians(lon); return np.stack([np.cos(lat)*np.cos(lon),np.cos(lat)*np.sin(lon),np.sin(lat)],-1)
def rings(geom):
    polys=[geom] if geom.geom_type=='Polygon' else list(geom.geoms)
    for p in polys:
        yield np.array(p.exterior.coords)
        for i in p.interiors: yield np.array(i.coords)
def dens(r,step_km=3):
    out=[]
    for (x0,y0),(x1,y1) in zip(r[:-1],r[1:]):
        d=np.hypot((x1-x0)*np.cos(np.radians((y0+y1)/2)),y1-y0)*111.2
        n=max(1,int(d/step_km)); t=np.arange(n)/n
        out.append(np.stack([x0+(x1-x0)*t,y0+(y1-y0)*t],1))
    return np.concatenate(out)
