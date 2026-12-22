// great circles vs. a country raster: for every pole count distinct UN members met. in: raster (int16 un index, 21600x10800)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define W 21600
#define H 10800
int main(int c,char**v){ short*g=malloc(W*H*2); FILE*f=fopen(v[1],"rb"); if(fread(g,2,(size_t)W*H,f)!=(size_t)W*H)return 1; fclose(f);
 double la0=atof(v[2]),la1=atof(v[3]),lo0=atof(v[4]),lo1=atof(v[5]),st=atof(v[6]),ds=atof(v[7]); int minrun=atoi(v[8]),out=atoi(v[9]); int n=(int)(360/ds);
 for(double la=la0;la<la1;la+=st) for(double lo=lo0;lo<lo1;lo+=st/fmax(cos(la*M_PI/180),.05)){
  double a=la*M_PI/180,b=lo*M_PI/180; double e[3]={-sin(b),cos(b),0},k[3]={-sin(a)*cos(b),-sin(a)*sin(b),cos(a)};
  int cnt[193]; memset(cnt,0,sizeof cnt); int t=0;
  for(int i=0;i<n;i++){ double q=i*ds*M_PI/180,cq=cos(q),sq=sin(q); double x=e[0]*cq+k[0]*sq,y=e[1]*cq+k[1]*sq,z=k[2]*sq;
   int r=(int)((90-asin(z)*180/M_PI)*60),s=(int)((atan2(y,x)*180/M_PI+180)*60); if(r>=H)r=H-1; if(s>=W)s=W-1; int u=g[(size_t)r*W+s]; if(u>=0&&++cnt[u]==minrun)t++; }
  if(t>=out)printf("%d %.4f %.4f\n",t,la,lo); } }
