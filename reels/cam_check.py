"""Smoothness of a 3D camera path: python3 cam_check.py <story>  (after: node render.js <story> cam)
prints the largest per-frame pan (% of picture width), roll, zoom and pitch, and the moments where they change abruptly"""
import sys, json, numpy as np
c = np.array(json.load(open(f'out/{sys.argv[1]}/cam.json')))
print(c.shape, np.isfinite(c).all())
R=np.pi/180
lo,la,w,p,h=c[:,0]*R,c[:,1]*R,c[:,2],c[:,3],c[:,4]*R
v=np.stack([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)],1)
N=np.stack([-np.sin(la)*np.cos(lo),-np.sin(la)*np.sin(lo),np.cos(la)],1);E=np.stack([-np.sin(lo),np.cos(lo),0*lo],1)
up=N*np.cos(h)[:,None]+E*np.sin(h)[:,None]; rt=np.cross(up,v)
# per-frame: pan in screen widths, roll in degrees, zoom %, pitch
pan=np.linalg.norm(np.diff(v,axis=0),axis=1)*6371/w[:-1]*100
roll=np.degrees(np.arctan2((up[1:]*rt[:-1]).sum(1),(up[1:]*up[:-1]).sum(1)))
zoom=np.diff(np.log(w))*100; pit=np.diff(p)
for n,x in(('pan%',pan),('roll',roll),('zoom%',zoom),('pitch',pit)):
    a=np.abs(np.diff(x)); i=np.argsort(-a)[:300]; s=[]
    for j in i:
        if all(abs(j-k)>15 for k in s): s.append(j)
        if len(s)==6: break
    print(n,'max',round(np.abs(x).max(),2),'@',round(np.abs(x).argmax()/60,2),'jumps',[(round(j/60,2),round(float(a[j]),3)) for j in s])
