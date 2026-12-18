# people within 1,000 km of every point on Earth. GPW v4 rev11, population count 2020, 0.25° grid.
import numpy as np, json, sys
from scipy.spatial import cKDTree
F='/tmp/claude-0/s/917213940212/scratchpad/gpw/gpw15.asc'
A=np.loadtxt(F,skiprows=6); A[A<0]=0; print(A.shape,'world',A.sum()/1e9)
lat=90-.125-np.arange(720)*.25; lon=-180+.125+np.arange(1440)*.25
ii,jj=np.nonzero(A); w=A[ii,jj]; LA,LO=lat[ii],lon[jj]
xyz=lambda la,lo: np.stack([np.cos(np.radians(la))*np.cos(np.radians(lo)),np.cos(np.radians(la))*np.sin(np.radians(lo)),np.sin(np.radians(la))],-1)
T=cKDTree(xyz(LA,LO)); chord=lambda km: 2*np.sin(km/6371/2)
def within(la,lo,R=1000):
    idx=T.query_ball_point(xyz(np.atleast_1d(la),np.atleast_1d(lo)),chord(R))
    return np.array([w[i].sum() for i in idx])
if __name__=='__main__':
    gl=np.arange(-59.5,75,1.); go=np.arange(-179.5,180,1.); GA,GO=np.meshgrid(gl,go,indexing='ij')
    P=within(GA.ravel(),GO.ravel()).reshape(GA.shape); np.save('people1000.npy',P)
    i,j=np.unravel_index(P.argmax(),P.shape); print('coarse max',P.max()/1e6,gl[i],go[j])
    a,b=gl[i],go[j]
    for step,span in ((.25,3),(.05,.5)):
        la=np.arange(a-span,a+span+1e-9,step); lo=np.arange(b-span,b+span+1e-9,step); AA,BB=np.meshgrid(la,lo,indexing='ij')
        p=within(AA.ravel(),BB.ravel()); k=p.argmax(); a,b=AA.ravel()[k],BB.ravel()[k]; print('refined',p[k]/1e6,a,b)
    best=p.max(); W=A.sum()
    print('share of world %.2f%%'%(100*best/W), '1 in %.2f'%(W/best))
    # second region: best in China
    m=(GA>20)&(GA<45)&(GO>100)&(GO<125); v=np.where(m,P,0); i,j=np.unravel_index(v.argmax(),v.shape); print('china max',v.max()/1e6,gl[i],go[j], '%.1f%%'%(100*v.max()/W))
    for n,(x,y) in {'crowd spot CZ':(50.22,15.40),'Kansas':(39.83,-98.58),'New York':(40.71,-74.01),'London':(51.51,-.13),'Paris':(48.86,2.35),'Sydney':(-33.87,151.21),'Tokyo':(35.68,139.69),'Lagos':(6.52,3.38),'Cairo':(30.04,31.24),'Sao Paulo':(-23.55,-46.63),'Mexico City':(19.43,-99.13),'Los Angeles':(34.05,-118.24),'Moscow':(55.75,37.62),'Delhi':(28.61,77.21),'Dhaka':(23.81,90.41),'Shanghai':(31.23,121.47),'Beijing':(39.9,116.4),'Jakarta':(-6.21,106.85),'Istanbul':(41.01,28.98),'Kolkata':(22.57,88.36),'Lucknow':(26.85,80.95),'Patna':(25.6,85.14),'Wuhan':(30.59,114.31),'Zhengzhou':(34.75,113.63),'Karachi':(24.86,67.0),'Manila':(14.6,120.98),'Berlin':(52.52,13.4),'Chicago':(41.88,-87.63),'Toronto':(43.65,-79.38),'Johannesburg':(-26.2,28.05),'Kathmandu':(27.72,85.32),'Dubai':(25.2,55.27),'Singapore':(1.35,103.82),'Seoul':(37.57,126.98),'Perth':(-31.95,115.86),'Honolulu':(21.31,-157.86)}.items():
        v=within(x,y)[0]; print(f'{n:16s} {v/1e6:8.1f}M  {100*v/W:5.2f}%')
    json.dump({'pt':[float(a),float(b)],'n':float(best),'world':float(W)},open('people.json','w'))
