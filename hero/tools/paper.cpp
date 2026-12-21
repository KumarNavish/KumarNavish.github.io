#include <algorithm>
#include <random>
#include <cmath>
#include <cstdio>
using namespace std;
const int N=1024;
double z[N][N];
mt19937 rng(91);
double u(){return generate_canonical<double,32>(rng);}
int main(){
 for(int i=0;i<450000;i++){
   double x=N*u(),y=N*u(), a=u()*M_PI, c=cos(a),s=sin(a), l=.6+6*pow(u(),5), w=.42+u()*.58, h=(u()-.5)*2;
   if(i<4000){l+=10;w*=.55; h*=1.13;}
   int r=ceil(2*l);
   for(int j=-r;j<=r;j++)for(int k=-r;k<=r;k++){
     double dx=int(x)+j-x,dy=int(y)+k-y;
     double m=(c*dx+s*dy)/l,n=(c*dy-s*dx)/w;
     double d=m*m+n*n;
     if(d<4) z[(int(y)+k+N)%N][(int(x)+j+N)%N]+=exp(-d)*h;
   }
 }
 for(int j=0;j<N;j++)for(int k=0;k<N;k++){
   auto f=[&](int x,int y){return z[(j+y+N)%N][(k+x+N)%N];};
   double v=127+36*(f(1,1)-f(-1,-1))+16*f(0,0)+32*(u()-.5);
   putchar(clamp(int(v),0,255));
 }
}
