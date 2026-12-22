// visible ground from one summit as a raster (same geometry as view.c). args: W H S LO LA h.f32 lat lon NA RM out.u8 [true summit height, m: the 15" grid flattens peaks]
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
int main(int c,char**v){ int W=atoi(v[1]),H=atoi(v[2]); double S=atof(v[3]),LO=atof(v[4]),LA=atof(v[5]); float*h=malloc((size_t)W*H*4); unsigned char*o=calloc((size_t)W,H); FILE*f=fopen(v[6],"rb"); if(!fread(h,4,(size_t)W*H,f))return 1; fclose(f);
 double la=atof(v[7]),lo=atof(v[8]),RM=atof(v[10]),Re=6371./.87; int NA=atoi(v[9]); int r0=(int)((LA-la)/S),c0=(int)((lo-LO)/S); double h0=(c>12?atof(v[12]):h[(size_t)r0*W+c0])/1000.+.002,a=la*M_PI/180,sa=sin(a),ca=cos(a);
 for(int k=0;k<NA;k++){ double az=2*M_PI*k/NA,ss=sin(az),cs=cos(az),mx=-9; for(double d=.25;d<RM;d+=.25){ double q=d/6371.,sl=sa*cos(q)+ca*sin(q)*cs,l2=asin(sl),o2=lo+atan2(ss*sin(q)*ca,cos(q)-sa*sl)*180/M_PI,y=(LA-l2*180/M_PI)/S,x=(o2-LO)/S; if(x<0||y<0||x>=W||y>=H)break; size_t p=(size_t)(int)y*W+(int)x; double z=h[p]/1000.; if(z<0)z=0; double e=(z-h0)/d-d/(2*Re); if(e>=mx){mx=e;o[p]=255;} } }
 f=fopen(v[11],"wb"); fwrite(o,1,(size_t)W*H,f); fclose(f); }
