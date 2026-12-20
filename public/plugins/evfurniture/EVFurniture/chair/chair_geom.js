/* EV-Chair geometry generator. ChairGeom.generate(params) -> {solids, mats, info, params}. All dimensions in millimetres.
   Local axes of the finished component: x along the width (0 .. W), the BACK of the chair at y = 0, the FRONT towards -Y,
   z up from the floor (z = 0). Internally the code works with d = depth from the back (y = -d); at the end everything is
   shifted so that min x = 0 and the back-most point is y = 0 (so the chair always sits flat against a wall).
   Solids: see common/render.js. Material slots (always all five are sent): frame, seat, back, leg, accent. */
(function(root){
'use strict';
const D2R=Math.PI/180, rd=v=>Math.round(v*10)/10;
const TYPES=[
 ['dining_uph','Upholstered dining chair'],['shell','Molded shell chair'],['wishbone','Wishbone chair'],['cantilever','Cantilever chair'],['boucle','Curved-back boucle chair'],
 ['cane','Rattan / cane chair'],['mesh','Ergonomic mesh chair'],['executive','Executive leather chair'],['visitor','Visitor chair'],['conference','Conference chair'],
 ['wing','Wing-back lounge chair'],['barrel','Barrel armchair'],['scandi','Scandinavian lounge chair'],['pod','Swivel pod chair'],['barstool','Bar stool'],
 ['counter','Counter stool'],['pouf','Round pouf'],['stackable','Stackable chair'],['gaming','Gaming chair'],['bench','Dining bench (2 seater)']];
const SLOTS=['frame','seat','back','leg','accent'];
const FINH={oak:'#B98B5A',pine:'#DDB97A',walnut:'#5B3A24',painted:'#F2F2EE',steel:'#2B2F33',alu:'#C9CED3',plastic:'#F4F4F2',fabric:'#8A8F95',leather:'#2A2523',boucle:'#E9E1D3',rattan:'#D9B77A',mesh:'#2B2D30'};
const FINN={oak:'Oak',pine:'Pine',walnut:'Walnut',painted:'Painted / lacquer',steel:'Steel (powder coat)',alu:'Aluminium / chrome',plastic:'Plastic',fabric:'Fabric',leather:'Leather',boucle:'Bouclé',rattan:'Rattan / cane',mesh:'Mesh'};
/* slot labels per type (only these slots are shown in the dialog) */
const SLOTL={
 dining_uph:{seat:'Seat and back upholstery',leg:'Legs'},
 shell:{frame:'Shell',seat:'Seat pad',leg:'Legs'},
 wishbone:{frame:'Top rail, splat and seat frame',seat:'Woven seat',leg:'Legs and stretchers'},
 cantilever:{seat:'Seat pad',back:'Back pad',leg:'Tube frame'},
 boucle:{frame:'Body',seat:'Seat',leg:'Legs'},
 cane:{frame:'Wood frame',seat:'Cane seat',back:'Cane back',leg:'Legs'},
 mesh:{frame:'Back frame and seat shell',seat:'Seat',back:'Mesh back',leg:'Base and column',accent:'Arm pads and wheels'},
 executive:{frame:'Shell and mechanism',seat:'Seat cushion',back:'Back cushions',leg:'Base (chrome)',accent:'Arm pads and wheels'},
 visitor:{seat:'Seat pad',back:'Back pad',leg:'Tube frame',accent:'Arm pads'},
 conference:{seat:'Seat pad',back:'Back pad',leg:'Frame and arms'},
 wing:{frame:'Base and arms',seat:'Seat cushion',back:'Back and wings',leg:'Legs'},
 barrel:{frame:'Barrel body',seat:'Seat cushion',leg:'Legs'},
 scandi:{frame:'Wood frame',seat:'Seat cushion',back:'Back cushion'},
 pod:{frame:'Outer shell',seat:'Lining and cushion',leg:'Base'},
 barstool:{seat:'Seat and back',leg:'Frame and footrest'},
 counter:{seat:'Seat',leg:'Frame and footrest'},
 pouf:{seat:'Pouf cover',frame:'Plinth',accent:'Piping'},
 stackable:{frame:'Shell',leg:'Legs'},
 gaming:{frame:'Shell and mechanism',seat:'Seat',back:'Back',leg:'Base',accent:'Bolsters, pillows and arm pads'},
 bench:{seat:'Seat cushion',back:'Back panel',leg:'Frame'}
};
const F=(fin,hex)=>[fin,hex||FINH[fin]];
const DEF={
 dining_uph:{W:500,D:540,H:850,SH:460,rake:8,legs:'splayed',tseat:90,fin:{frame:F('fabric','#6F7B2F'),seat:F('fabric','#6F7B2F'),back:F('fabric','#6F7B2F'),leg:F('steel','#1E2023'),accent:F('steel','#1E2023')}},
 shell:{W:520,D:540,H:830,SH:450,pad:false,wings:true,fin:{frame:F('plastic','#F4F4F2'),seat:F('fabric','#E8E4DC'),back:F('fabric'),leg:F('oak','#C99A5B'),accent:F('oak','#C99A5B')}},
 wishbone:{W:550,D:510,H:760,SH:450,fin:{frame:F('oak','#C99A5B'),seat:F('rattan','#D9B77A'),back:F('oak','#C99A5B'),leg:F('oak','#C99A5B'),accent:F('oak')}},
 cantilever:{W:480,D:560,H:830,SH:460,fin:{frame:F('steel'),seat:F('leather','#26221F'),back:F('leather','#26221F'),leg:F('alu','#C9CED3'),accent:F('alu')}},
 boucle:{W:680,D:600,H:760,SH:430,wrap:230,open:true,fin:{frame:F('boucle','#E9E1D3'),seat:F('boucle','#E9E1D3'),back:F('boucle','#E9E1D3'),leg:F('boucle','#E9E1D3'),accent:F('boucle')}},
 cane:{W:480,D:500,H:830,SH:450,fin:{frame:F('walnut','#8A4B22'),seat:F('rattan','#D9B77A'),back:F('rattan','#D9B77A'),leg:F('walnut','#8A4B22'),accent:F('walnut')}},
 mesh:{W:640,D:620,H:1000,SH:460,arms:true,headrest:false,fin:{frame:F('plastic','#222426'),seat:F('mesh','#2B2D30'),back:F('mesh','#2B2D30'),leg:F('plastic','#222426'),accent:F('plastic','#2A2C2E')}},
 executive:{W:680,D:700,H:1240,SH:500,fin:{frame:F('plastic','#1E1E20'),seat:F('leather','#1F1C1B'),back:F('leather','#1F1C1B'),leg:F('alu','#C9CED3'),accent:F('leather','#1F1C1B')}},
 visitor:{W:560,D:600,H:880,SH:460,fin:{frame:F('steel'),seat:F('leather','#26221F'),back:F('leather','#26221F'),leg:F('alu','#C9CED3'),accent:F('leather','#26221F')}},
 conference:{W:590,D:580,H:930,SH:460,fin:{frame:F('steel'),seat:F('fabric','#8E8E8E'),back:F('fabric','#8E8E8E'),leg:F('steel','#1E2023'),accent:F('steel')}},
 wing:{W:740,D:800,H:1050,SH:420,legH:190,wings:true,fin:{frame:F('fabric','#A7A9AC'),seat:F('fabric','#A7A9AC'),back:F('fabric','#A7A9AC'),leg:F('walnut','#1E1A17'),accent:F('fabric')}},
 barrel:{W:720,D:700,H:760,SH:420,legH:120,wrap:300,fin:{frame:F('boucle','#EFE7D8'),seat:F('boucle','#EFE7D8'),back:F('boucle'),leg:F('walnut','#1E1A17'),accent:F('boucle')}},
 scandi:{W:720,D:780,H:800,SH:400,fin:{frame:F('oak','#C99A5B'),seat:F('fabric','#8E8E8E'),back:F('fabric','#8E8E8E'),leg:F('oak'),accent:F('oak')}},
 pod:{W:960,D:960,H:1100,SH:480,fin:{frame:F('plastic','#F4F4F2'),seat:F('fabric','#1F3F66'),back:F('fabric'),leg:F('plastic','#F4F4F2'),accent:F('plastic')}},
 barstool:{W:440,D:460,H:1000,SH:760,foot:300,bh:230,fin:{frame:F('leather','#B5652F'),seat:F('leather','#B5652F'),back:F('leather','#B5652F'),leg:F('steel','#1E2023'),accent:F('steel')}},
 counter:{W:360,D:360,H:650,SH:650,shape:'square',rungs:1,foot:290,fin:{frame:F('oak'),seat:F('oak','#C99A5B'),back:F('oak'),leg:F('steel','#1E2023'),accent:F('steel')}},
 pouf:{W:480,D:480,H:380,SH:380,shape:'round',piping:true,fin:{frame:F('oak','#C99A5B'),seat:F('fabric','#7A8440'),back:F('fabric'),leg:F('oak'),accent:F('fabric','#5E6A2E')}},
 stackable:{W:460,D:500,H:820,SH:450,stretch:true,fin:{frame:F('plastic','#2F6FDE'),seat:F('plastic'),back:F('plastic'),leg:F('alu','#9AA1A8'),accent:F('alu')}},
 gaming:{W:700,D:700,H:1330,SH:480,fin:{frame:F('leather','#1E1E20'),seat:F('leather','#1E1E20'),back:F('leather','#1E1E20'),leg:F('plastic','#1E1E20'),accent:F('leather','#C62828')}},
 bench:{W:1100,D:460,H:780,SH:450,legs:'splayed',fin:{frame:F('steel'),seat:F('fabric','#CDBFA6'),back:F('fabric','#CDBFA6'),leg:F('steel','#1E2023'),accent:F('steel')}}
};
function defaults(type){
  const d=DEF[type]||DEF.dining_uph, b={type};
  Object.keys(d).forEach(k=>{if(k!=='fin')b[k]=d[k];});
  SLOTS.forEach(s=>{b[s+'Fin']=d.fin[s][0];b[s+'Hex']=d.fin[s][1];});
  b.anchor='left';b.dz=0;
  return b;
}

/* ---------- 2D helpers (x = across, d = depth from the back) ---------- */
function dedupe(P){const o=[];for(const p of P){const l=o[o.length-1];if(!l||Math.hypot(p[0]-l[0],p[1]-l[1])>0.4)o.push(p);}
  while(o.length>1&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.4)o.pop();return o;}
function area2(P){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;}
function rrect(x0,x1,d0,d1,r,n){n=n||4;r=Math.max(0,Math.min(r,(x1-x0)/2-0.01,(d1-d0)/2-0.01));
  if(r<1)return[[x0,d0],[x1,d0],[x1,d1],[x0,d1]];
  const P=[],C=[[x1-r,d0+r,-90],[x1-r,d1-r,0],[x0+r,d1-r,90],[x0+r,d0+r,180]];
  C.forEach(([cx,cd,a0])=>{for(let i=0;i<=n;i++){const a=(a0+90*i/n)*D2R;P.push([cx+r*Math.cos(a),cd+r*Math.sin(a)]);}});return P;}
function circ(cx,cd,r,n){n=n||24;return Array.from({length:n},(_,i)=>[cx+r*Math.cos(i*2*Math.PI/n),cd+r*Math.sin(i*2*Math.PI/n)]);}
/* polar helpers: angle a in degrees, a = 0 points to the FRONT (+d), a = 180 to the back */
const pol=(cx,cd,r,a)=>[cx+r*Math.sin(a*D2R),cd+r*Math.cos(a*D2R)];
function sector(cx,cd,ro,ri,a0,a1,step){const n=Math.max(2,Math.ceil(Math.abs(a1-a0)/(step||10))),P=[];
  for(let i=0;i<=n;i++)P.push(pol(cx,cd,ro,a0+(a1-a0)*i/n));
  if(ri<=1){P.push([cx,cd]);}else for(let i=n;i>=0;i--)P.push(pol(cx,cd,ri,a0+(a1-a0)*i/n));return P;}
/* polyline -> list of quads (thickness wd), ends extended a little so joints overlap */
function strips(pts,wd){const Q=[],h=wd/2,e=h*0.35;for(let i=0;i<pts.length-1;i++){const A=pts[i],B=pts[i+1],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<0.5)continue;
  const ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L,nx=-uz*h,nz=ux*h,a=[A[0]-ux*e,A[1]-uz*e],b=[B[0]+ux*e,B[1]+uz*e];
  Q.push([[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]]);}return Q;}
/* round the corners of a polyline with radius r (n points per corner) */
function fillet(pts,r,n){n=n||6;const out=[pts[0]];for(let i=1;i<pts.length-1;i++){const A=pts[i-1],B=pts[i],C=pts[i+1];
  const v1=[A[0]-B[0],A[1]-B[1]],v2=[C[0]-B[0],C[1]-B[1]],l1=Math.hypot(...v1),l2=Math.hypot(...v2);if(l1<1||l2<1){out.push(B);continue;}
  const u1=[v1[0]/l1,v1[1]/l1],u2=[v2[0]/l2,v2[1]/l2],cosg=u1[0]*u2[0]+u1[1]*u2[1],g=Math.acos(Math.max(-1,Math.min(1,cosg)));
  if(g>3.1||g<0.05){out.push(B);continue;}
  const t=Math.min(r/Math.tan(g/2),l1*0.48,l2*0.48),P1=[B[0]+u1[0]*t,B[1]+u1[1]*t],P2=[B[0]+u2[0]*t,B[1]+u2[1]*t];
  for(let k=0;k<=n;k++){const s=k/n,m=1-s;out.push([m*m*P1[0]+2*m*s*B[0]+s*s*P2[0],m*m*P1[1]+2*m*s*B[1]+s*s*P2[1]]);}}
  out.push(pts[pts.length-1]);return out;}
function catmull(P,n){const o=[];for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)));}}
  o.push(P[P.length-1]);return o;}

function generate(pp){
  const p=Object.assign(defaults(pp.type),pp), S=[], info={type:p.type}, T=p.type;
  const W=+p.W,D=+p.D,rake=(+p.rake||0)*D2R,SH=T==='pouf'?+p.H:+p.SH,H=T==='counter'?+p.SH:+p.H;
  /* low-level solids; (x,d) are converted to (x,y=-d) */
  const plan=(P,z0,z1,m)=>{P=dedupe(P.map(q=>[rd(q[0]),rd(-q[1])]));if(P.length<3||Math.abs(area2(P))<4||z1-z0<0.5)return;S.push({k:'plan',poly:P,z0:rd(z0),z1:rd(z1),m});};
  const vert=(p0,p1,prof,th,m)=>{prof=dedupe(prof.map(q=>[rd(q[0]),rd(q[1])]));if(prof.length<3||Math.abs(area2(prof))<4||th<0.5)return;S.push({k:'vert',p0:[rd(p0[0]),rd(p0[1])],p1:[rd(p1[0]),rd(p1[1])],prof,th:rd(th),m});};
  const box=(x0,x1,d0,d1,z0,z1,m)=>plan([[x0,d0],[x1,d0],[x1,d1],[x0,d1]],Math.min(z0,z1),Math.max(z0,z1),m);
  const side=(x0,x1,prof,m)=>{const xc=(x0+x1)/2;vert([xc,0],[xc,-10],prof,Math.abs(x1-x0),m);};      /* prof = [[d,z],..] extruded across x0..x1 */
  const frontp=(prof,dd,th,m)=>vert([0,-dd],[10,-dd],prof,th,m);                                       /* prof = [[x,z],..] in the plane at depth dd */
  const cyl=(cx,cd,r,z0,z1,m,n)=>plan(circ(cx,cd,r,n||20),z0,z1,m);
  const pillow=(x0,x1,d0,d1,z0,z1,m,r,ins)=>{ins=ins==null?7:ins;const top=Math.min(10,(z1-z0)/2);plan(rrect(x0,x1,d0,d1,r),z0,z1-top,m);plan(rrect(x0+ins,x1-ins,d0+ins,d1-ins,Math.max(1,r-ins*.6)),z1-top,z1,m);};
  /* square-ish leg from the floor point (xb,db) to the top point (xt,dt); flat ends at z0 and z1 */
  const leg=(xb,db,xt,dt,z0,z1,w,m)=>{const L=Math.hypot(xt-xb,dt-db);if(L<1){plan([[xb-w/2,db-w/2],[xb+w/2,db-w/2],[xb+w/2,db+w/2],[xb-w/2,db+w/2]],z0,z1,m);return;}
    vert([xb,-db],[xt,-dt],[[-w/2,z0],[w/2,z0],[L+w/2,z1],[L-w/2,z1]],w,m);};
  /* general straight member between two 3D points [x,d,z]; w = width across, h = vertical size */
  const rod=(a,b,w,h,m)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1){plan([[a[0]-w/2,a[1]-w/2],[a[0]+w/2,a[1]-w/2],[a[0]+w/2,a[1]+w/2],[a[0]-w/2,a[1]+w/2]],Math.min(a[2],b[2])-h/2,Math.max(a[2],b[2])+h/2,m);return;}
    if(Math.abs(b[2]-a[2])>2*L){const lo=a[2]<b[2]?a:b,hi=lo===a?b:a;leg(lo[0],lo[1],hi[0],hi[1],lo[2],hi[2],w,m);return;}
    const dz=b[2]-a[2],L3=Math.hypot(L,dz),e3=Math.min(w,h)*0.3,es=e3*L/L3,zf=s=>a[2]+dz*s/L;
    vert([a[0],-a[1]],[b[0],-b[1]],[[-es,zf(-es)-h/2],[L+es,zf(L+es)-h/2],[L+es,zf(L+es)+h/2],[-es,zf(-es)+h/2]],w,m);};
  const path3=(P,w,h,m)=>{for(let i=0;i<P.length-1;i++)rod(P[i],P[i+1],w,h,m);};
  /* bent tube in the side plane at across-position x: path = [[d,z],..], section sz x sz */
  const tube=(path,x,sz,m)=>strips(path,sz).forEach(q=>side(x-sz/2,x+sz/2,q,m));
  /* flat strip path in the front plane (x,z) at depth dd with thickness th */
  const fstrip=(path,wd,dd,th,m)=>strips(path,wd).forEach(q=>frontp(q,dd,th,m));
  /* back panel in side view: bottom at (db,zb) thickness t, leaning back by rake (rad) up to zt */
  const backq=(db,zb,zt,t,rk)=>{const o=(zt-zb)*Math.tan(rk);return[[db,zb],[db+t,zb],[db+t-o,zt],[db-o,zt]];};
  /* upholstered back as horizontal slices: rake and rounded top corners, tapering via inset(z) */
  const stackBack=(m,zb,zt,x0,x1,db,t,rk,topR,n,insetF)=>{for(let i=0;i<n;i++){const z0=zb+(zt-zb)*i/n,z1=zb+(zt-zb)*(i+1)/n,zc=(z0+z1)/2,sh=(zc-zb)*Math.tan(rk);
      let ins=0;if(topR>0&&zc>zt-topR){const u=zc-(zt-topR);ins=topR-Math.sqrt(Math.max(0,topR*topR-u*u));}if(insetF)ins+=insetF(zc);
      plan(rrect(x0+ins,x1-ins,db-sh,db-sh+t,Math.min(26,t/2.2)),z0,z1,m);}};
  /* upholstered back, smooth in side view, with rounded top corners (corner slices only in the top r mm) */
  const rback=(m,zb,zt,x0,x1,db,t,rk,r)=>{
    const Q=(za,zz)=>{const o0=(za-zb)*Math.tan(rk),o1=(zz-zb)*Math.tan(rk);return[[db-o0,za],[db+t-o0,za],[db+t-o1,zz],[db-o1,zz]];};
    side(x0,x1,Q(zb,zt-r),m);side(x0+r,x1-r,Q(zt-r,zt),m);
    for(let i=0;i<6;i++){const za=zt-r+r*i/6,zz=zt-r+r*(i+1)/6,zc=(za+zz)/2,u=zc-(zt-r),ins=r-Math.sqrt(Math.max(0,r*r-u*u));
      if(ins<r-0.5){const qq=Q(za,zz);side(x0+ins,x0+r,qq,m);side(x1-r,x1-ins,qq,m);}}};
  /* five-star base: spokes (flat tapered plan polygons), hub, casters */
  const base5=(cx,cd,len,z0,z1,mLeg,mAcc,wheel,rot0)=>{for(let i=0;i<5;i++){const a=(rot0||0)+i*72,ux=Math.cos(a*D2R),uy=Math.sin(a*D2R),nx=-uy,ny=ux,w0=30,w1=17;
      plan([[cx+nx*w0,cd+ny*w0],[cx+ux*len+nx*w1,cd+uy*len+ny*w1],[cx+ux*len-nx*w1,cd+uy*len-ny*w1],[cx-nx*w0,cd-ny*w0]],z0,z1,mLeg);
      const ex=cx+ux*(len-12),ey=cd+uy*(len-12);plan(circ(ex,ey,wheel*0.55,10),z0-28,z0,mLeg);cyl(ex,ey,wheel,0,Math.max(wheel*1.6,z0-28),mAcc,12);}
    cyl(cx,cd,44,z0,z1+34,mLeg,16);};
  let SW=W-40,SD=D-60,ARM=null,BASER=0;   /* seat width / depth, armrest height above seat, base radius (checks) */
  /* ================================================================ TYPES ================================================================ */
  switch(T){
  case 'dining_uph':{
    const ts=+p.tseat,dS=40,t=64,zb=SH-ts+12,db=dS+(H-zb)*Math.tan(rake)+10;
    pillow(0,W,dS,D,SH-ts,SH,'seat',46,8);
    rback('back',zb,H,0,W,db,t,rake,110);
    const zt=SH-ts,sp=p.legs==='splayed'?42:0,fx=46,rx=46;
    leg(fx-sp,D-52+sp,fx,D-62,0,zt,22,'leg');leg(W-fx+sp,D-52+sp,W-fx,D-62,0,zt,22,'leg');
    leg(rx-sp,dS+52-sp,rx,dS+62,0,zt,22,'leg');leg(W-rx+sp,dS+52-sp,W-rx,dS+62,0,zt,22,'leg');
    SW=W-20;SD=D-dS;break;}
  case 'shell':{
    const th=26,C=[[16,H-20],[34,SH+300],[62,SH+110],[130,SH+2],[D*0.55,SH-14],[D-20,SH+8],[D,SH+42]];
    const mid=catmull(C,6);
    strips(mid,th).forEach(q=>side(0,W,q,'frame'));
    if(p.wings){const C2=[[46,SH+330],[70,SH+190],[104,SH+80],[150,SH+22]],m2=catmull(C2,5);
      strips(m2,th).forEach(q=>{side(0,34,q,'frame');side(W-34,W,q,'frame');});}
    if(p.pad)box(40,W-40,150,D-30,SH-10,SH+14,'seat');
    const zt=SH-30,sp=64,fx=76;
    leg(fx-sp*0.5,D-90+sp,fx,D-100,0,zt,36,'leg');leg(W-fx+sp*0.5,D-90+sp,W-fx,D-100,0,zt,36,'leg');
    leg(fx-sp*0.5,150-sp,fx,160,0,zt,36,'leg');leg(W-fx+sp*0.5,150-sp,W-fx,160,0,zt,36,'leg');
    SW=W-60;SD=D-100;break;}
  case 'wishbone':{
    const lw=38,dr=70,cdk=D*0.52,R=(W-60)/2;
    const FL=D-lw/2,RL=dr;
    [[lw/2,FL],[W-lw/2,FL]].forEach(([x,d])=>leg(x,d,x,d,0,SH-10,lw,'leg'));
    [[lw/2,RL],[W-lw/2,RL]].forEach(([x,d])=>leg(x,d+26,x,d,0,SH-10,lw,'leg'));
    box(0,W,FL-lw/2,D,SH-70,SH-18,'frame');box(0,W,dr-lw/2,dr+lw/2,SH-70,SH-18,'frame');
    box(0,lw,dr+lw/2,FL-lw/2,SH-70,SH-18,'frame');box(W-lw,W,dr+lw/2,FL-lw/2,SH-70,SH-18,'frame');
    box(lw,W-lw,dr+lw/2,FL-lw/2,SH-34,SH-22,'seat');
    box(0,lw,dr,FL,170,206,'leg');box(W-lw,W,dr,FL,170,206,'leg');box(0,W,FL-14,FL+14,196,226,'leg');
    const A=[];for(let a=-100;a<=100;a+=12.5){const x=W/2+R*Math.sin(a*D2R),d=cdk-R*Math.cos(a*D2R)*0.9+R*0.12,k=Math.pow(Math.cos(a*0.9*D2R),2);A.push([x,d,SH+170+(H-SH-170-20)*k]);}
    path3(A,30,42,'frame');
    [A[0],A[A.length-1]].forEach(a=>rod([a[0],a[1],SH-18],[a[0],a[1],a[2]],30,30,'frame'));
    const zb=SH-18,zs=SH+230,zt=H-24,sx=W/2;
    frontp([[sx-22,zb],[sx+22,zb],[sx+22,zs],[sx+170,zt],[sx+120,zt],[sx,zs+60],[sx-120,zt],[sx-170,zt],[sx-22,zs]],dr+20,18,'frame');
    SW=W-2*lw;SD=FL-dr;break;}
  case 'cantilever':{
    const sz=22,x0=26,x1=W-26,dB=50;
    const path=fillet([[dB,SH+300],[dB,SH-55],[D-170,SH-55],[D-45,sz/2],[70,sz/2]],55,6);
    tube(path,x0,sz,'leg');tube(path,x1,sz,'leg');
    box(x0-sz/2,x1+sz/2,70-sz/2,70+sz/2,0,sz,'leg');
    pillow(6,W-6,dB-10,D-10,SH-55,SH,'seat',32,6);
    side(10,W-10,backq(dB-34,SH+95,H,50,6*D2R),'back');
    SW=W-20;SD=D-60;break;}
  case 'boucle':{
    const R=W/2,cx=R,cd=R,phi=(360-p.wrap)/2,bt=Math.min(120,R*0.4);
    [[W*0.2,cd*0.7],[W*0.8,cd*0.7],[W*0.2,D*0.85],[W*0.8,D*0.85]].forEach(([x,d])=>cyl(x,d,38,0,SH-120,'leg',14));
    plan(rrect(0,W,0,D,90,5),SH-120,SH,'seat');
    const topH=Math.max(160,(H-SH)*0.5);
    if(p.open){plan(sector(cx,cd,R,R-bt,phi,360-phi,9),H-topH,H,'frame');
      plan(sector(cx,cd,R,R-bt,phi,phi+34,9),SH,H-topH,'frame');plan(sector(cx,cd,R,R-bt,360-phi-34,360-phi,9),SH,H-topH,'frame');}
    else plan(sector(cx,cd,R,R-bt,phi,360-phi,9),SH,H,'frame');
    SW=W-2*bt+20;SD=D-bt;ARM=null;break;}
  case 'cane':{
    const w=30,zb=SH+150,cx=W/2,a=(W-70)/2,b=H-zb,dd=40;
    [34,W-34].forEach(x=>{path3([[x,92,0],[x,60,SH-20],[x,dd+4,zb+20]],w,w,'leg');});
    const arch=[];for(let t=180;t>=0;t-=10)arch.push([cx+a*Math.cos(t*D2R),zb+b*Math.sin(t*D2R)]);
    frontp([[cx-a,zb],...arch,[cx+a,zb]],dd,8,'back');
    fstrip(arch,34,dd,24,'frame');frontp([[cx-a-17,zb-14],[cx+a+17,zb-14],[cx+a+17,zb+14],[cx-a-17,zb+14]],dd,24,'frame');
    box(0,W,D-50,D,SH-46,SH-14,'frame');box(0,W,64,114,SH-46,SH-14,'frame');box(0,46,114,D-50,SH-46,SH-14,'frame');box(W-46,W,114,D-50,SH-46,SH-14,'frame');
    box(46,W-46,114,D-50,SH-34,SH-24,'seat');
    [30,W-30].forEach(x=>leg(x,D-20,x,D-30,0,SH-14,34,'leg'));
    box(26,W-26,D-34,D-14,210,232,'leg');box(26,W-26,84,104,210,232,'leg');box(26,46,104,D-34,210,232,'leg');box(W-46,W-26,104,D-34,210,232,'leg');
    SW=W-80;SD=D-120;break;}
  case 'mesh':{
    const cx=W/2,cd=D*0.5,sw=500,x0=cx-sw/2,x1=cx+sw/2,zs=SH-52;
    base5(cx,cd,Math.min(330,D/2-10),68,100,'leg','accent',26,90);
    cyl(cx,cd,29,100,SH-92,'leg',16);box(cx-110,cx+110,cd-100,cd+110,SH-95,SH-62,'frame');
    plan(rrect(x0,x1,cd-230,cd+235,60,4),zs,SH-30,'frame');pillow(x0+10,x1-10,cd-225,cd+235,SH-34,SH,'seat',50,8);
    const db=cd-245,rk=11*D2R,zb=SH+30,zt=H-(p.headrest?170:20);
    const q=backq(db,zb,zt,26,rk);
    side(x0,x0+32,q,'frame');side(x1-32,x1,q,'frame');
    side(x0+32,x1-32,backq(db+6,zb+40,zt-6,12,rk),'back');
    side(x0,x1,backq(db,zb,zb+40,26,rk),'frame');side(x0,x1,backq(db,zt-40,zt,26,rk),'frame');
    const o=(SH+190-zb)*Math.tan(rk);side(x0+70,x1-70,[[db+26-o,SH+130],[db+52-o,SH+130],[db+52-o,SH+260],[db+26-o,SH+260]],'accent');
    if(p.headrest){const o2=(H-zb)*Math.tan(rk);side(x0+110,x1-110,[[db+4-o2,H-150],[db+44-o2,H-150],[db+44-o2,H],[db+4-o2,H]],'accent');
      rod([cx-60,db-(zt-zb)*Math.tan(rk)+10,zt-20],[cx-60,db-(H-zb)*Math.tan(rk)+10,H-120],18,18,'frame');rod([cx+60,db-(zt-zb)*Math.tan(rk)+10,zt-20],[cx+60,db-(H-zb)*Math.tan(rk)+10,H-120],18,18,'frame');}
    if(p.arms){[x0-34,x1+34].forEach(x=>{rod([x,cd-20,zs],[x,cd-20,SH+205],24,24,'frame');box(x-30,x+30,cd-110,cd+120,SH+205,SH+235,'accent');});
      box(x0-46,x0+6,cd-34,cd-6,zs+8,zs+32,'frame');box(x1-6,x1+46,cd-34,cd-6,zs+8,zs+32,'frame');}
    SW=sw;SD=470;ARM=205;BASER=Math.min(330,D/2-10);break;}
  case 'executive':{
    const cx=W/2,cd=D*0.5,sw=540,x0=cx-sw/2,x1=cx+sw/2,rk=12*D2R;
    base5(cx,cd,Math.min(340,D/2),70,104,'leg','accent',28,90);
    cyl(cx,cd,34,104,SH-120,'leg',16);box(cx-130,cx+130,cd-120,cd+130,SH-125,SH-86,'frame');
    plan(rrect(x0-10,x1+10,cd-250,cd+260,70,5),SH-86,SH-30,'frame');
    pillow(x0,x1,cd-250,cd+260,SH-70,SH+50,'seat',60,9);
    const db=cd-262,zb=SH+30;let z=zb;const bands=[[120,0],[150,0],[150,0],[170,20]];
    const pillow2=(a0,a1,d0,d1,za,zb2,m)=>{plan(rrect(a0,a1,d0,d1,34,4),za,zb2,m);plan(rrect(a0+8,a1-8,d0-8,d1+4,28,4),za+8,zb2-8,m);};
    bands.forEach(([h],i)=>{const o=(z+h/2-zb)*Math.tan(rk),th=96-i*4;pillow2(x0+i*6,x1-i*6,db-o,db-o+th,z,z+h-6,'back');z+=h;});
    const o3=(z+60-zb)*Math.tan(rk);pillow2(cx-170,cx+170,db-o3-10,db-o3+70,z,Math.min(H,z+170),'back');
    [x0-62,x1+62].forEach(x=>{rod([x,cd-40,SH-86],[x,cd-40,SH+215],30,30,'leg');box(x-34,x+34,cd-170,cd+150,SH+215,SH+262,'accent');});
    box(x0-76,x0+4,cd-52,cd-28,SH-86,SH-62,'leg');box(x1-4,x1+76,cd-52,cd-28,SH-86,SH-62,'leg');
    SW=sw;SD=510;ARM=215;BASER=Math.min(340,D/2);break;}
  case 'visitor':{
    const sz=22,x0=24,x1=W-24,dB=60;
    const path=fillet([[dB,SH+300],[dB,SH-60],[D-200,SH-60],[D-55,sz/2],[70,sz/2]],60,6);
    tube(path,x0,sz,'leg');tube(path,x1,sz,'leg');box(x0-sz/2,x1+sz/2,70-sz/2,70+sz/2,0,sz,'leg');
    const arm=fillet([[dB+6,SH-60],[dB+6,SH+215],[D-120,SH+215],[D-120,SH-60]],45,6);
    tube(arm,x0,sz,'leg');tube(arm,x1,sz,'leg');
    box(x0-18,x0+18,dB-8,D-100,SH+215,SH+243,'accent');box(x1-18,x1+18,dB-8,D-100,SH+215,SH+243,'accent');
    pillow(x0+16,x1-16,dB-10,D-20,SH-60,SH,'seat',32,6);
    side(x0+16,x1-16,backq(dB-34,SH+60,H,62,7*D2R),'back');
    SW=W-90;SD=D-90;ARM=215;break;}
  case 'conference':{
    const lw=24,x0=30,x1=W-30,dF=D-45,dR=75;
    [x0,x1].forEach(x=>{leg(x,dF,x,dF,0,SH+210,lw,'leg');leg(x,dR+14,x,dR,0,SH-60,lw,'leg');
      rod([x,dR,SH-60],[x,dR-28,H-30],lw,lw,'leg');rod([x,dR+2,SH+210],[x,dF,SH+210],lw,lw,'leg');});
    box(x0-12,x1+12,dR-12,dR+12,SH-90,SH-62,'leg');box(x0-12,x1+12,dF-12,dF+12,SH-90,SH-62,'leg');
    box(x0-12,x0+12,dR,dF,SH-90,SH-62,'leg');box(x1-12,x1+12,dR,dF,SH-90,SH-62,'leg');
    pillow(x0+8,x1-8,dR-30,dF+30,SH-62,SH+8,'seat',34,6);
    side(x0+16,x1-16,backq(dR-52,SH+120,SH+470,58,6*D2R),'back');
    SW=W-100;SD=D-120;ARM=210;break;}
  case 'wing':{
    const lh=+p.legH,rk=14*D2R,aw=100;
    [[70,D-80],[W-70,D-80],[70,90],[W-70,90]].forEach(([x,d])=>{const sx=x<W/2?-26:26,sd=d>D/2?26:-26;leg(x+sx,d+sd,x,d,0,lh+10,38,'leg');});
    box(0,W,30,D,lh,SH-60,'frame');
    const armP=[[40,lh+60],[D,lh+60],[D,SH+130],[D-14,SH+175],[D-60,SH+196],[120,SH+196],[40,SH+196]];
    side(0,aw,armP,'frame');side(W-aw,W,armP,'frame');
    pillow(aw,W-aw,90,D-4,SH-60,SH,'seat',30,6);
    const db=130,zb=SH-60;side(aw,W-aw,backq(db,zb,H-60,120,rk),'back');
    side(0,W,backq(db+6,SH+150,H-70,112,rk),'back');
    if(p.wings){const o0=(SH+250-zb)*Math.tan(rk),o1=(H-60-zb)*Math.tan(rk);const wq=[[db-o0,SH+250],[db+270-o0,SH+250],[db+250-o1+40,H-110],[db+210-o1,H-52],[db-o1,H-52]];
      side(0,aw+4,wq,'back');side(W-aw-4,W,wq,'back');}
    side(18,W-18,[[db-(H-zb)*Math.tan(rk)+6,H-70],[db+112-(H-zb)*Math.tan(rk)-6,H-70],[db+100-(H-zb)*Math.tan(rk),H-10],[db+10-(H-zb)*Math.tan(rk),H-10]],'back');
    SW=W-2*aw;SD=D-100;ARM=196;break;}
  case 'barrel':{
    const R=W/2,cx=R,cd=D/2,lh=+p.legH,phi=(360-p.wrap)/2,armTop=SH+230,t=125,bw=62;
    const topAt=a=>{const u=Math.cos((a-180)*D2R),k=Math.max(0,Math.min(1,(u-Math.cos(bw*D2R))/(1-Math.cos(bw*D2R)))),s=k*k*(3-2*k);return armTop+(H-armTop)*s;};
    for(let a=phi;a<360-phi-0.1;a+=8){const a1=Math.min(a+8,360-phi);plan(sector(cx,cd,R,R-t,a,a1,6),lh+50,topAt((a+a1)/2),'frame');}
    cyl(cx,cd,R-t+6,lh,SH-100,'frame',28);
    plan(circ(cx,cd,R-t+2,32),SH-100,SH,'seat');
    [[0.28,0.28],[0.72,0.28],[0.28,0.72],[0.72,0.72]].forEach(([u,v])=>leg(W*u+(u<.5?-14:14),D*v+(v<.5?-14:14),W*u,D*v,0,lh+10,40,'leg'));
    SW=2*(R-t)-20;SD=D-t;ARM=armTop-SH;break;}
  case 'scandi':{
    const fw=40,rk=16*D2R;
    const sideFrame=(a,b)=>{
      side(a,b,[[D-100,0],[D-60,0],[D-60,SH+235],[D-100,SH+235]],'frame');
      side(a,b,[[100,SH+215],[D-60,SH+215],[D-60,SH+262],[100,SH+262+22]],'frame');
      side(a,b,[[100,SH-115],[D-60,SH-115],[D-60,SH-70],[100,SH-70]],'frame');
      side(a,b,[[100,0],[140,0],[40-(H-0)*Math.tan(rk)*0.5+60,H],[0-(H-0)*Math.tan(rk)*0.5+60,H]],'frame');
      side(a,b,[[130,120],[D-85,120],[D-85,160],[130,160]],'frame');
    };
    sideFrame(0,fw);sideFrame(W-fw,W);
    box(fw,W-fw,D-100,D-60,SH-115,SH-70,'frame');box(fw,W-fw,100,140,SH-115,SH-70,'frame');
    pillow(fw,W-fw,100,D-62,SH-70,SH+25,'seat',22,7);
    side(fw,W-fw,backq(90,SH+25,SH+390,88,rk),'back');
    SW=W-2*fw;SD=D-170;ARM=240;break;}
  case 'pod':{
    const R=W/2,cx=R,cd=R,zb=140,zc=zb+R,ti=30,tl=20,N=12,ph0=70,STEP=36;
    const phiAt=z=>{const zm=zc+0.18*R,hh=0.62*R,u=(z-zm)/hh;return Math.abs(u)>=1?0:ph0*Math.sqrt(1-u*u);};
    /* the shell is cut into pieces of about 36 degrees (a C-shaped ring cannot be one convex solid; pieces also keep the preview ordering right) */
    const ringPieces=(z0,z1,ro,ri,phi,m)=>{if(ro-ri<1)return;const a0=phi>2?phi:0,a1=phi>2?360-phi:360,n=Math.max(1,Math.ceil((a1-a0)/STEP));
      for(let i=0;i<n;i++)plan(sector(cx,cd,ro,ri,a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n,12),z0,z1,m);};
    for(let i=0;i<N;i++){const z0=zb+2*R*i/N,z1=zb+2*R*(i+1)/N,zm=(z0+z1)/2,ro=Math.sqrt(Math.max(0,R*R-(zm-zc)*(zm-zc))),ri=ro-ti,rl=ri-tl,phi=phiAt(zm);
      if(ro<45)continue;
      if(ri<=8){plan(circ(cx,cd,ro,32),z0,z1,'frame');continue;}
      if(i===N-1){plan(circ(cx,cd,ro,28),z1-ti,z1,'frame');plan(circ(cx,cd,ri,24),z0,z1-ti,'seat');ringPieces(z0,z1-ti,ro,ri,phi,'frame');continue;}
      ringPieces(z0,z1,ro,ri,phi,'frame');if(rl>4)ringPieces(z0,z1,ri,rl,phi,'seat');else plan(circ(cx,cd,ri,24),z0,z1,'seat');}
    plan(circ(cx,cd,R-ti-tl-6,32),zc-0.45*R,zc-0.45*R+110,'seat');
    plan(circ(cx,cd,300,36),0,22,'leg');
    for(let i=0;i<6;i++){const r=200-i*22;plan(circ(cx,cd,r,20),22+(zb-22)*i/6,22+(zb-22)*(i+1)/6+1,'leg');}
    SW=2*(R-ti-tl)-60;SD=R*1.1;BASER=300;break;}
  case 'barstool':{
    const cx=W/2,cd=D/2,zt=SH-72,sp=56,ins=70;
    plan(rrect(0,W,0,D,110,5),SH-60,SH,'seat');plan(rrect(30,W-30,30,D-30,80,4),SH-72,SH-60,'leg');
    plan(sector(cx,cd,W/2,W/2-44,115,245,9),SH,SH+(+p.bh),'back');
    plan(sector(cx,cd,W/2-4,W/2-48,100,115,9),SH,SH+(+p.bh)*0.7,'back');plan(sector(cx,cd,W/2-4,W/2-48,245,260,9),SH,SH+(+p.bh)*0.7,'back');
    const fx=ins,fd=D-ins,rd0=ins;
    [[fx,fd,-1,1],[W-fx,fd,1,1],[fx,rd0,-1,-1],[W-fx,rd0,1,-1]].forEach(([x,d,sx,sd])=>leg(x+sx*sp,d+sd*sp,x,d,0,zt,24,'leg'));
    const fz=+p.foot;
    const e=(f)=>sp*(1-f/zt);
    box(fx-e(fz),W-fx+e(fz),fd+e(fz)-9,fd+e(fz)+9,fz,fz+18,'leg');box(fx-e(fz),W-fx+e(fz),rd0-e(fz)-9,rd0-e(fz)+9,fz,fz+18,'leg');
    box(fx-e(fz)-9,fx-e(fz)+9,rd0-e(fz),fd+e(fz),fz,fz+18,'leg');box(W-fx+e(fz)-9,W-fx+e(fz)+9,rd0-e(fz),fd+e(fz),fz,fz+18,'leg');
    SW=W-40;SD=D-40;break;}
  case 'counter':{
    const rnd=p.shape==='round',zt=SH-30,ins=34,lw=20;
    if(rnd){plan(circ(W/2,D/2,W/2,28),SH-30,SH,'seat');}else plan(rrect(0,W,0,D,14,3),SH-30,SH,'seat');
    const xs=[ins,W-ins],ds=[ins,D-ins];
    xs.forEach(x=>ds.forEach(d=>leg(x,d,x,d,0,zt,lw,'leg')));
    box(ins-lw/2,W-ins+lw/2,ins-lw/2,ins+lw/2,zt-50,zt,'leg');box(ins-lw/2,W-ins+lw/2,D-ins-lw/2,D-ins+lw/2,zt-50,zt,'leg');
    box(ins-lw/2,ins+lw/2,ins,D-ins,zt-50,zt,'leg');box(W-ins-lw/2,W-ins+lw/2,ins,D-ins,zt-50,zt,'leg');
    const levels=[+p.foot];if((+p.rungs)>1)levels.push(+p.foot+(zt-(+p.foot))*0.55);
    levels.forEach(z=>{box(ins-lw/2,W-ins+lw/2,ins-lw/2,ins+lw/2,z,z+lw,'leg');box(ins-lw/2,W-ins+lw/2,D-ins-lw/2,D-ins+lw/2,z,z+lw,'leg');
      box(ins-lw/2,ins+lw/2,ins,D-ins,z,z+lw,'leg');box(W-ins-lw/2,W-ins+lw/2,ins,D-ins,z,z+lw,'leg');});
    SW=W;SD=D;break;}
  case 'pouf':{
    const rnd=p.shape!=='square',zb=30,c=Math.min(46,H*0.14),n=12,cx=W/2,cd=D/2;
    const body=(z0,z1,zm)=>{const e=Math.min(zm-zb,H-zm);return e<c?c-Math.sqrt(Math.max(0,c*c-(c-e)*(c-e))):0;};
    for(let i=0;i<n;i++){const z0=zb+(H-zb)*i/n,z1=zb+(H-zb)*(i+1)/n,zm=(z0+z1)/2,ins=body(z0,z1,zm);
      if(rnd)plan(circ(cx,cd,W/2-ins,40),z0,z1,'seat');else plan(rrect(ins,W-ins,ins,D-ins,50,4),z0,z1,'seat');}
    if(rnd)plan(circ(cx,cd,W/2-34,36),0,zb,'frame');else plan(rrect(30,W-30,30,D-30,44,4),0,zb,'frame');
    if(p.piping){const zm=(H+zb)/2;if(rnd)plan(circ(cx,cd,W/2+2,40),zm-5,zm+5,'accent');else plan(rrect(-2,W+2,-2,D+2,52,4),zm-5,zm+5,'accent');}
    SW=W;SD=D;break;}
  case 'stackable':{
    const lw=20,sp=34,rk=10*D2R,dB=70,zb=SH+12;
    plan(rrect(0,W,dB-10,D,60,5),SH-14,SH,'frame');
    const o=(z)=>(z-zb)*Math.tan(rk),Q=(za,zz)=>[[dB-o(za),za],[dB+12-o(za),za],[dB+12-o(zz),zz],[dB-o(zz),zz]];
    const sy=H-96,sz=H-60,sx0=W/2-72,sx1=W/2+72;
    side(0,W,Q(zb,sy),'frame');side(0,W,Q(sz,H),'frame');side(0,sx0,Q(sy,sz),'frame');side(sx1,W,Q(sy,sz),'frame');
    side(0,W,[[dB-6,SH-14],[dB+14,SH-14],[dB+14,zb+10],[dB-o(zb+10)+0,zb+10]],'frame');
    const zt=SH-14,fx=36,fd=D-46,rd0=dB+26;
    [[fx,fd,-1,1],[W-fx,fd,1,1],[fx,rd0,-1,-1],[W-fx,rd0,1,-1]].forEach(([x,d,sx,sd])=>leg(x+sx*sp*0.5,d+sd*sp,x,d,0,zt,lw,'leg'));
    if(p.stretch){[fx,W-fx].forEach((x,i)=>{const sx=i?1:-1,h=190,e=sp*(1-h/zt);box(x+sx*e*0.5-lw/2,x+sx*e*0.5+lw/2,rd0-e,fd+e,h,h+lw,'leg');});}
    SW=W-40;SD=D-dB;break;}
  case 'gaming':{
    const cx=W/2,cd=D*0.5,sw=500,x0=cx-sw/2,x1=cx+sw/2,rk=12*D2R,zs=SH-60;
    base5(cx,cd,Math.min(340,D/2),70,104,'leg','frame',30,90);
    cyl(cx,cd,34,104,SH-95,'leg',16);box(cx-120,cx+120,cd-110,cd+120,SH-98,SH-64,'frame');
    plan(rrect(x0,x1,cd-250,cd+240,50,4),zs,SH-20,'frame');pillow(x0+60,x1-60,cd-235,cd+240,SH-24,SH+18,'seat',30,6);
    box(x0-6,x0+66,cd-240,cd+250,SH-20,SH+80,'accent');box(x1-66,x1+6,cd-240,cd+250,SH-20,SH+80,'accent');
    const db=cd-262,zb=SH+30,ztp=H-120;
    stackBack('back',zb,ztp,x0,x1,db,86,rk,60,12,z=>(z-zb)/(ztp-zb)*45);
    const Qb=(za,zz,t)=>{const o0=(za-zb)*Math.tan(rk),o1=(zz-zb)*Math.tan(rk);return[[db-o0-52,za],[db+t-o0-52,za],[db+t-o1-52,zz],[db-o1-52,zz]];};
    side(x0-10,x0+72,Qb(zb,ztp-20,110),'accent');side(x1-72,x1+10,Qb(zb,ztp-20,110),'accent');
    side(x0+20,x1-20,Qb(ztp-20,ztp+30,60).map(q=>[q[0]+52,q[1]]),'back');
    const oH=(H-zb)*Math.tan(rk);
    side(cx-120,cx+120,[[db-oH-6,H-190],[db-oH+66,H-190],[db-oH+58,H],[db-oH-14,H]],'accent');
    const oL=(SH+190-zb)*Math.tan(rk);side(cx-110,cx+110,[[db-oL+66,SH+120],[db-oL+120,SH+130],[db-oL+120,SH+250],[db-oL+66,SH+260]],'accent');
    [x0-62,x1+62].forEach(x=>{rod([x,cd-30,zs+10],[x,cd-30,SH+215],26,26,'frame');box(x-34,x+34,cd-110,cd+120,SH+215,SH+255,'accent');});
    box(x0-62,x0+8,cd-44,cd-16,zs+4,zs+30,'frame');box(x1-8,x1+62,cd-44,cd-16,zs+4,zs+30,'frame');
    SW=sw-70;SD=480;ARM=215;BASER=Math.min(340,D/2);break;}
  case 'bench':{
    const lw=28,rk=8*D2R,legsN=W>1300?3:2,sp=p.legs==='splayed'?30:0,zt=SH-86;
    pillow(0,W,40,D,SH-86,SH,'seat',26,7);
    side(10,W-10,backq(26,SH+10,H,62,rk),'back');
    box(10,W-10,D-60,D-34,SH-118,SH-86,'leg');box(10,W-10,70,96,SH-118,SH-86,'leg');box(10,36,70,D-34,SH-118,SH-86,'leg');box(W-36,W-10,70,D-34,SH-118,SH-86,'leg');
    const xs=legsN===2?[60,W-60]:[60,W/2,W-60];
    xs.forEach((x,i)=>{const sx=i===0?-1:(i===xs.length-1?1:0);leg(x+sx*sp,D-52+sp,x,D-60,0,zt-32,lw,'leg');leg(x+sx*sp,84-sp,x,96,0,zt-32,lw,'leg');});
    [xs[0],xs[xs.length-1]].forEach(x=>rod([x,92,zt-32],[x,40,SH+200],18,18,'leg'));
    SW=W;SD=D-40;break;}
  }
  /* ================================================================ finish ================================================================ */
  /* shift: min x = 0, back-most y = 0 */
  let mnx=1e9,mxy=-1e9,mxx=-1e9,mny=1e9,mxz=-1e9,mnz=1e9;
  S.forEach(s=>EVRender.allPoints(s).forEach(q=>{mnx=Math.min(mnx,q[0]);mxx=Math.max(mxx,q[0]);mxy=Math.max(mxy,q[1]);mny=Math.min(mny,q[1]);mxz=Math.max(mxz,q[2]);mnz=Math.min(mnz,q[2]);}));
  const sx=-mnx,sy=-mxy;
  S.forEach(s=>{if(s.k==='plan')s.poly=s.poly.map(q=>[rd(q[0]+sx),rd(q[1]+sy)]);else{s.p0=[rd(s.p0[0]+sx),rd(s.p0[1]+sy)];s.p1=[rd(s.p1[0]+sx),rd(s.p1[1]+sy)];}});
  const mats={};SLOTS.forEach(sl=>{mats[sl]={fin:p[sl+'Fin'],hex:p[sl+'Hex']};});
  Object.assign(info,{W:rd(mxx-mnx),D:rd(mxy-mny),H:rd(mxz),zmin:rd(mnz),SH,seatW:SW,seatD:SD,backH:rd(mxz-SH),arm:ARM,baseR:BASER,solids:S.length});
  return{solids:S,mats,info,params:p};
}
const colors=res=>{const c={};SLOTS.forEach(s=>{c[s]=res.mats[s].hex;});return c;};
root.ChairGeom={TYPES,SLOTS,SLOTL,FINH,FINN,DEF,defaults,generate,colors};
})(typeof window!=='undefined'?window:globalThis);
