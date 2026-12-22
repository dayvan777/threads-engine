// for every candidate summit: which UN members have ground in line of sight (refraction k=.13, eye 2 m, ground target)
#ifndef EYE
#define EYE .002   // km above the grid cell; -DEYE=.072 tests every peak 70 m higher, since the grid flattens summits
#endif
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
int W,H; double S,LO,LA; float*h; short*g;
int main(int c,char**v){ W=atoi(v[1]);H=atoi(v[2]);S=atof(v[3]);LO=atof(v[4]);LA=atof(v[5]); h=malloc((size_t)W*H*4);g=malloc((size_t)W*H*2);
 FILE*f=fopen(v[6],"rb"); if(!fread(h,4,(size_t)W*H,f))return 1; fclose(f); f=fopen(v[7],"rb"); if(!fread(g,2,(size_t)W*H,f))return 1; fclose(f);
 int minc=atoi(v[8]),NA=atoi(v[9]); double step=atof(v[10]),RM=atof(v[11]); int verbose=c>12; double Re=6371./(1-.13),la,lo;
 while(scanf("%lf %lf",&la,&lo)==2){ int r0=(int)((LA-la)/S),c0=(int)((lo-LO)/S); double h0=h[(size_t)r0*W+c0]/1000.+EYE; int cnt[193]; double best[193]; memset(cnt,0,sizeof cnt); for(int i=0;i<193;i++)best[i]=0;
  double a=la*M_PI/180,sa=sin(a),ca=cos(a);
  for(int k=0;k<NA;k++){ double az=2*M_PI*k/NA,ss=sin(az),cs=cos(az),mx=-9;
   for(double d=step;d<RM;d+=step*(1+d/60)){ double q=d/6371.,sl=sa*cos(q)+ca*sin(q)*cs,l2=asin(sl),o2=lo+atan2(ss*sin(q)*ca,cos(q)-sa*sl)*180/M_PI; double y=(LA-l2*180/M_PI)/S,x=(o2-LO)/S; if(x<0||y<0||x>=W||y>=H)break; size_t p=(size_t)(int)y*W+(int)x;
    double z=h[p]/1000.; if(z<0)z=0; double e=(z-h0)/d-d/(2*Re); if(e>=mx){mx=e; int u=g[p]; if(u>=0){cnt[u]++; if(d>best[u])best[u]=d;}} } }
  int t=0; for(int i=0;i<193;i++)t+=cnt[i]>=2; if(t>=minc){ printf("%d %.4f %.4f %.0f",t,la,lo,h0*1000); if(verbose)for(int i=0;i<193;i++)if(cnt[i]>=1)printf(" %d:%d:%.0f",i,cnt[i],best[i]); printf("\n"); } } }
