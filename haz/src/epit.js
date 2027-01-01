// Geometria: minden elem kész, világhelyzetű háromszögekből áll
const V=(x,y,z)=>[(x-1140)/100,z/100,(y-445)/100];
const kiv=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],ker=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],pontsz=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],egys=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
class Test{
 constructor(){this.p=[];this.n=[];this.u=[];this.e=[];this.fm=0;this.db=0;this.m2=0}
 lap(P,kifele){ // sík sokszög (domború), kifele: iránypont a test belsejében
  let n=egys(ker(kiv(P[1],P[0]),kiv(P[2],P[0])));if(kifele&&pontsz(n,kiv(P[0],kifele))<0){P=[P[0],...P.slice(1).reverse()];n=n.map(v=>-v)}
  const ux=Math.abs(n[1])>.995?[1,0,0]:egys(ker([0,1,0],n)),uy=Math.abs(n[1])>.995?[0,0,-1]:ker(n,ux);
  for(let i=1;i<P.length-1;i++)for(const q of[P[0],P[i],P[i+1]]){this.p.push(...q);this.n.push(...n);this.u.push(pontsz(q,ux),pontsz(q,uy))}
 }
 el(a,b){this.e.push(...a,...b)}
 hasab(A,B,elek=true){ // A alsó, B felső gyűrű
  const k=[0,1,2].map(i=>[...A,...B].reduce((s,q)=>s+q[i],0)/(A.length*2));this.lap(A,k);this.lap(B,k);
  A.forEach((q,i)=>{const j=(i+1)%A.length;this.lap([q,A[j],B[j],B[i]],k);if(elek){this.el(q,A[j]);this.el(B[i],B[j]);this.el(q,B[i])}});return this}
 doboz(x0,y0,z0,x1,y1,z1,elek=true){const g=z=>[V(x0,y0,z),V(x1,y0,z),V(x1,y1,z),V(x0,y1,z)];if(x1-x0<.01||y1-y0<.01||z1-z0<.01)return this;this.m2+=(x1-x0)*(y1-y0)/1e4;return this.hasab(g(z0),g(z1),elek)}
 gerenda(a,b,sz,m,elek=true){ // a,b: [x,y,felső él magassága]
  this.fm+=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/100;this.db++;const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ox=-dy/l*sz/2,oy=dx/l*sz/2,g=d=>[V(a[0]+ox,a[1]+oy,a[2]-d),V(b[0]+ox,b[1]+oy,b[2]-d),V(b[0]-ox,b[1]-oy,b[2]-d),V(a[0]-ox,a[1]-oy,a[2]-d)];return this.hasab(g(m),g(0),elek)}
}
// fal menti doboz: u hosszirány, v vastagság
const fd=(t,w,u0,u1,v0,v1,z0,z1,e=false)=>w.ir==='H'?t.doboz(u0,v0,z0,u1,v1,z1,e):t.doboz(v0,u0,z0,v1,u1,z1,e);
function lyukas(t,w,a0,a1,b0,b1,z0,z1,ny){ // fal nyílásokkal
 let u=a0;const N=ny.filter(o=>o[1]>a0&&o[0]<a1).sort((a,b)=>a[0]-b[0]);
 for(const o of N){const p=Math.max(a0,o[0]),q=Math.min(a1,o[1]);fd(t,w,u,p,b0,b1,z0,z1);const s=o[2]<=0?0:o[2];fd(t,w,p,q,b0,b1,z0,Math.min(z1,s));fd(t,w,p,q,b0,b1,Math.max(z0,o[3]),z1);u=q}
 fd(t,w,u,a1,b0,b1,z0,z1);
 const P=(u,v,z)=>w.ir==='H'?V(u,v,z):V(v,u,z),kor=(a,b,c,d)=>{const R=v=>[P(a,v,c),P(b,v,c),P(b,v,d),P(a,v,d)],A=R(b0),B=R(b1);A.forEach((q,i)=>{t.el(q,A[(i+1)%4]);t.el(B[i],B[(i+1)%4]);t.el(q,B[i])})};
 kor(a0,a1,z0,z1);for(const o of N)if(o[3]>z0&&o[2]<z1)kor(Math.max(a0,o[0]),Math.min(a1,o[1]),Math.max(z0,o[2]),Math.min(z1,o[3]));return t}
// tető: az eresztől mért távolságból számolt magasság
function tetoAdat(fok,eresz){
 const e=eresz+21,T=Math.tan(fok*Math.PI/180),hT=292+95*Math.tan(25*Math.PI/180),zE=hT-(e+10)*T,z=d=>zE+d*T;
 const X0=-e,X1=1685+e,X2=2280+e,Y0=-e,Y1=795+e,Y2=975+e,rA=(Y2-Y0)/2,rB=(Y1-Y0)/2,yA=Y0+rA,yB=Y0+rB,a=[X0+rA,yA],b=[X1-rA,yA],c=[X1-rB,yB],d=[X2-rB,yB],A=[X0,Y0],B=[X2,Y0],C=[X2,Y1],D=[X1,Y1],E=[X1,Y2],F=[X0,Y2];
 const lapok=[['Kerti tetősík',[A,B,d,c,b,a],(x,y)=>y-Y0,'H'],['Bal oldali tetősík',[A,a,F],(x)=>x-X0,'V'],['Utcai tetősík, bal',[F,a,b,E],(x,y)=>Y2-y,'H'],['Bejárat melletti tetősík',[E,b,c,D],(x)=>X1-x,'V'],['Utcai tetősík, jobb',[D,c,d,C],(x,y)=>Y1-y,'H'],['Jobb oldali tetősík',[C,d,B],(x)=>X2-x,'V']];
 return{e,T,fok,zE,z,X0,X1,X2,Y0,Y1,Y2,rA,rB,yA,yB,a,b,c,d,A,B,C,D,E,F,lapok,ereszAlja:zE-25,gA:z(rA),gB:z(rB)}}
// domború/homorú sokszög metszése egy tengellyel párhuzamos egyenessel
function metsz(P,ir,k){const M=[];P.forEach((p,i)=>{const q=P[(i+1)%P.length],a=ir==='x'?p[0]:p[1],b=ir==='x'?q[0]:q[1];if((a<=k&&b>k)||(b<=k&&a>k)){const t=(k-a)/(b-a);M.push((ir==='x'?p[1]+t*(q[1]-p[1]):p[0]+t*(q[0]-p[0])))}});return M.sort((a,b)=>a-b)}
// falfelület m²-ben, a nyílások nélkül
function netto(a0,a1,z0,z1,ny){let m=(a1-a0)*(z1-z0);for(const o of ny)m-=Math.max(0,Math.min(a1,o[1])-Math.max(a0,o[0]))*Math.max(0,Math.min(z1,o[3])-Math.max(z0,o[2]));return m/1e4}
