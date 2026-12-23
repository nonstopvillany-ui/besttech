// Fénytérkép-számítás (path tracing). Bemenet: sutes.mjs által írt szöveg; kimenet: 2 db float csatorna.
#include <cstdio>
#include <cmath>
#include <vector>
#include <thread>
#include <atomic>
#include <algorithm>
#include <cstdint>
using namespace std;
struct V3{float x,y,z;float&operator[](int i){return (&x)[i];}float operator[](int i)const{return (&x)[i];}};
static V3 operator+(V3 a,V3 b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static V3 operator-(V3 a,V3 b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static V3 operator*(V3 a,float s){return{a.x*s,a.y*s,a.z*s};}static float dot(V3 a,V3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
struct Box{V3 a,b;float alb,em;};struct Chart{int ax,s,nu,nv,x,y,rot;float sik,p0,p1,q0,q1;};
struct Node{V3 a,b;int l,r,i0,n;};
vector<Box>B;vector<Chart>C;vector<V3>S;vector<Node>N;vector<int>I;int W,HH;
int build(int i0,int n){int id=N.size();N.push_back({});V3 a{1e9,1e9,1e9},b{-1e9,-1e9,-1e9};
 for(int i=i0;i<i0+n;i++)for(int k=0;k<3;k++){a[k]=min(a[k],B[I[i]].a[k]);b[k]=max(b[k],B[I[i]].b[k]);}
 Node d{a,b,-1,-1,i0,n};if(n>3){int k=0;V3 e=b-a;if(e.y>e[k])k=1;if(e.z>e[k])k=2;
  nth_element(I.begin()+i0,I.begin()+i0+n/2,I.begin()+i0+n,[&](int p,int q){return B[p].a[k]+B[p].b[k]<B[q].a[k]+B[q].b[k];});
  d.l=build(i0,n/2);d.r=build(i0+n/2,n-n/2);}N[id]=d;return id;}
static inline bool slab(const V3&a,const V3&b,const V3&o,const V3&inv,float tm,float&t0,int&ax){
 float n=-1e9,f=tm;int x=0;for(int k=0;k<3;k++){float p=(a[k]-o[k])*inv[k],q=(b[k]-o[k])*inv[k];if(p>q)swap(p,q);if(p>n){n=p;x=k;}if(q<f)f=q;}
 t0=n;ax=x;return n<=f&&f>0;}
int hit(V3 o,V3 d,float&t,int&ax,bool any=false){V3 inv{1/(fabsf(d.x)<1e-9f?1e-9f:d.x),1/(fabsf(d.y)<1e-9f?1e-9f:d.y),1/(fabsf(d.z)<1e-9f?1e-9f:d.z)};
 int st[64],sp=0,best=-1;st[sp++]=0;while(sp){Node&n=N[st[--sp]];float q;int x;if(!slab(n.a,n.b,o,inv,t,q,x))continue;
  if(n.l<0){for(int i=n.i0;i<n.i0+n.n;i++)if(slab(B[I[i]].a,B[I[i]].b,o,inv,t,q,x)&&q>1e-3f){t=q;ax=x;best=I[i];if(any)return best;}}
  else{st[sp++]=n.l;st[sp++]=n.r;}}return best;}
struct Rng{uint32_t s;float operator()(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)*(1.f/16777216);}};
static V3 cosdir(V3 n,float u,float v){float r=sqrtf(u),p=6.2831853f*v;V3 t=fabsf(n.x)>.5f?V3{0,1,0}:V3{1,0,0};
 V3 b{n.y*t.z-n.z*t.y,n.z*t.x-n.x*t.z,n.x*t.y-n.y*t.x};return t*(r*cosf(p))+b*(r*sinf(p))+n*sqrtf(max(0.f,1-u));}
static float ss(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
// süllyesztett spot: 50 mm-es fényfelület, széles nyaláb
static float spot(V3 p,V3 n,V3 s,Rng&r){float a=6.2831853f*r(),q=25*sqrtf(r());V3 l{s.x+q*cosf(a),s.y-1.f,s.z+q*sinf(a)};V3 d=l-p;float r2=dot(d,d),R=sqrtf(r2);d=d*(1/R);
 float c=dot(d,n);if(c<=0||d.y<=0)return 0;float I=ss(.42f,.94f,d.y);if(I<=0)return 0;float t=R-2;int ax;if(hit(p,d,t,ax,true)>=0)return 0;return I*c/(r2*1e-6f);}
// egy lámpa kiválasztása a takarás nélküli hozzájárulás arányában
static float egySpot(V3 p,V3 n,Rng&r){float w[64],s=0;int m=S.size();for(int i=0;i<m;i++){V3 d=S[i]-p;float r2=dot(d,d)+1e4f,R=sqrtf(r2);
  float c=dot(d,n)/R,I=ss(.40f,.94f,d.y/R);w[i]=c>-.05f&&I>0?I*max(c,.02f)/r2:0;s+=w[i];}if(s<=0)return 0;float u=r()*s;int k=0;while(k<m-1&&u>=w[k]){u-=w[k];k++;}
 return w[k]>0?spot(p,n,S[k],r)*s/w[k]:0;}
int main(int c,char**v){FILE*f=fopen(v[1],"r");int spp=atoi(v[3]),nb,nc,ns;if(fscanf(f,"%d %d %d %d %d",&W,&HH,&nb,&nc,&ns)!=5)return 1;
 for(int i=0;i<nb;i++){Box b;if(fscanf(f,"%f %f %f %f %f %f %f %f",&b.a.x,&b.a.y,&b.a.z,&b.b.x,&b.b.y,&b.b.z,&b.alb,&b.em)!=8)return 1;B.push_back(b);I.push_back(i);}
 for(int i=0;i<nc;i++){Chart k;if(fscanf(f,"%d %d %f %f %f %f %f %d %d %d %d %d",&k.ax,&k.s,&k.sik,&k.p0,&k.p1,&k.q0,&k.q1,&k.nu,&k.nv,&k.x,&k.y,&k.rot)!=12)return 1;C.push_back(k);}
 for(int i=0;i<ns;i++){V3 s;if(fscanf(f,"%f %f %f",&s.x,&s.y,&s.z)!=3)return 1;S.push_back(s);}fclose(f);
 build(0,nb);vector<float>out(W*HH*4,0);atomic<int>nx{0};
 auto work=[&]{for(int ci;(ci=nx++)<nc;){Chart&k=C[ci];int p=(k.ax+1)%3,q=(k.ax+2)%3;V3 n{0,0,0};n[k.ax]=k.s;
  bool rj=k.rot&1;
  if(k.rot&2){for(int j=0;j<k.nv;j++)for(int i=0;i<k.nu;i++)out[((k.y+(rj?i:j))*W+k.x+(rj?j:i))*4]=1.1f;continue;}   // takart külső lap: semleges fény
  auto pont=[&](int i,int j,int nu,int nv,Rng&r){float lu=(k.p1-k.p0)/(nu-1),lv=(k.q1-k.q0)/(nv-1);V3 o;   // képpontnyi élsimítás a lapon belül
    o[k.ax]=k.sik+k.s*.05f;o[p]=min(max(k.p0+(i+(r()-.5f)*.9f)*lu,k.p0+.6f),k.p1-.6f);o[q]=min(max(k.q0+(j+(r()-.5f)*.9f)*lv,k.q0+.6f),k.q1-.6f);return o;};
  // közvetlen spotfény teljes felbontásban
  for(int j=0;j<k.nv;j++)for(int i=0;i<k.nu;i++){Rng r{(uint32_t)(ci*7919+j*104729+i*1299709)|1u};for(int z=0;z<4;z++)r();double D=0;
   for(int m=0;m<48;m++){V3 o=pont(i,j,k.nu,k.nv,r);for(V3&s:S)D+=spot(o,n,s,r);}out[((k.y+(rj?i:j))*W+k.x+(rj?j:i))*4+1]=D/48;}
  // általános és visszavert fény fél felbontásban, sok mintával
  int nu=max(2,(k.nu+1)/2),nv=max(2,(k.nv+1)/2);
  for(int j=0;j<nv;j++)for(int i=0;i<nu;i++){Rng r{(uint32_t)(ci*6151+j*15485863+i*32452843)|1u};for(int z=0;z<4;z++)r();
   float ru=r(),rv=r();double A=0,G=0;
   for(int m=0;m<spp;m++){V3 o=pont(i,j,nu,nv,r);
    V3 d=cosdir(n,fmodf(ru+m*.7548776662f,1),fmodf(rv+m*.5698402909f,1));float T=3.14159265f;
    for(int b=0;b<8;b++){float t=1e8;int ax;int h=hit(o,d,t,ax);
     if(h<0){A+=T*(d.y>-.6f?2.6f:.6f);break;}           // nyílásokon beeső fény
     Box&x=B[h];if(x.em>0&&d.y>0)A+=T*x.em;
     V3 hn{0,0,0};hn[ax]=d[ax]>0?-1:1;o=o+d*t;o=o+hn*.05f;T*=x.alb;
     G+=min(T/3.14159265f*egySpot(o,hn,r),60.f);
     if(b>1){float pc=.72f;if(r()>pc)break;T/=pc;}
     d=cosdir(hn,r(),r());}}
   float*P=&out[((k.y+(rj?i:j))*W+k.x+(rj?j:i))*4];P[2]=A/spp;P[3]=G/spp;}}};
 vector<thread>t;for(unsigned i=0;i<thread::hardware_concurrency();i++)t.emplace_back(work);for(auto&x:t)x.join();
 f=fopen(v[2],"wb");fwrite(out.data(),4,out.size(),f);fclose(f);}
