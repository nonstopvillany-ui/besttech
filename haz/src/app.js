const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const beall={...ALAP,vagas:700};
const vaszon=$('#vaszon'),R=new T3.WebGLRenderer({canvas:vaszon,antialias:true}),jel=new T3.Scene(),kam=new T3.PerspectiveCamera(48,1,.05,300),ve=new T3.OrbitControls(kam,vaszon);
jel.background=new T3.Color('#dfe7ee');R.shadowMap.enabled=true;R.shadowMap.type=2;ve.maxPolarAngle=3;ve.minDistance=1;ve.maxDistance=90;
jel.add(new T3.HemisphereLight('#ffffff','#d4cec4',2.35));
const nap=new T3.DirectionalLight('#fffaf2',1.9);nap.position.set(-14,24,18);nap.castShadow=true;nap.shadow.mapSize.set(2048,2048);Object.assign(nap.shadow.camera,{left:-20,right:20,top:18,bottom:-18,near:1,far:70});nap.shadow.bias=-.0006;nap.shadow.normalBias=.03;jel.add(nap);
const mat=(o)=>new T3.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,...o}),mx=k=>mat({map:TX[k]()});
const M={tegla:mx('tegla'),valasz:mx('valasz'),beton:mx('beton'),kavics:mx('kavics'),eps:mx('eps'),xps:mx('xps'),ko:mx('ko'),cserep:mx('cserep'),fa:mx('fa'),lamberia:mx('lamberia'),kerlap:mx('kerlap'),laminalt:mx('laminalt'),terko:mx('terko'),fu:mx('fu'),
 feher:mat({color:'#fbfaf7',emissive:'#fbfaf7',emissiveIntensity:.24}),vakolat:mat({color:'#fbfaf6',emissive:'#ffffff',emissiveIntensity:.06}),esztrich:mat({color:'#a7a39b'}),keret:mat({color:'#fbfbfa'}),ajto:mat({color:'#f3eee5',emissive:'#f3eee5',emissiveIntensity:.15}),szurke:mat({color:'#6d7175'}),zold:mat({color:'#5f7f45'}),folia:mat({color:'#7d8a96'}),kilincs:mat({color:'#777'}),
 uveg:new T3.MeshLambertMaterial({color:'#a9cbe0',transparent:true,opacity:.32,depthWrite:false})};
const jelol=mat({color:'#1f49d6',emissive:'#1f49d6',emissiveIntensity:.35}),elm=new T3.LineBasicMaterial({color:'#4b443b',transparent:true,opacity:.55});

// ---- rétegek az építés sorrendjében
const RETEG=[['alap','Sávalapok','1. Alapozás'],['labazat','Lábazati fal az alapon','1. Alapozás'],['kavics','Kavicságyazat','2. Aljzat'],['lemez','Vasbeton aljzatlemez','2. Aljzat'],['fal','Teherhordó falak, pillérek','3. Falazás'],['fodem','Koszorú és vasbeton födém','4. Födém'],['fa','Szelemenek, szarufák','5. Tetőszerkezet'],['lec','Tetőfólia és lécezés','6. Tetőfedés'],['cserep','Cserép','6. Tetőfedés'],['eresz','Eresz, lambéria, csatorna','6. Tetőfedés'],['valasz','Válaszfalak','7. Válaszfalak'],['nyil','Ablakok, külső ajtók','8. Nyílászárók'],['szig','Hőszigetelés','9. Homlokzat'],['homl','Vakolat, kőburkolat','9. Homlokzat'],['aljzat','Padlószigetelés, esztrich','10. Belső munkák'],['bvak','Belső vakolat, mennyezet','10. Belső munkák'],['burk','Padlóburkolat','10. Belső munkák'],['bajto','Belső ajtók','10. Belső munkák'],['terasz','Terasz, lépcsők','11. Kert'],['terep','Telek, járda','11. Kert']];
const SZAKASZ=[...new Set(RETEG.map(r=>r[2]))];
const lat=Object.fromEntries(RETEG.map(r=>[r[0],true])),csop={};let elemek=[],rejtett=new Set,kijelolt=null,szakasz=SZAKASZ.length-1;
const MERET=[['alap','Alapozás'],['fal','Falak kívülről'],['nyil','Ablakok, ajtók'],['szoba','Helyiségek'],['mag','Magasságok'],['teto','Tető']];
const merLat=Object.fromEntries(MERET.map(m=>[m[0],false])),merCsop={};
RETEG.forEach(r=>jel.add(csop[r[0]]=new T3.Group));MERET.forEach(m=>jel.add(merCsop[m[0]]=new T3.Group));

function elem(reteg,nev,info,anyag,t,q=[],arnyek=true){if(!t.p.length)return;const g=new T3.BufferGeometry;g.setAttribute('position',new T3.Float32(t.p,3));g.setAttribute('normal',new T3.Float32(t.n,3));g.setAttribute('uv',new T3.Float32(t.u,2));
 const m=new T3.Mesh(g,M[anyag]);m.castShadow=m.receiveShadow=arnyek&&anyag!=='uveg';const o={reteg,nev,info,q,m,anyag:M[anyag],id:reteg+'|'+nev+'|'+elemek.length};
 if(t.e.length){const l=new T3.BufferGeometry;l.setAttribute('position',new T3.Float32(t.e,3));m.add(new T3.LineSegments(l,elm))}
 g.computeBoundingBox();csop[reteg].add(m);elemek.push(o);return o}
const cm=v=>v>=100?me(v):(Math.round(v*10)/10).toLocaleString('hu-HU')+' cm',mm2=v=>v.toLocaleString('hu-HU',{minimumFractionDigits:2,maximumFractionDigits:2})+' m²',me=v=>(v/100).toLocaleString('hu-HU',{minimumFractionDigits:2,maximumFractionDigits:2})+' m';
const db=(...a)=>new Test().doboz(...a);
const M2='m²',M3='m³',FM='m',DB='db',Q=(t,e,m,f=1)=>[t,e,m,f],kob=(x0,y0,z0,x1,y1,z1)=>(x1-x0)*(y1-y0)*(z1-z0)/1e6,lap2=q=>(q[2]-q[0])*(q[3]-q[1])/1e4,HAZM2=HAZ.reduce((s,h)=>s+lap2(h),0);
let TE;
function epites(){
 for(const g of Object.values(csop)){[...g.children].forEach(m=>{m.geometry.dispose();m.children.forEach(c=>c.geometry.dispose());g.remove(m)})}elemek=[];kijelolt=null;osszes=false;$('#alkatresz').hidden=true;
 TE=tetoAdat(beall.fok,beall.eresz);const S=SZ,plaf=Math.min(S.fodem,TE.ereszAlja);
 // alapozás
 for(const s of SAVOK)elem('alap',s[4],`${me(Math.max(s[2]-s[0],s[3]-s[1]))} hosszú rajzolt szakasz, 50 cm széles, 80 cm magas vasbeton. Alja −1,45 m.`,'beton',db(s[0],s[1],S.alapAlja,s[2],s[3],S.savTeteje),[Q('Beton',M3,kob(s[0],s[1],S.alapAlja,s[2],s[3],S.savTeteje))]);
 for(const p of PILLEREK)elem('alap',p[4]+' alapja','50 × 50 cm, becsült méret, a tervből hiányzik.','beton',db(p[0]-12.5,p[1]-12.5,S.alapAlja,p[2]+12.5,p[3]+12.5,S.kulso),[Q('Beton',M3,.25*(S.kulso-S.alapAlja)/100)]);
 LABAK.forEach((l,i)=>elem('labazat','Lábazati fal '+(i+1),'30 cm széles, 25 cm magas beton a sávalap és az aljzatlemez között.','beton',db(l[0],l[1],S.savTeteje,l[2],l[3],S.lemezAlja),[Q('Beton',M3,kob(l[0],l[1],S.savTeteje,l[2],l[3],S.lemezAlja))]));
 HAZ.forEach((h,i)=>{elem('kavics','Kavicságyazat '+(i+1),'25 cm tömörített kavics az aljzatlemez alatt.','kavics',db(h[0]+(i===1?0:28),h[1]+28,S.savTeteje+.5,h[2]-(i===2?28:i===0?0:0),h[3]-28,S.lemezAlja-.5),i?[]:[Q('Kavics a lábazati falak között',M3,(HAZM2-LABAK.reduce((s,l)=>s+lap2(l),0))*.25)])});
 const lem=new Test;HAZ.forEach(h=>lem.doboz(h[0],h[1],S.lemezAlja,h[2],h[3],S.lemez,false));korvonal(lem,S.lemezAlja,S.lemez);elem('lemez','Vasbeton aljzatlemez','15 cm vastag, alsó acélháló Ø8/15/15.','beton',lem,[Q('Lemez felülete',M2,HAZM2),Q('Beton',M3,HAZM2*.15)]);
 // falak
 for(const w of FALAK){const v=w.b1-w.b0,ho=w.a1-w.a0;const t=new Test;lyukas(t,w,w.a0,w.a1,w.b0,w.b1,S.lemez,w.v?S.fodemAlja:S.teglaTeteje,w.ny);
  elem(w.v?'valasz':'fal',w.n,`${me(ho)} hosszú, ${cm(v)} vastag ${v===30?'vázkerámia (Porotherm 30 N+F vagy azonos)':v===20?'teherhordó belső fal':'válaszfal'}.`,w.v?'valasz':'tegla',t,falq(w,v));
  if(!w.v)elem('fodem','Koszorú: '+w.n,`${v} × 25 cm vasbeton koszorú, a födémmel egybeöntve.`,'beton',fd(new Test,w,w.a0,w.a1,w.b0,w.b1,S.teglaTeteje,S.fodemAlja,true),[Q('Koszorú hossza',FM,ho/100),Q('Koszorú betonja a födém alatt',M3,ho*v*(S.fodemAlja-S.teglaTeteje)/1e6)]);
  // belső vakolat
  const bv=new Test,ol=w.kul?[w.kul<0?1:0]:[0,1];for(const s of ol){const f=s?w.b1:w.b0;lyukas(bv,w,w.a0,w.a1,s?f:f-1,s?f+1:f,0,S.fodemAlja,w.ny)}bv.e=[];
  if(!w.kul||w.veg==='a')fd(bv,w,w.a0-1,w.a0,w.b0-(w.kul?0:1),w.b1+(w.kul?0:1),0,S.fodemAlja);if(!w.kul||w.veg==='b')fd(bv,w,w.a1,w.a1+1,w.b0-(w.kul?0:1),w.b1+(w.kul?0:1),0,S.fodemAlja);
  for(const o of w.ny){const z0=Math.max(0,o[2]);fd(bv,w,o[0],o[0]+1,w.b0,w.b1,z0,o[3]);fd(bv,w,o[1]-1,o[1],w.b0,w.b1,z0,o[3]);fd(bv,w,o[0],o[1],w.b0,w.b1,o[3]-1,o[3]);if(o[2]>0)fd(bv,w,o[0],o[1],w.b0,w.b1,o[2],o[2]+1.5)}
  elem('bvak','Belső vakolat: '+w.n,'1 cm vakolat, glettelés, festés.','feher',bv,[Q('Vakolt falfelület',M2,ol.length*netto(w.a0,w.a1,0,S.fodemAlja,w.ny))]);
  for(const o of w.ny)nyilas(w,o)}
 for(const p of PILLEREK){elem('fal',p[4],'25 × 25 cm-es pillér, a tetőt tartja.','beton',db(p[0],p[1],S.kulso,p[2],p[3],S.fodem),[Q('Pillér',DB,1),Q('Pillérek betonja',M3,kob(p[0],p[1],S.kulso,p[2],p[3],S.fodem),0)]);elem('homl',p[4]+' kőburkolata','5 cm kőburkolat körben.','ko',db(p[0]-5,p[1]-5,p[1]>900?S.kulso:0,p[2]+5,p[3]+5,plaf-.5),[Q('Kőburkolat',M2,1.4*(plaf-(p[1]>900?S.kulso:0))/100)])}
 const fo=new Test;HAZ.forEach(h=>fo.doboz(h[0],h[1],S.fodemAlja,h[2],h[3],S.fodem,false));korvonal(fo,S.fodemAlja,S.fodem);elem('fodem','Vasbeton födém','15 cm vastag monolit vasbeton, alsó acélháló Ø8/15/15. Teteje +3,00 m.','beton',fo,[Q('Födém felülete',M2,HAZM2),Q('Födém betonja',M3,HAZM2*.15)]);
 const me2=new Test;SZOBAK.forEach(s=>s[4].forEach(q=>me2.doboz(q[0],q[1],S.fodemAlja-1,q[2],q[3],S.fodemAlja,false)));elem('bvak','Mennyezet','Glettelt, festett födém. Belmagasság a terv szerint 2,85 m.','feher',me2,[Q('Mennyezet',M2,SZOBAK.reduce((s,z)=>s+z[4].reduce((u,q)=>u+lap2(q),0),0))]);
 // padló
 for(const s of SZOBAK){const mt=s[4].reduce((u,q)=>u+lap2(q),0),a=new Test,b=new Test,c=new Test;s[4].forEach(q=>{a.doboz(q[0],q[1],-25,q[2],q[3],-9);b.doboz(q[0],q[1],-9,q[2],q[3],-2);c.doboz(q[0],q[1],-2,q[2],q[3],0)});
  elem('aljzat',s[1]+' padlószigetelés','16 cm lépésálló hőszigetelés.','eps',a,[Q('Padlószigetelés, 16 cm',M2,mt)]);elem('aljzat',s[1]+' esztrich','7 cm vasalt esztrich.','esztrich',b,[Q('Esztrich, 7 cm',M2,mt),Q('Esztrich',M3,mt*.07)]);elem('burk',`${s[0]} ${s[1]}`,`${s[3]==='k'?'Kerámia':'Laminált padló'}, ${mm2(s[2])} a terv szerint.`,s[3]==='k'?'kerlap':'laminalt',c,[Q('Összes helyiség a terv szerint',M2,s[2]),Q(s[3]==='k'?'Ebből kerámia':'Ebből laminált padló',M2,s[2],0)])}
 const ks=new Test,ks2=new Test;for(const w of FALAK)for(const o of w.ny)if(o[2]<=0){fd(ks2,w,o[0],o[1],w.b0,w.b1,-25,-2);fd(ks,w,o[0],o[1],w.b0,w.b1,-2,0)}elem('aljzat','Küszöbök alatti aljzat','','esztrich',ks2);elem('burk','Küszöbök','Burkolat a nyílásokban.','kerlap',ks);
 homlokzat(plaf);teto();kulter();latszik();meretek();rajz()}
function falq(w,v){const S=SZ,z1=w.v?S.fodemAlja:S.teglaTeteje,n=netto(w.a0,w.a1,S.lemez,z1,w.ny),h=(w.a1-w.a0)/100,c=w.v?'Válaszfal':'Főfal';
 return[Q(c+' felülete, nyílások nélkül',M2,n),Q(c+' hossza',FM,h),Q('Falazat térfogata',M3,n*v/100),Q('Felület a nyílásokkal együtt',M2,h*(z1-S.lemez)/100,0),...(w.v?[]:[Q(`Ebből ${v} cm-es fal`,M2,n,0)])]}
function korvonal(t,z0,z1){const P=[[0,245],[775,245],[775,0],[2280,0],[2280,795],[805,795],[805,975],[0,975]];P.forEach((p,i)=>{const q=P[(i+1)%8];t.el(V(...p,z0),V(...q,z0));t.el(V(...p,z1),V(...q,z1));t.el(V(...p,z0),V(...p,z1))})}
function nyilas(w,o){const [u0,u1,p,f,tip,nev,pant,ir]=o,sz=u1-u0,z0=Math.max(p,0),k=new Test,g=new Test;
 if(tip==='ajto'){fd(k,w,u0,u0+4,w.b0-2,w.b1+2,0,f,true);fd(k,w,u1-4,u1,w.b0-2,w.b1+2,0,f,true);fd(k,w,u0,u1,w.b0-2,w.b1+2,f-4,f,true);
  const h=pant==='a'?u0+4:u1-8,v=ir<0?[w.b0-2-(sz-8),w.b0-2]:[w.b1+2,w.b1+2+sz-8];fd(k,w,h,h+4,v[0],v[1],1,f-5,true);const aj=elem('bajto',nev,`${sz} × ${f} cm falnyílás. Nyitva ábrázolva.`,'ajto',k,[Q('Belső ajtók száma',DB,1),Q('Falnyílások felülete',M2,sz*f/1e4),Q(`${sz} × ${f} cm`,DB,1,0)]);
  const kl=new Test,vk=ir<0?v[0]+8:v[1]-8;fd(kl,w,h-5,h+9,vk-1,vk+1,103,105);elem('bajto',nev+' kilincse','','kilincs',kl).fo=aj;return}
 const n=sz>=280?3:sz>=140?2:1,v0=w.kul<0?w.b0:w.b1-8,v1=v0+8,H=f;let oszt=[...Array(n+1)].map((_,i)=>u0+sz*i/n);if(tip==='bejarat')oszt=[u0,u0+48,u1];
 for(let i=0;i<oszt.length-1;i++){const a=oszt[i],b=oszt[i+1],s=tip==='kulsoajto'||tip==='bejarat'?9:7;fd(k,w,a,a+s,v0,v1,z0,H,true);fd(k,w,b-s,b,v0,v1,z0,H,true);fd(k,w,a+s,b-s,v0,v1,z0,z0+s,true);fd(k,w,a+s,b-s,v0,v1,H-s,H,true);fd(g,w,a+s,b-s,v0+3,v0+5,z0+s,H-s)}
 const inf=`${sz} × ${f-p} cm falnyílás, ${p?`parapet ${p} cm`:'padlótól indul'}. Fehér műanyag.`;const ab=elem('nyil',nev,inf,'keret',k,[Q('Nyílászárók száma',DB,1),Q('Falnyílások felülete',M2,sz*(f-p)/1e4),Q(`${tip==='bejarat'?'Bejárati ajtó':tip==='kulsoajto'?'Kültéri ajtó':p?'Ablak':'Teraszajtó, padlóig érő ablak'} ${sz} × ${f-p} cm`,DB,1,0)]);ab.uveg=elem('nyil',nev+' üvege',inf,'uveg',g,[],false);ab.uveg.fo=ab;
}
// homlokzati felületek: fal sorszáma, hossz, külső sík, kő-e
function homlokzat(plaf){const S=SZ,F=[[0,755,2300,0,-1,[[754,2301,0]]],[1,0,795,2280,1,[[-21,816,0]]],[2,825,2300,795,1,[[825,1655,1],[1655,2301,0]]],[3,795,995,805,1,[[795,996,1]]],[4,-20,805,975,1,[[-21,825,0]]],[5,245,975,0,-1,[[225,996,0]]],[6,-20,755,245,-1,[[-21,755,1]]],[7,0,245,775,-1,[[-20,245,1]]]];
 for(const [i,a0,a1,sik,ir,darab] of F){const w=FALAK[i],e=(x,y)=>ir<0?[sik-y,sik-x]:[sik+x,sik+y],[b0,b1]=e(0,20),[c0,c1]=e(20,21);
  elem('szig','Hőszigetelés: '+w.n,'20 cm EPS 80 hőszigetelés.','eps',lyukas(new Test,w,a0,a1,b0,b1,0,S.fodem,w.ny),[Q('Homlokzati szigetelés, 20 cm EPS',M2,netto(a0,a1,0,S.fodem,w.ny))]);elem('szig','Lábazati szigetelés: '+w.n,'XPS lábazati hőszigetelés.','xps',fd(new Test,w,a0,a1,b0,b1,S.savTeteje,0,true),[Q('Lábazati szigetelés, XPS',M2,(a1-a0)*-S.savTeteje/1e4)]);
  for(const [p,q,ko] of darab){const P=p,Q_=q;const t=new Test;lyukas(t,w,P,Q_,c0,c1,0,S.fodem,w.ny);for(const o of w.ny)if(o[0]>=p&&o[1]<=q){const z=Math.max(0,o[2]);fd(t,w,o[0],o[0]+1,Math.min(b0,c0),Math.max(b1,c1),z,o[3]);fd(t,w,o[1]-1,o[1],Math.min(b0,c0),Math.max(b1,c1),z,o[3]);fd(t,w,o[0],o[1],Math.min(b0,c0),Math.max(b1,c1),o[3]-1,o[3])}
   elem('homl',(ko?'Kőburkolat: ':'Vakolat: ')+w.n,ko?'Ragasztott kőburkolat, vágott felület, szürkés bézs.':'Fehér vakolat (W1210 Shadow White).',ko?'ko':'vakolat',t,[Q(ko?'Kőburkolat':'Homlokzati vakolat',M2,netto(P,Q_,0,plaf,w.ny))]);elem('homl','Lábazat: '+w.n+(ko?' (kő)':''),'Kőburkolatos lábazat, 36 cm magas.','ko',fd(new Test,w,P,Q_,c0,c1,S.kulso,0,true),[Q('Lábazat burkolata',M2,(Q_-P)*-S.kulso/1e4)])}
  const pk=new Test;let pf=0;for(const o of w.ny)if(o[2]>0){pf+=(o[1]-o[0]+6)/100;const[x,y]=e(0,25);fd(pk,w,o[0]-3,o[1]+3,x,y,o[2]-3,o[2],true)}elem('homl','Ablakpárkány: '+w.n,'Bézs kőpárkány.','ko',pk,[Q('Ablakpárkány',FM,pf)])}}
function teto(){const {z,e,T}=TE,cos=1/Math.hypot(1,T),SB=15/cos,ZG=300,f=(p,d)=>[p[0],p[1],d];
 const G15=f=>[Q('15 × 15 cm-es gerenda',FM,f),Q('Faanyag',M3,f*.0225)],G7=(f,n)=>[Q('7,5 × 15 cm-es gerenda, szarufa',FM,f),Q('Faanyag',M3,f*.01125),...(n?[Q('Szarufák száma',DB,n,0)]:[])],sz=(n,...a)=>elem('fa',n,`15 × 15 cm-es fagerenda, ${me(Math.max(a[3]-a[0],a[4]-a[1]))} hosszú.`,'fa',db(...a),G15(Math.max(a[3]-a[0],a[4]-a[1])/100));
 sz('Talpszelemen, kert felől',10,10,ZG,2270,25,315);sz('Talpszelemen, bal vég',10,25,ZG,25,950,315);sz('Talpszelemen, utca felől bal',10,950,ZG,1675,965,315);sz('Talpszelemen, bejárat jobb széle',1660,785,ZG,1675,950,315);sz('Talpszelemen, utca felől jobb',805,770,ZG,2255,785,315);sz('Talpszelemen, jobb vég',2255,25,ZG,2270,785,315);sz('Gerenda a terasz falán',25,250,ZG,790,265,315);sz('Gerenda a terasz oldalfalán',790,25,ZG,805,265,315);
 const faf=new Test;let ff=0;for(let x=100;x<780;x+=90){faf.doboz(x,25,ZG,x+7.5,250,315);ff+=2.25}for(let x=895;x<1655;x+=90){faf.doboz(x,785,ZG,x+7.5,950,315);ff+=1.65}elem('fa','Teraszok fafödéme','7,5 × 15 cm-es gerendák kb. 90 cm-enként.','fa',faf,G7(ff));
 const gt=k=>z(k)-10-SB+4;for(const [n,p,q,r] of [['Taréjszelemen, magasabb tető',TE.a,TE.b,TE.rA],['Taréjszelemen, alacsonyabb tető',TE.c,TE.d,TE.rB]]){elem('fa',n,`15 × 15 cm, a két pillér között ${me(q[0]-p[0])}.`,'fa',new Test().gerenda([p[0]-7,p[1],gt(r)],[q[0]+7,q[1],gt(r)],15,15),G15((q[0]-p[0]+14)/100));for(const o of[p,q])elem('fa',n+' pillére','15 × 15 cm-es faoszlop.','fa',db(o[0]-7.5,o[1]-7.5,315,o[0]+7.5,o[1]+7.5,gt(r)-15),G15((gt(r)-330)/100))}
 for(const [x,y0,y1] of[[TE.a[0],265,950],[TE.b[0],25,770],[TE.c[0],25,770],[TE.d[0],25,770]])elem('fa','Teherelosztó gerenda','15 × 15 cm a pillér alatt.','fa',db(x-7.5,y0,ZG,x+7.5,y1,315),G15((y1-y0)/100));
 // szarufák
 for(const [nev,P,D,ir] of TE.lapok){const t=new Test,t2=new Test,u=P.map(p=>ir==='H'?p[0]:p[1]),mi=Math.min(...u),ma=Math.max(...u),kp=ir==='H'?TE.a[0]:(mi+ma)/2;let n=0;
  for(let k=kp-Math.floor((kp-mi)/90)*90;k<ma;k+=90){const m=metsz(P,ir==='H'?'x':'y',k);for(let i=0;i+1<m.length;i+=2){if(m[i+1]-m[i]<25)continue;const q=s=>ir==='H'?[k,s]:[s,k],A=q(m[i]),B=q(m[i+1]);t.gerenda([...A,z(D(...A))-10],[...B,z(D(...B))-10],7.5,SB);n++}}
  elem('fa','Szarufák: '+nev.toLowerCase(),`${n} db, 7,5 × 15 cm, kb. 90 cm-enként.`,'fa',t,G7(t.fm,n));
  // fólia + lécek
  t2.hasab(P.map(p=>V(p[0],p[1],z(D(...p))-9.8)),P.map(p=>V(p[0],p[1],z(D(...p))-9)));elem('lec','Tetőfólia: '+nev.toLowerCase(),'Páraáteresztő alátétfólia.','folia',t2,[Q('Tetőfólia',M2,ter(P)/1e4/cos)]);
  const l=new Test,dm=Math.max(...P.map(p=>D(...p))),lep=32*cos;for(let d=6;d<dm-3;d+=lep){let k;const i0=P[0],iv=ir==='H'?(D(0,0)===0-TE.Y0?TE.Y0+d:(nev.includes('jobb')?TE.Y1:TE.Y2)-d):(nev.startsWith('Bal')?TE.X0+d:(nev.startsWith('Jobb')?TE.X2:TE.X1)-d);const m=metsz(P,ir==='H'?'y':'x',iv);for(let i=0;i+1<m.length;i+=2){if(m[i+1]-m[i]<8)continue;const q=s=>ir==='H'?[s,iv]:[iv,s];l.gerenda([...q(m[i]),z(d)-4.5],[...q(m[i+1]),z(d)-4.5],5,4,false)}}
  elem('lec','Lécezés: '+nev.toLowerCase(),'3 × 5 cm-es cseréplécek, kb. 32 cm-enként.','fa',l,[Q('Cserépléc',FM,l.fm)]);
  elem('cserep',nev,`Antracit betoncserép, ${mm2(ter(P)/1e4/cos)} ferde felület.`,'cserep',new Test().hasab(P.map(p=>V(p[0],p[1],z(D(...p))-4)),P.map(p=>V(p[0],p[1],z(D(...p))))),[Q('Összes cserépfelület',M2,ter(P)/1e4/cos)])}
 const el=(a,b)=>new Test().gerenda(a,b,7.5,17),E0=z(0)-10,ga=z(TE.rA)-10,gb=z(TE.rB)-10;for(const [n,a,b,r] of[['Élszarufa',TE.A,TE.a,ga],['Élszarufa',TE.F,TE.a,ga],['Élszarufa',TE.E,TE.b,ga],['Élszarufa',TE.B,TE.d,gb],['Élszarufa',TE.C,TE.d,gb],['Vápaszarufa',TE.D,TE.c,gb]])elem('fa',n,'7,5 × 15 cm.','fa',...(t=>[t,G7(t.fm)])(el(f(a,E0),f(b,r))));elem('fa','Rövid élszarufa','A két gerinc között.','fa',...(t=>[t,G7(t.fm)])(el(f(TE.c,gb),f(TE.b,ga))));
 const fg=new Test;let fn=0;for(const [p,q,y,r] of[[TE.a,TE.b,TE.yA,TE.rA],[TE.c,TE.d,TE.yB,TE.rB]])for(let x=p[0]+8;x<q[0];x+=90)for(const s of[-6.5,4])fn++,fg.doboz(x+s,y-85.5,z(r-85.5)-10-SB,x+s+2.5,y+85.5,z(r-85.5)-SB+5);elem('fa','Fogópárok','2 × 2/15 deszka, 171 cm hosszú.','fa',fg,[Q('Fogópár deszka, 2 × 15 cm',FM,fn*1.71,0)]);
 const kup=new Test;for(const [a,b,p,q] of[[TE.a,TE.b,TE.rA,TE.rA],[TE.c,TE.d,TE.rB,TE.rB],[TE.A,TE.a,0,TE.rA],[TE.F,TE.a,0,TE.rA],[TE.E,TE.b,0,TE.rA],[TE.B,TE.d,0,TE.rB],[TE.C,TE.d,0,TE.rB],[TE.c,TE.b,TE.rB,TE.rA]])kup.gerenda([...a,z(p)+5],[...b,z(q)+5],20,9);elem('cserep','Kúpcserepek','A gerincen és az éleken.','szurke',kup,[Q('Gerinc és él kúpcserepezése',FM,kup.fm)]);
 // eresz
 const zS=TE.ereszAlja,l=new Test,X=TE;let lm=0;[[X.X0,X.Y0,X.X2,-21],[X.X0,-21,754,224],[X.X0,224,-21,X.Y2],[-21,996,X.X1,X.Y2],[826,816,X.X1,996],[X.X1,816,X.X2,X.Y1],[2301,-21,X.X2,816]].forEach(q=>{lm+=lap2(q);l.doboz(q[0],q[1],zS,q[2],q[3],zS+2.4,false)});elem('eresz','Lambéria az eresz alján','Fenyő lambéria, világos tölgy pácolt. Alja '+me(zS)+' magasan.','lamberia',l,[Q('Lambéria, a fedett teraszokkal',M2,lm)]);
 const PE=[X.A,X.B,X.C,X.D,X.E,X.F],dz=new Test,cs=new Test;let ke=0;PE.forEach((p,i)=>{const q=PE[(i+1)%6];ke+=Math.hypot(q[0]-p[0],q[1]-p[1])/100;const x0=Math.min(p[0],q[0]),x1=Math.max(p[0],q[0]),y0=Math.min(p[1],q[1]),y1=Math.max(p[1],q[1]),ki=[[0,-1],[1,0],[0,1],[1,0],[0,1],[-1,0]][i];dz.doboz(x0-1.2,y0-1.2,zS,x1+1.2,y1+1.2,X.zE-4);
  const a=ki[0]?[ki[0]>0?x1+1.3:x0-14.3,y0-14]:[x0-14,ki[1]>0?y1+1.3:y0-14.3],b=ki[0]?[a[0]+13,y1+(i===3?1:14)]:[x1+14,a[1]+13];cs.doboz(a[0],a[1],X.zE-17,b[0],b[1],X.zE-6)});elem('eresz','Homlokdeszka','Körben az eresz szélén.','lamberia',dz,[Q('Homlokdeszka',FM,ke)]);elem('eresz','Ereszcsatorna','Szürke alumínium függőeresz.','szurke',cs,[Q('Ereszcsatorna',FM,ke)]);
 const lf=new Test;for(const [x,y] of[[790,-26],[2255,-26],[-26,255],[-26,950],[815,1001],[1980,821],[2306,770]])lf.doboz(x-5,y-5,-30,x+5,y+5,zS);elem('eresz','Lefolyócsövek','7 db, a terv szerinti helyeken.','szurke',lf,[Q('Lefolyócső',DB,7)])}
const ter=P=>Math.abs(P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1]},0))/2;
function kulter(){const K=SZ.kulso,e=(n,i,m,t)=>elem('terasz',n,i,m,t,[Q(/lépcső/.test(n)?'Lépcsők térkő felülete':'Teraszok térkő felülete',M2,t.m2)]);
 e('Nagy terasz','Térkő burkolat, a terven 31,03 m².','terko',new Test().doboz(-60,-171,K,754,224,0,false).doboz(754,-171,K,1447,-21,0,false));e('Nagy terasz lépcsője','40 cm mély.','terko',new Test().doboz(-100,-181,K,-60,224,-18));
 e('Konyhaterasz és bejárati előtér','Térkő burkolat, a terven 13,11 + 9,09 m².','terko',new Test().doboz(826,816,K,1261,1140,0,false).doboz(1261,816,K,1684,1055,0,false).doboz(1684,816,K,1715,937,0,false));
 e('Konyhaterasz lépcsője','40 cm mély.','terko',new Test().doboz(786,997,K,826,1180,-18).doboz(826,1140,K,1235,1180,-18));e('Bejárati lépcső','Három fellépés, 12 cm-esek.','terko',new Test().doboz(1261,1055,K,1684,1095,-12).doboz(1261,1095,K,1684,1135,-24));e('Oldalsó lépcső','','terko',new Test().doboz(1715,816,K,1755,937,-12).doboz(1755,816,K,1795,937,-24));
 const g=new Test,T=TELEK;[[T[0],T[1],T[2],-21],[T[0],-21,-21,996],[-21,-21,754,224],[T[0],996,T[2],T[3]],[826,816,T[2],996],[2301,-21,T[2],816]].forEach(q=>g.doboz(q[0],q[1],K-4,q[2],q[3],K-1.5,false));elem('terep','Telek','A telek mérete a kitűzési terv alapján, egyszerűsítve.','fu',g,[Q('Kert, a járda alatti résszel együtt',M2,g.m2)]);
 const jd=new Test().doboz(741,1180,K-1.4,2177,1265,K,false).doboz(1235,1135,K-1.4,2177,1180,K,false).doboz(1795,816,K-1.4,2177,1135,K,false).doboz(1684,937,K-1.4,1795,1135,K,false).doboz(1333,1265,K-1.4,1578,1496,K,false).doboz(2177,816,K-1.4,2660,1496,K,false);elem('terep','Járda és autóbeálló','Térkő.','terko',jd,[Q('Járda és autóbeálló térköve',M2,jd.m2)]);}

// ---- méretek a térben
const mvon=new T3.LineBasicMaterial({color:'#0c3bd0',depthTest:false}),MC=new Map;
function felirat(t,p,fo){let m=MC.get(t+fo);if(!m){const c=document.createElement('canvas'),g=c.getContext('2d'),B='600 40px system-ui';g.font=B;c.width=g.measureText(t).width+22;c.height=54;g.font=B;g.fillStyle=fo?'#26231f':'#fff';g.beginPath();g.roundRect(0,0,c.width,54,10);g.fill();g.fillStyle=fo?'#fff':'#0c3bd0';g.textBaseline='middle';g.fillText(t,11,29);const x=new T3.CanvasTexture(c);x.colorSpace='srgb';m={m:new T3.SpriteMaterial({map:x,depthTest:false,sizeAttenuation:false}),a:c.width/54};MC.set(t+fo,m)}
 const s=new T3.Sprite(m.m),k=fo?.02:.021;s.scale.set(k*m.a,k,1);s.position.set(...p);s.renderOrder=9;s.fontos=fo?1e6:0;return s}
let kell_=null;function meret(cs,a,b,t,ir){ // a,b: világpont; ir: a végjelek iránya
 const e=[...a,...b],j=ir||[0,.12,0];for(const q of[a,b])e.push(q[0]-j[0],q[1]-j[1],q[2]-j[2],q[0]+j[0],q[1]+j[1],q[2]+j[2]);const g=new T3.BufferGeometry;g.setAttribute('position',new T3.Float32(e,3));const l=new T3.LineSegments(g,mvon);l.renderOrder=8;merCsop[cs].add(l);const s=felirat(t,a.map((v,i)=>(v+b[i])/2));s.fontos=Math.hypot(...kiv(a,b));merCsop[cs].add(s);l.kell=s.kell=kell_;}
function lanc(cs,ir,poz,z,k,fmt=me){for(let i=0;i<k.length-1;i++){if(k[i+1]-k[i]<1)continue;const p=u=>ir==='x'?V(u,poz,z):V(poz,u,z);meret(cs,p(k[i]),p(k[i+1]),fmt(k[i+1]-k[i]),ir==='x'?[0,0,.15]:[.15,0,0])}}
function meretek(){for(const g of Object.values(merCsop))[...g.children].forEach(c=>{if(c.geometry&&!c.isSprite)c.geometry.dispose();g.remove(c)});
 const a=SZ.savTeteje+2;lanc('alap','x',-70,a,[775,2280]);lanc('alap','x',-20,a,[775,825,1180,1230,2230,2280],cm);lanc('alap','x',1030,a,[0,50,315,365,755,805],cm);lanc('alap','x',1080,a,[0,805]);lanc('alap','x',850,a,[805,2280]);lanc('alap','y',2340,a,[0,50,320,370,745,795],cm);lanc('alap','y',2400,a,[0,795]);lanc('alap','y',-60,a,[245,975]);lanc('alap','x',1150,a,[0,2280]);
 meret('alap',V(-15,975,SZ.alapAlja),V(-15,975,SZ.savTeteje),'80 cm magas',[.1,0,0]);kell_='lemez';meret('alap',V(-15,935,SZ.savTeteje),V(-15,935,SZ.lemezAlja),'25 cm',[.1,0,0]);meret('alap',V(-15,895,SZ.lemezAlja),V(-15,895,SZ.lemez),'lemez 15 cm',[.1,0,0]);kell_=null;
 const f=SZ.lemez+4;lanc('fal','x',-150,f,[0,775,2280]);lanc('fal','x',-210,f,[0,2280]);lanc('fal','x',1090,f,[0,805,2280]);lanc('fal','y',-110,f,[0,245,975]);lanc('fal','y',-170,f,[0,975]);lanc('fal','y',2390,f,[0,795,975]);
 for(const [t,x,y] of[['30 cm',1700,15],['30 cm',15,500],['30 cm',2265,300],['20 cm',340,650],['20 cm',785,600],['20 cm',1165,180],['20 cm',2080,345],['20 cm',1245,600],['20 cm',1945,620]])merCsop.fal.add(felirat('fal '+t,V(x,y,290)));
 for(const w of FALAK){if(w.kul){const P=(u,z,k=30)=>{const v=w.kul<0?w.b0-k:w.b1+k;return w.ir==='H'?V(u,v,z):V(v,u,z)},ir=w.ir==='H'?[0,.1,0]:[0,.1,0];for(const o of w.ny){meret('nyil',P(o[0],o[3]+9),P(o[1],o[3]+9),`${o[1]-o[0]} × ${o[3]-o[2]}`,ir);if(o[2]>0)meret('nyil',P((o[0]+o[1])/2,0),P((o[0]+o[1])/2,o[2]),'pm '+o[2],w.ir==='H'?[.1,0,0]:[0,0,.1])}
   let u=w.a0;for(const o of w.ny){if(o[0]-u>5)meret('nyil',P(u,20),P(o[0],20),cm(o[0]-u));u=o[1]}if(w.ny.length&&w.a1-u>5)meret('nyil',P(u,20),P(w.a1,20),cm(w.a1-u))}
  else for(const o of w.ny){const c=(o[0]+o[1])/2,v=(w.b0+w.b1)/2;merCsop.nyil.add(felirat(`${o[1]-o[0]} × ${o[3]}`,w.ir==='H'?V(c,v,222):V(v,c,222)))}}
 for(const s of SZOBAK){const q=s[4].reduce((m,r)=>(r[2]-r[0])*(r[3]-r[1])>(m[2]-m[0])*(m[3]-m[1])?r:m),cx=(q[0]+q[2])/2,cy=(q[1]+q[3])/2;merCsop.szoba.add(felirat(`${s[1]} · ${mm2(s[2])}`,V(cx,cy,60),1));meret('szoba',V(q[0],cy+(q[3]-q[1])*.28,3),V(q[2],cy+(q[3]-q[1])*.28,3),me(q[2]-q[0]),[0,0,.12]);meret('szoba',V(q[0]+(q[2]-q[0])*.22,q[1],3),V(q[0]+(q[2]-q[0])*.22,q[3],3),me(q[3]-q[1]),[.12,0,0])}
 const mg=(x,y,a,b,t)=>meret('mag',V(x,y,a),V(x,y,b),t,[.15,0,0]);mg(-130,1000,0,285,'belmagasság 2,85 m');mg(-130,1000,285,300,'födém 15 cm');mg(-180,1000,SZ.kulso,0,'lábazat 36 cm');mg(-240,1000,0,TE.gA,'gerinc '+me(TE.gA));mg(2470,900,0,TE.gB,'gerinc '+me(TE.gB));mg(2420,900,0,TE.zE,'eresz teteje '+me(TE.zE));mg(-180,1000,SZ.alapAlja,SZ.kulso,'alap a föld alatt '+me(SZ.kulso-SZ.alapAlja));
 lanc('teto','x',TE.Y0-60,TE.zE,[TE.X0,TE.X2]);lanc('teto','y',TE.X0-60,TE.zE,[TE.Y0,TE.Y2]);lanc('teto','y',TE.X2+60,TE.zE,[TE.Y0,TE.Y1]);lanc('teto','x',TE.Y2+60,TE.zE,[TE.X0,TE.X1]);lanc('teto','x',TE.yA,TE.gA+14,[TE.a[0],TE.b[0]]);lanc('teto','x',TE.yB,TE.gB+14,[TE.c[0],TE.d[0]]);
 meret('teto',V(TE.X0,500,TE.ereszAlja),V(-21,500,TE.ereszAlja),'ereszkinyúlás '+cm(beall.eresz));const L=(TE.rA)*Math.hypot(1,TE.T);meret('teto',V(850,TE.Y2,TE.zE+6),V(850,TE.yA,TE.gA+6),'ferde hossz '+me(L));merCsop.teto.add(felirat(TE.fok.toLocaleString('hu-HU')+'°',V(850,TE.Y2-150,TE.z(150)+30),1));
 meretLat()}
const meretLat=()=>{for(const [k] of MERET){merCsop[k].visible=merLat[k];merCsop[k].children.forEach(c=>{if(!c.isSprite)c.visible=!c.kell||lat[c.kell]})}$$('[data-m]').forEach(b=>b.checked=merLat[b.dataset.m])};

// ---- láthatóság, szakaszok
function latszik(){for(const [k] of RETEG)csop[k].visible=lat[k];for(const e of elemek)e.m.visible=!rejtett.has(kulcs(e));$$('[data-r]').forEach(b=>b.checked=lat[b.dataset.r]);$('#vissza').hidden=!rejtett.size;$('#vissza').textContent=`Levett elemek visszarakása (${elemek.filter(e=>!e.fo&&rejtett.has(kulcs(e))).length})`}
const kulcs=e=>e.reteg+'|'+e.nev+(e.nev==='Teherelosztó gerenda'||/szarufa$|pillére$/.test(e.nev)?elemek.indexOf(e):'');
const SZMER=[['alap'],['alap'],['fal'],[],[],['teto'],['szoba'],['nyil'],[],[],[]];
function allit(i,csak){szakasz=i;for(const r of RETEG){const s=SZAKASZ.indexOf(r[2]);lat[r[0]]=csak?s===i:s<=i}for(const [k] of MERET)merLat[k]=$('#automeret').checked&&SZMER[i].includes(k);jelez();latszik();meretLat();rajz()}
function jelez(){$('#lepes').value=szakasz;$('#lepes-nev').textContent=SZAKASZ[szakasz];$$('[data-sz]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.sz===szakasz))}

// ---- rajzolás
let kell=false;const rajz=()=>{if(kell)return;kell=true;requestAnimationFrame(()=>{kell=false;if(!seta)ve.update();else kam.lookAt(kam.position.x+Math.sin(nez.y)*Math.cos(nez.p),kam.position.y+Math.sin(nez.p),kam.position.z+Math.cos(nez.y)*Math.cos(nez.p));ritkit();R.render(jel,kam)})};
function ritkit(){kam.updateMatrixWorld();const h=$('#ter').clientHeight,w=$('#ter').clientWidth,f=1/(2*Math.tan(kam.fov*Math.PI/360)),jo=[];for(const [k] of MERET){if(!merLat[k])continue;const L=merCsop[k].children.filter(c=>c.isSprite).sort((a,b)=>b.fontos-a.fontos);for(const c of L){const p=c.position.clone().project(kam),x=(p.x+1)/2*w,y=(1-p.y)/2*h,sw=c.scale.x*f*h/2+2,sh=c.scale.y*f*h/2+1;c.visible=p.z<1&&(!c.kell||lat[c.kell])&&!jo.some(q=>Math.abs(q[0]-x)<q[2]+sw&&Math.abs(q[1]-y)<q[3]+sh);if(c.visible)jo.push([x,y,sw,sh])}}}
function meretez(){const r=$('#ter').getBoundingClientRect();if(!r.width)return;R.setPixelRatio(Math.min(2,devicePixelRatio));R.setSize(r.width,r.height,false);kam.aspect=r.width/r.height;kam.updateProjectionMatrix();rajz()}
ve.addEventListener('change',rajz);new ResizeObserver(meretez).observe($('#ter'));
const NEZ={kivul:[[-13,10.5,16],[-.6,-.3,0]],utca:[[3,3.2,19],[2,1.4,0]],terasz:[[-13,4.5,-15],[-4,1,-1]],felul:[[0,31,.01],[0,0,0]],alulrol:[[-14,-6,16],[0,0,0]]};
function nezet(k){if(seta)setaKi();const [p,c]=NEZ[k],t=Math.max(1,1.35/kam.aspect);kam.position.set(...p.map((v,i)=>c[i]+(v-c[i])*t));ve.target.set(...c);ve.update();rajz()}

// ---- séta
let seta=false;const nez={y:0,p:0},le=new Set;
function talaj(x,y){for(const h of HAZ)if(x>=h[0]-21&&x<=h[2]+21&&y>=h[1]-21&&y<=h[3]+21)return 0;return(x>-60&&x<1447&&y>-171&&y<224)||(x>826&&x<1715&&y>816&&y<1055)?0:SZ.kulso}
function utkozik(x,y){const r=16;for(const w of FALAK){if(!lat[w.v?'valasz':'fal'])continue;const u=w.ir==='H'?x:y,v=w.ir==='H'?y:x;if(v<w.b0-r||v>w.b1+r||u<w.a0-r||u>w.a1+r)continue;if(w.ny.some(o=>o[2]<=0&&u>o[0]+r&&u<o[1]-r))continue;return true}return false}
const hely=()=>[kam.position.x*100+1140,kam.position.z*100+445];
function setaBe(x,y,irany){seta=true;ve.enabled=false;kam.fov=68;kam.updateProjectionMatrix();kam.position.set(...V(x,y,talaj(x,y)+165));nez.y=irany;nez.p=-.05;$('#iranyok').hidden=false;$('#seta').setAttribute('aria-pressed',true);$('#sugo').textContent='Húzással nézhetsz körbe, a nyilakkal vagy a W A S D billentyűkkel lépkedhetsz. Az ajtókon át lehet menni.';rajz()}
function setaKi(){seta=false;ve.enabled=true;kam.fov=48;kam.updateProjectionMatrix();$('#iranyok').hidden=true;$('#seta').setAttribute('aria-pressed',false);$('#sugo').textContent=SUGO}
const SUGO='Húzással forgatod, görgővel vagy két ujjal közelítesz, jobb gombbal arrébb tolod. Kattints egy elemre az adataiért.';
let elozo=0;function lepked(t){if(!seta||!le.size){elozo=0;return}const d=elozo?Math.min(.06,(t-elozo)/1000):.016;elozo=t;const s=(le.has('gyors')?430:230)*d,e=(le.has('elore')?1:0)-(le.has('hatra')?1:0),o=(le.has('balra')?1:0)-(le.has('jobbra')?1:0);let [x,y]=hely();const dx=(Math.sin(nez.y)*e+Math.cos(nez.y)*o)*s,dy=(Math.cos(nez.y)*e-Math.sin(nez.y)*o)*s;if(!utkozik(x+dx,y))x+=dx;if(!utkozik(x,y+dy))y+=dy;kam.position.set(...V(x,y,talaj(x,y)+165));rajz();requestAnimationFrame(lepked)}
const indul=k=>{const ur=!le.size;le.add(k);if(ur){elozo=0;requestAnimationFrame(lepked)}};
const BILL={w:'elore',arrowup:'elore',s:'hatra',arrowdown:'hatra',a:'balra',arrowleft:'balra',d:'jobbra',arrowright:'jobbra',shift:'gyors'};
addEventListener('keydown',e=>{const k=BILL[e.key.toLowerCase()];if(!seta||!k||/INPUT|SELECT/.test(e.target.tagName))return;e.preventDefault();indul(k)});addEventListener('keyup',e=>{const k=BILL[e.key.toLowerCase()];if(k)le.delete(k)});addEventListener('blur',()=>le.clear());
$$('#iranyok button').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);indul(b.dataset.i)};b.onpointerup=b.onpointercancel=()=>le.delete(b.dataset.i)});
let fog=null;vaszon.addEventListener('pointerdown',e=>{fog={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY}});
vaszon.addEventListener('pointermove',e=>{if(!fog||!seta)return;nez.y+=(e.clientX-fog.x)*.0045;nez.p=Math.max(-1.45,Math.min(1.45,nez.p+(e.clientY-fog.y)*.0045));fog.x=e.clientX;fog.y=e.clientY;rajz()});
addEventListener('pointerup',e=>{if(fog&&e.target===vaszon&&Math.hypot(e.clientX-fog.x0,e.clientY-fog.y0)<5)valaszt(e);fog=null});

// ---- kijelölés: sugár és háromszögek
function valaszt(ev){const r=vaszon.getBoundingClientRect(),q=z=>new T3.Vector3((ev.clientX-r.left)/r.width*2-1,1-(ev.clientY-r.top)/r.height*2,z).unproject(kam),a=q(-1),b=q(1),o=[a.x,a.y,a.z],d=egys([b.x-a.x,b.y-a.y,b.z-a.z]);let jo=null,tav=1e9;
 for(const e of elemek){if(!e.m.visible||!lat[e.reteg]||e.reteg==='x')continue;const bb=e.m.geometry.boundingBox,mi=[bb.min.x,bb.min.y,bb.min.z],ma=[bb.max.x,bb.max.y,bb.max.z];let t0=0,t1=1e9;for(let i=0;i<3;i++){const s=1/(d[i]||1e-12),x=(mi[i]-1e-4-o[i])*s,y=(ma[i]+1e-4-o[i])*s;t0=Math.max(t0,Math.min(x,y));t1=Math.min(t1,Math.max(x,y))}if(t0>t1||t0>tav)continue;
  const P=e.m.geometry.attributes.position.array;for(let i=0;i<P.length;i+=9){const A=[P[i],P[i+1],P[i+2]],u=[P[i+3]-A[0],P[i+4]-A[1],P[i+5]-A[2]],v=[P[i+6]-A[0],P[i+7]-A[1],P[i+8]-A[2]],h=ker(d,v),k=pontsz(u,h);if(Math.abs(k)<1e-9)continue;const s=kiv(o,A),U=pontsz(s,h)/k;if(U<0||U>1)continue;const w=ker(s,u),W=pontsz(d,w)/k;if(W<0||U+W>1)continue;const t=pontsz(v,w)/k;if(t>.02&&t<tav&&(o[1]+d[1]*t)*100<=beall.vagas){tav=t;jo=e}}}
 if(jo?.fo)jo=jo.fo;kijelol(jo===kijelolt?null:jo)}
let osszes=false;const uvegjel=new T3.MeshLambertMaterial({color:'#1f49d6',transparent:true,opacity:.6,depthWrite:false});
const szam=(v,e)=>v.toLocaleString('hu-HU',e===DB?{}:{minimumFractionDigits:e===FM?1:2,maximumFractionDigits:e===FM?1:2})+' '+e;
function osszeg(reteg){const K=new Map;for(const e of elemek)if(e.reteg===reteg)for(const [t,g,m,f] of e.q){const k=t+'|'+g,o=K.get(k)||{t,g,m:0,f};o.m+=m;K.set(k,o)}return[...K.values()].sort((a,b)=>b.f-a.f)}
const szinez=()=>{for(const e of elemek){const j=kijelolt&&(osszes?e.reteg===kijelolt.reteg:e===kijelolt||e.fo===kijelolt);e.m.material=j?(e.anyag===M.uveg?uvegjel:jelol):e.anyag}};
function kijelol(e){if(!e||e.reteg!==kijelolt?.reteg)osszes=false;kijelolt=e;szinez();$('#alkatresz').hidden=!e;if(e)kartya();rajz()}
function kartya(){const e=kijelolt,c=RETEG.find(r=>r[0]===e.reteg)[1],O=osszeg(e.reteg);$('#a-csop').textContent=c;$('#a-nev').textContent=osszes?'Összesítés: '+c:e.nev;$('#a-info').textContent=osszes?`A csoport mind a ${elemek.filter(x=>x.reteg===e.reteg&&!x.fo).length} eleme együtt, a levettekkel együtt.`:e.info;
 const sor=L=>L.map(r=>`<tr class="${r.f?'ossz':''}"><th>${r.t}</th><td>${szam(r.m,r.g)}</td></tr>`).join('');$('#a-tabla').innerHTML=osszes?sor(O):sor(e.q.filter(r=>r[1]!==DB).map(r=>({t:r[0].replace(/^Összes cserépfelület$/,'Felület'),g:r[1],m:r[2],f:0})));
 $('#a-ossz').hidden=!O.length;$('#a-ossz').textContent=osszes?'Vissza az elemhez':'Összesítés';$('#levesz').hidden=osszes}
$('#a-ossz').onclick=()=>{osszes=!osszes;szinez();kartya();rajz()};
$('#levesz').onclick=()=>{if(!kijelolt)return;for(const e of elemek)if(e===kijelolt||e.fo===kijelolt)rejtett.add(kulcs(e));kijelol(null);latszik();rajz()};$('#retegle').onclick=()=>{if(!kijelolt)return;lat[kijelolt.reteg]=false;kijelol(null);latszik();rajz()};$('#a-zar').onclick=()=>kijelol(null);
$('#vissza').onclick=()=>{rejtett.clear();latszik();rajz()};

// ---- felület
$('#szakaszok').innerHTML=SZAKASZ.map((s,i)=>`<div class="sor"><button data-sz="${i}">${s}</button><button class="csak" data-csak="${i}" aria-label="Csak ez látszik: ${s}">Csak ez</button></div>`).join('');
$('#retegek').innerHTML=RETEG.map(r=>`<label class="kap"><span>${r[1]}</span><input type="checkbox" data-r="${r[0]}"></label>`).join('');
$('#meretkap').innerHTML=MERET.map(m=>`<label class="kap"><span>${m[1]}</span><input type="checkbox" data-m="${m[0]}"></label>`).join('');
$('#szobak').innerHTML=SZOBAK.map((s,i)=>`<button data-szoba="${i}">${s[1]}${s[1]==='Gyerekszoba'?' '+s[0]:''}</button>`).join('');
$('#egyeztetes').innerHTML='<p>Ezeket kell még tisztázni vagy felmérni.</p><ol>'+EGYEZTETES.map(e=>`<li><b>${e[0]}</b>${e[1]}</li>`).join('')+'</ol>';
$$('[data-sz]').forEach(b=>b.onclick=()=>{megall();allit(+b.dataset.sz)});$$('[data-csak]').forEach(b=>b.onclick=()=>{megall();allit(+b.dataset.csak,true)});
$$('[data-r]').forEach(b=>b.onchange=()=>{lat[b.dataset.r]=b.checked;latszik();rajz()});$$('[data-m]').forEach(b=>b.onchange=()=>{merLat[b.dataset.m]=b.checked;meretLat();rajz()});
$('#mind').onclick=()=>{RETEG.forEach(r=>lat[r[0]]=true);latszik();rajz()};$('#semmi').onclick=()=>{RETEG.forEach(r=>lat[r[0]]=false);latszik();rajz()};
$('#lepes').max=SZAKASZ.length-1;$('#lepes').oninput=e=>{megall();allit(+e.target.value)};
let jatsz=0;const megall=()=>{clearInterval(jatsz);jatsz=0;$('#lejatszas').textContent='Építés lejátszása'};$('#lejatszas').onclick=()=>{if(jatsz)return megall();if(seta)nezet('kivul');allit(0);$('#lejatszas').textContent='Megállítás';jatsz=setInterval(()=>{if(szakasz>=SZAKASZ.length-1)return megall();allit(szakasz+1)},1800)};
$$('[data-nezet]').forEach(b=>b.onclick=()=>nezet(b.dataset.nezet));$('#seta').onclick=()=>seta?nezet('kivul'):setaBe(1500,900,Math.PI);
const belep=i=>{const q=SZOBAK[i][4][0];let x=(q[0]+q[2])/2,y=(q[1]+q[3])/2;setaBe(x,y,q[2]-q[0]>q[3]-q[1]?Math.PI/2:Math.PI)};$$('[data-szoba]').forEach(b=>b.onclick=()=>belep(+b.dataset.szoba));
const vsik=new T3.Plane(new T3.Vector3(0,-1,0),7);$('#vagas').oninput=e=>{beall.vagas=+e.target.value;$('#vagas-ki').textContent=beall.vagas>=700?'nincs':me(beall.vagas);vsik.constant=beall.vagas/100;R.clippingPlanes=beall.vagas>=700?[]:[vsik];rajz()};
const teljes=()=>{$('#fok-ki').textContent=beall.fok.toLocaleString('hu-HU')+'°';$('#eresz-ki').textContent=cm(beall.eresz);$('#k-fok').value=beall.fok;$('#k-eresz').value=beall.eresz;
 $('#tetoadat').innerHTML=[['Magasabb gerinc',me(TE.gA)],['Alacsonyabb gerinc',me(TE.gB)],['Eresz teteje',me(TE.zE)],['Eresz alja (lambéria)',me(TE.ereszAlja)],['Cserép felülete, kb.',mm2(TE.lapok.reduce((s,l)=>s+ter(l[1]),0)/1e4*Math.hypot(1,TE.T))]].map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('');$('#gond').textContent=TE.ereszAlja<240?'Ennél a beállításnál az eresz alja az ablakok felső éle (2,40 m) alá kerül.':''};
const ment=()=>{try{localStorage.setItem('haz-teto',JSON.stringify({fok:beall.fok,eresz:beall.eresz}))}catch{}};
for(const [id,k] of[['#k-fok','fok'],['#k-eresz','eresz']])$(id).oninput=e=>{beall[k]=+e.target.value;epites();teljes();ment()};
$('#alapert').onclick=()=>{Object.assign(beall,ALAP);epites();teljes();ment()};$('#terv25').onclick=()=>{Object.assign(beall,{fok:25,eresz:64});epites();teljes();ment()};
const FUL=$$('#fulek [role=tab]');FUL.forEach(f=>f.onclick=()=>FUL.forEach(g=>{const a=g===f;g.setAttribute('aria-selected',a);document.getElementById(g.getAttribute('aria-controls')).hidden=!a}));
$('#oldalsav').onclick=()=>{const r=document.body.classList.toggle('szeles');$('#oldalsav').textContent=r?'Panel mutatása':'Panel elrejtése'};
try{Object.assign(beall,JSON.parse(localStorage.getItem('haz-teto')||'{}'))}catch{}
$('#sugo').textContent=SUGO;epites();teljes();jelez();meretez();nezet('kivul');$('#betolt').hidden=true;
window.HAZTESZT={kep:()=>{R.render(jel,kam);return vaszon.toDataURL('image/jpeg',.86)},osszeg,RETEG,get elemek(){return elemek},get db(){return elemek.length},TE:()=>TE,hely,setaBe,utkozik,R};
