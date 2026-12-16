import numpy as np, json, shapely
from scipy.spatial import cKDTree
from common import *
G,names=load()
d=json.load(open('/tmp/claude-0/s/917213940212/scratchpad/ne/ne_50m_admin_0_map_subunits.geojson'))
N3={}
for f in d['features']:
    p=f['properties']
    if p['ADM0_A3']==p['SU_A3'] or p['ADM0_A3'] not in N3: N3[p['ADM0_A3']]=p['ISO_N3'] if p['ISO_N3']!='-99' else p['ISO_N3_EH']
N3.update({'FRA':'250','NOR':'578','GBR':'826','USA':'840','NLD':'528','DNK':'208','FIN':'246','CHN':'156','AUS':'036','NZL':'554','KAZ':'398','ISR':'376','CUB':'192','PRT':'620','ESP':'724','ITA':'380','SRB':'688'})
q=xyz(np.array([50.225]),np.array([15.396])); out=[]
for c in UN:
    if c not in G: continue
    t=cKDTree(xyz(*np.concatenate([dens(r) for r in rings(G[c])])[:,::-1].T)); km=2*np.arcsin(t.query(q)[0][0]/2)*6371
    if shapely.contains_xy(G[c],15.396,50.225): km=0
    if km<=2890: out.append({'a3':c,'name':names[c],'km':round(float(km)),'id':N3[c]})
out.sort(key=lambda x:x['km']); print(len(out),[x['name'] for x in out[-8:]])
json.dump({'europe':out},open('/home/user/threads-engine/reels/stories/lonely/list.json','w'),indent=0)
