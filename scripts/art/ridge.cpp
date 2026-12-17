// Original procedural landscape for the three-trail thought experiment.
// Run in a scratch directory. Writes base.ppm (3200 x 1700 RGB).
#include <cmath>
#include <cstdint>

#include <vector>
#include <fstream>
#include <algorithm>
using namespace std;
using f=double;
struct C{f r,g,b;C operator+(C a)const{return {r+a.r,g+a.g,b+a.b};} C operator*(f x)const{return{r*x,g*x,b*x};}};
C paper{249,248,242},snow{255,253,240};
f clip(f a){return clamp(a,0.,1.);}
f smooth(f x){x=clip(x);return x*x*(3-2*x);}
f sq(f a){return a*a;}
C mix(C a,C b,f w){w=clip(w);return a*(1-w)+b*w;}
uint32_t hsh(unsigned a){a^=a>>16;a*=0x7feb352d;a^=a>>15;a*=0x846ca68b;a^=a>>16;return a;}
f random2(int i,int j){return hsh(i*18707203u+j*6646487u)/4294967296.;}
f noise(f x,f y){int i=floor(x),j=floor(y);f a=smooth(x-i),b=smooth(y-j);return (1-a)*((1-b)*random2(i,j)+b*random2(i,j+1))+a*((1-b)*random2(i+1,j)+b*random2(i+1,j+1))-.5;}
f fb(f a,f b,int oct=6,f decay=.52){f r=0,v=1;for(int k=0;k<oct;k++){r+=v*noise(a,b);v*=decay;f d=1.66*a-1.24*b;a=1.24*a+1.66*b+19.38;b=d+7.162;}return r;}
f ridge(f x,f z,int n){f t=0,v=1,prev=1;for(int i=0;i<n;i++){f a=.45-abs(noise(x,z)*1.5);t+=a*v*prev;prev=clamp(.82+.71*a,.38,1.12);f d=1.741*x-1.163*z;x=1.163*x+1.741*z+19;z=d+9.2;v*=.492;}return t;}
f hill(f x,f z,f a,f b,f r,f h,f d=1){return h-r*hypot((x-a)*1.8,(z-b)*d);}
f land(f x,f z,int i){
 f q=x+.031*fb(16*x+i,9*z+13,4),v=z+.049*fb(13*x+32,13*z+i,4);
 if(i<2){
  f base=i==1?max({hill(q,v,.758,.33,1.19,.574),hill(q,v,.846,.39,1.08,.453),hill(q,v,.62,.445,1.14,.362),hill(q,v,.972,.32,1.11,.404),hill(q,v,1.064,.623,1.125,.366),hill(q,v,.495,.29,1.29,.208),hill(q,v,.671,.555,1.05,.29)}):.19+.21*x-.48*abs(v-.36)+.08*fb(q*16,v*6);
  f wx=fb(q*32,v*25,4),wz=fb(q*30-5,v*21-2,3);
  f r=ridge((q+wx*.006)*19+14*i,v*5+1.05*q+.06*wz,8);
  return base+.093*r+.020*fb(x*55,z*22)+.009*fb(x*120,z*83,5);
 }
 f b= i==2?.194+.062*cos(x*13.4+5.8+z*1.8)+.24*(x-.63)*(x-.5)+.055*fb(12*x,z*5):.132+.068*cos(x*14.4-7.6-z*2.3)+.21*(x-.65)*(x-.32)+.031*fb(x*10,z*4);
 return b-.48*abs(v-.35)+.033*ridge(x*12,z*4,6);
}
const int W=3200,H=1700;C img[W][H];f ground[W];
int main(){
 #pragma omp parallel for
 for(int k=0;k<W;k++)for(int j=0;j<H;j++){
 f x=f(k)/W,y=f(j)/H;
 f st=fb(x*9,y*19+2,5);f sun=1-smooth((hypot((x-.604)*W/H,y-.203)-.064)*1000);
 C sky=mix({211,225,220},paper,smooth(.09+y*2.45+st*.26)); sky=mix(sky,{242,166,96},.82*sun);
 img[k][j]=sky;
 }
 // Each ridge is a sampled height field. March from back to front.
 for(int i=0;i<4;i++){
  int n=i>1?540:1320;vector<f> v(n*W);
  #pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<n;j++)for(int k=0;k<W;k++)v[j*W+k]=land(f(k)/W,f(j)/n,i);
  fill(ground,ground+W,H);vector<f> shade(n*W,0);
  for(int j=n-1;j>=0;j--)for(int k=1;k<W;k++){int r=j*W+k;shade[r]=max(v[r],(j+1<n?shade[r+W-1]:shade[r-1])-.00068);}
  #pragma omp parallel for
  for(int k=0;k<W;k++){
   f x=f(k)/W;int last=H;
   for(int j=n-2;j>0;j--){
    int ptr=j*W+k;f z=f(j)/n,h=v[ptr],y=(i==0?.618:i==1?.694:i==2?.778:.84)+.166*z-h;
    int up=max(0,int(y*H));int dn=min(H,last);last=up;
    if(up>=dn)continue;
    f a=(v[ptr+(k<W-1)]-v[ptr-(k>0)])*W/3.76,b=(v[ptr+W]-v[ptr-W])*n*.5;f norm=sqrt(1+a*a+b*b);
    f sun=(a*.735-b*.29+.604)/norm;
    f sh=clip(1-(shade[ptr]-h)*115);
    f lit=clip(.12+.9*sun)*(.6+.4*sh);
    f sn=smooth((h-.306)*8.3+1.2/norm+fb(x*48,z*27,3)*.82-.18);
    C rock=mix({44,76,83},{190,167,131},lit);
    C ice=mix({113,151,166},snow,lit*1.42);
    C c=mix(rock,ice,sn);
    f haze=i==0?.8:i==1?.065+.73*smooth((y-.245)*2.1):i==2?.49:.23;
    if(i>1)c=mix(i==2?C{62,100,98}:C{28,70,72},C{170,165,115},lit*.67);
    for(int q=up;q<dn;q++){f m=fb(x*8,i+q/155.,4);img[k][q]=mix(c,paper,haze+.28*smooth((f(q)/H-.62)*7+m*.57)+.04*m);}
    ground[k]=min(ground[k],f(up));
   }
  }
  // Root the tree layers on the visible silhouette of the two nearest ridges.
 if(i>=2){
  for(int layer=0;layer<10;layer++){
   const int count=i==2?3000:1600;
   for(int n=0;n<count;n++){
    int key=n+(layer+i*8)*count;
    int k=random2(key,31)*W;
    f x=f(k)/W, b=ground[k]+(i==2?11:14)+layer*H*.022+fb(16*x,2*i+layer*.25,3)*76+random2(key,20)*46;
    f peak=.77+.33*sin(x*24+layer*.2)-.17*cos(128*x);
    f ht=(i==2?21:51)*(.72+.21*layer)*(.34+.82*random2(key,47))*peak;
    if(i==3&&layer==5&&x>.94)ht*=1.5;
    f dark=(i==2?.36:.60)+random2(key,1)*.17-.081*layer;
    C foliage=i==2?C{70,106,101}:C{19,58,60};
    if(b<0 || b>H-2 || ht<4 || noise(18*x,layer*.23+i)+.36*noise(72*x,layer*.31)<-.30)continue;
    C bg=img[k][int(b)];
    C pine=mix(bg,foliage,dark);
    f width=.12+.12*random2(key,12);
    for(int yy=0;yy<ht;yy++){
     int py=int(b-ht+yy);
     if(py>=H || py<0)continue;
     f t=yy/ht;
     f spread=width*ht*pow(t,.82)*(.44+.56*random2(key,int(yy*.56)))*(.85+.15*cos(47*t));
     int center=k+int((random2(key,2)-.5)*.1*ht*(1-t));
     f alpha=.92*smooth((1-t)*3);
     for(int p=max(0,center-int(spread));p<=min(W-1,center+int(spread));p++){
      C a=mix(pine,foliage,(p-center)/max(1.,spread)*.28);
      img[p][py]=mix(img[p][py],a,alpha);
     }
    }
   }
  }
 }
 }
 // Fade to the paper colour towards the story and add a fine grain.
 ofstream file("base.ppm",ios::binary);file<<"P6\n"<<W<<" "<<H<<"\n255\n";
 for(int j=0;j<H;j++)for(int k=0;k<W;k++){
  f x=f(k)/W,y=f(j)/H;
  f grain=(random2(k,j)-.5)*13+(random2(k/2,j/2)-.5)*6;
  f w=smooth((x-.396+.55*sq(y-.31)+.052*y)*4.51)*smooth((1-y)*7.3)*smooth(y*9+.15);
  C c=mix(paper,img[k][j],w);
  for(f a:{c.r,c.g,c.b})file.put((unsigned char)clamp(a+grain*(.25+w),0.,255.));
 }
}
