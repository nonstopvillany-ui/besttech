// Rajzolt felületminták (nincs külső kép)
let mag=7;const vel=()=>(mag=(mag*16807)%2147483647)/2147483647;
function minta(szel,mag_,px,rajz){const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*mag_/szel);const g=c.getContext('2d');rajz(g,c.width,c.height);const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=1000;t.repeat.set(1/szel,1/mag_);t.colorSpace='srgb';t.anisotropy=8;return t}
const zaj=(g,w,h,n,szin,m=2)=>{g.fillStyle=szin;for(let i=0;i<n;i++)g.fillRect(vel()*w,vel()*h,1+vel()*m,1+vel()*m)};
const arny=(h,s,l,d=6)=>`hsl(${h} ${s}% ${l+(vel()-.5)*d}%)`;
const TX={
 tegla:()=>minta(.5,.5,512,(g,w,h)=>{g.fillStyle='#cfc4b6';g.fillRect(0,0,w,h);const s=h/2,b=w/2;for(let r=0;r<2;r++)for(let i=-1;i<3;i++){const x=i*b+(r?b/2:0)+1;g.fillStyle=arny(17,52,55);g.fillRect(x,r*s+11,b-2,s-11);g.fillStyle='#0000001c';for(let k=8;k<b-6;k+=11)g.fillRect(x+k,r*s+11,3,s-11)}}),
 valasz:()=>minta(1,.5,768,(g,w,h)=>{g.fillStyle='#d6ccbf';g.fillRect(0,0,w,h);const s=h/2,b=w/2;for(let r=0;r<2;r++)for(let i=-1;i<3;i++){const x=i*b+(r?b/2:0)+1;g.fillStyle=arny(24,56,64);g.fillRect(x,r*s+8,b-3,s-8);g.fillStyle='#00000016';for(let k=8;k<b-6;k+=11)g.fillRect(x+k,r*s+8,3,s-8)}}),
 beton:()=>minta(2,2,512,(g,w,h)=>{g.fillStyle='#b4b2ad';g.fillRect(0,0,w,h);zaj(g,w,h,2600,'#00000012',3);zaj(g,w,h,1800,'#ffffff22',3)}),
 kavics:()=>minta(1,1,512,(g,w,h)=>{g.fillStyle='#a99c86';g.fillRect(0,0,w,h);for(let i=0;i<1500;i++){g.fillStyle=arny(36,16,62,26);g.beginPath();g.ellipse(vel()*w,vel()*h,3+vel()*6,3+vel()*4,vel()*3,0,7);g.fill()}}),
 eps:()=>minta(1,.5,512,(g,w,h)=>{g.fillStyle='#a9adb1';g.fillRect(0,0,w,h);zaj(g,w,h,2500,'#ffffff30',2);zaj(g,w,h,2500,'#0000001c',2);g.strokeStyle='#7f8387';g.lineWidth=2;g.strokeRect(0,0,w,h)}),
 xps:()=>minta(1.25,.6,512,(g,w,h)=>{g.fillStyle='#8fb7c9';g.fillRect(0,0,w,h);g.strokeStyle='#6b95a8';g.lineWidth=2;g.strokeRect(0,0,w,h)}),
 ko:()=>minta(1.2,.8,768,(g,w,h)=>{g.fillStyle='#6f675b';g.fillRect(0,0,w,h);const sor=12,s=h/sor;for(let r=0;r<sor;r++){let x=-20*(r%2);while(x<w){const b=50+vel()*110,v=Math.min(b,w-x);g.fillStyle=arny(36,17,63,22);g.fillRect(x+1.5,r*s+1.5,v-3,s-3);g.fillStyle='#ffffff20';g.fillRect(x+1.5,r*s+1.5,v-3,3);x+=b}}}),
 cserep:()=>minta(.6,.64,512,(g,w,h)=>{const s=h/2,b=w/2;for(let r=0;r<2;r++)for(let i=0;i<2;i++){const l=arny(220,5,35,4),x=i*b+(r?b/2:0);for(const X of[x,x-w]){g.fillStyle=l;g.fillRect(X,r*s,b,s);g.fillStyle='#00000055';g.fillRect(X,r*s,4,s);g.fillStyle='#ffffff18';g.fillRect(X+4,r*s,b-4,10);g.fillStyle='#00000080';g.fillRect(X,(r+1)*s-12,b,12)}}}),
 fa:()=>minta(1,.5,512,(g,w,h)=>{g.fillStyle='#d6ae72';g.fillRect(0,0,w,h);for(let i=0;i<90;i++){g.fillStyle=arny(33,50,58,22)+'';g.globalAlpha=.35;g.fillRect(0,vel()*h,w,1+vel()*2)}g.globalAlpha=1}),
 lamberia:()=>minta(1,1,512,(g,w,h)=>{const b=w/10;for(let i=0;i<10;i++){g.fillStyle=arny(31,56,58,8);g.fillRect(i*b,0,b,h);g.fillStyle='#4a2c10';g.fillRect(i*b,0,3,h)}}),
 kerlap:()=>minta(1.2,1.2,512,(g,w,h)=>{g.fillStyle='#b9b4ab';g.fillRect(0,0,w,h);for(let i=0;i<4;i++){g.fillStyle=arny(38,10,84,3);g.fillRect((i%2)*w/2+2,(i>>1)*h/2+2,w/2-4,h/2-4)}}),
 laminalt:()=>minta(2.4,.8,1024,(g,w,h)=>{const s=h/4;for(let r=0;r<4;r++){const e=[0,.4,.7,.2][r]*w;for(let i=-1;i<2;i++){g.fillStyle=arny(33,38,64,9);g.fillRect(e+i*w,r*s,w,s);g.fillStyle='#6b4d2b';g.fillRect(e+i*w,r*s,2,s)}for(let k=0;k<30;k++){g.fillStyle='#6b4d2b18';g.fillRect(0,r*s+vel()*s,w,1.5)}g.fillStyle='#6b4d2b';g.fillRect(0,r*s,w,2)}}),
 terko:()=>minta(.8,.8,512,(g,w,h)=>{g.fillStyle='#56565a';g.fillRect(0,0,w,h);const s=h/4,b=w/2;for(let r=0;r<4;r++)for(let i=-1;i<3;i++){g.fillStyle=arny(240,2,45,14);g.fillRect(i*b+(r%2)*b/2+2,r*s+2,b-4,s-4)}}),
 fold:()=>minta(2,2,512,(g,w,h)=>{g.fillStyle='#8a7663';g.fillRect(0,0,w,h);zaj(g,w,h,4000,'#5c4b3a44',4);zaj(g,w,h,3000,'#c0ab9255',3)}),
 zuzott:()=>minta(1,1,512,(g,w,h)=>{g.fillStyle='#a39a90';g.fillRect(0,0,w,h);for(let i=0;i<2200;i++){g.fillStyle=arny(30,14,82,16);g.beginPath();g.ellipse(vel()*w,vel()*h,4+vel()*6,3+vel()*4,vel()*3,0,7);g.fill()}}),
 fu:()=>minta(3,3,512,(g,w,h)=>{g.fillStyle='#7f9a5c';g.fillRect(0,0,w,h);zaj(g,w,h,5000,'#5e7a3e55',3);zaj(g,w,h,4000,'#a7bd7f55',3)}),
};
