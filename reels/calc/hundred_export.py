# Export for the 'hundred' reel: counter curve, places, fine dot field, world maps, and a table of 500 cities.
import numpy as np, json, math, geonamescache
import hundred as H
J=json.load(open('hundred.json')); W=J['world']; pk=J['peaks']
SPOT=pk[0]; la0,lo0=SPOT[0],SPOT[1]
S='/home/user/threads-engine/reels/stories/hundred/'
rs=np.arange(0,101,1.); idx=H.T.query_ball_point(H.xyz(la0,lo0),H.chord(100))
dist=H.hav(la0,lo0,H.LA[idx],H.LO[idx]); ww=H.w[idx]
cum=[float(ww[dist<=r].sum()) for r in rs]
PL={'Dongguan':(113.75,23.02),'Guangzhou':(113.26,23.13),'Foshan':(113.12,23.02),'Zhongshan':(113.39,22.52),'Shenzhen':(114.06,22.54),'Jiangmen':(113.08,22.58),'Zhuhai':(113.58,22.27),'Huizhou':(114.42,23.11),'Macau':(113.55,22.20),'Hong Kong':(114.17,22.31)}
places=sorted([{'name':n,'at':[x,y],'km':round(float(H.hav(la0,lo0,y,x)),1)} for n,(x,y) in PL.items()],key=lambda p:p['km'])
NAMES={0:'Pearl River Delta',1:'Shanghai-Suzhou',2:'Dhaka',3:'Delhi'}
json.dump({'pt':[la0,lo0],'n':SPOT[2],'world':W,'points':J['points'],'rs':rs.tolist(),'cum':cum,'places':places,
  'peaks':[{'at':[p[1],p[0]],'n':p[2]} for p in pk]},open(S+'data.json','w'))
print('spot',la0,lo0,SPOT[2]/1e6,'share %.3f%% 1 in %.0f'%(100*SPOT[2]/W,W/SPOT[2]),'cap share of Earth %.5f%%'%(100*(1-math.cos(100/6371))/2))
print(places)
# fine dot field around the four leaders
fine=[]; seen=set()
for n,p in enumerate(pk[:4]):
    for i in H.T.query_ball_point(H.xyz(p[0],p[1]),H.chord(520 if n==0 else 190)):
        if i not in seen and H.w[i]>=1500: seen.add(i); fine.append([round(float(H.LO[i]),3),round(float(H.LA[i]),3),int(H.w[i])])
G=np.load('hundred_p100.npy')                                    # people within 100 km of every 0.25 deg cell centre
g1=G.reshape(180,4,360,4).max((1,3)); i,j=np.nonzero(g1>2e5)
p100=[[float(-179.5+b),float(89.5-a),round(float(g1[a,b])/1e6,2)] for a,b in zip(i,j)]
old=json.load(open('/home/user/threads-engine/reels/stories/people/heat.json'))
json.dump({'fine':{'step':.05,'pts':fine},'p100':{'step':1.,'pts':p100},'pop':old['pop']},open(S+'heat.json','w'),separators=(',',':'))
print('fine',len(fine),'p100',len(p100))
# table: 500 biggest GeoNames cities
C=sorted(geonamescache.GeonamesCache().get_cities().values(),key=lambda c:-c['population']); rows=[]; 
for c in C:
    if any(H.hav(c['latitude'],c['longitude'],r[1],r[2])<25 for r in rows): continue
    rows.append([c['name'],c['latitude'],c['longitude'],c['countrycode']])
    if len(rows)>=500: break
v=H.within(np.array([r[1] for r in rows]),np.array([r[2] for r in rows]))
T=sorted(zip(rows,v),key=lambda x:-x[1])
open(S+'cities.md','w').write('# People within 100 km of 500 cities (GPW v4, 2020)\n\n| # | City | Country | People within 100 km |\n|---|---|---|---|\n'+''.join(f'| {k+1} | {r[0]} | {r[3]} | {x/1e6:.1f} M |\n' for k,(r,x) in enumerate(T)))
for r,x in T[:45]: print(f'{r[0]:22s}{r[3]} {x/1e6:6.1f}')
pick=['Tokyo','New York City','London','Paris','Moscow','Los Angeles','Mexico City','São Paulo','Lagos','Cairo','Istanbul','Seoul','Mumbai','Karachi','Sydney','Toronto','Berlin','Madrid','Dubai','Singapore','Bangkok','Manila','Jakarta','Kolkata','Lahore','Beijing','Chicago','Johannesburg','Buenos Aires','Rio de Janeiro','Tehran','Kinshasa','Riyadh','Rome','Kyiv','Warsaw']
d={r[0]:x for r,x in T}
print({k:round(d[k]/1e6,1) for k in pick if k in d})
