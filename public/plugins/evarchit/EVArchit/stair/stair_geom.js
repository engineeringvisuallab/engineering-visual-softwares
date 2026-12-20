/* EV-Stair geometry + preview renderer. Shared by stair.html, manual.html and (as JSON) the Ruby builder.
   Everything is in millimetres. Output = list of solids:
     {k:'plan', poly:[[x,y],..], z0, z1, m, g}                 plan polygon extruded from z0 to z1
     {k:'vert', p0:[x,y], p1:[x,y], prof:[[s,z],..], th, m, g}  vertical-plane profile (s along p0->p1) extruded th (centred)
   m = material slot: tread | riser | struct | rail | glass | wall.   g = loft section ('A','B','C') or undefined. */
(function(root){
'use strict';
const D2R=Math.PI/180;
const rd=v=>Math.round(v*10)/10;
const TYPES=[['straight','Straight flight'],['l_landing','L-shape with landing'],['u_landing','U-shape with landing'],['winder','L-shape with winders'],['spiral','Spiral stair'],['helical','Helical (curved) stair'],['floating','Floating (cantilever)'],['loft','Folding loft ladder']];

function defaults(type){
  const b={type,H:3000,W:1000,maxR:175,T:280,nose:25,tt:40,riser:'closed',support:'stringer',rail:'baluster',railSide:'both',turn:'left',hh:900,
    treadFin:'oak',treadHex:'#B98B5A',riserFin:'painted',riserHex:'#F2F2EE',structFin:'concrete',structHex:'#A8A8A4',railFin:'steel',railHex:'#2B2F33',wallHex:'#E4DDD0',
    floor:true,D:1600,post:114,da:27.5,rIn:800,OW:600,angle:65,wallT:250,openTime:6};
  switch(type){
    case 'u_landing': b.W=900; break;
    case 'spiral': Object.assign(b,{maxR:200,support:'none',riser:'open',structFin:'steel',structHex:'#2B2F33',rail:'rod',treadFin:'oak'}); break;
    case 'helical': Object.assign(b,{support:'slab',T:300,tt:30,rail:'glass',W:1000,structFin:'concrete',treadFin:'stone',treadHex:'#9A8F80'}); break;
    case 'floating': Object.assign(b,{support:'none',riser:'open',tt:70,rail:'glass',railSide:'right',treadFin:'oak'}); break;
    case 'loft': Object.assign(b,{H:2600,rail:'none'}); break;
  }
  return b;
}

function dedupe(P){const o=[];for(const p of P){const l=o[o.length-1];if(!l||Math.hypot(p[0]-l[0],p[1]-l[1])>0.5)o.push(p);}
  while(o.length>1&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.5)o.pop();return o;}
function area2(P){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;}
function clipZ(P,zmin){const out=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ia=a[1]>=zmin-1e-9,ib=b[1]>=zmin-1e-9;
  if(ia)out.push(a);if(ia!==ib){const t=(zmin-a[1])/(b[1]-a[1]);out.push([a[0]+t*(b[0]-a[0]),zmin]);}}return out;}
const sq=(c,r)=>[[c[0]-r,c[1]-r],[c[0]+r,c[1]-r],[c[0]+r,c[1]+r],[c[0]-r,c[1]+r]];

function generate(pp){
  const p=Object.assign(defaults(pp.type),pp), S=[], info={type:p.type};
  const plan=(poly,z0,z1,m,g)=>{poly=dedupe(poly);if(poly.length<3||Math.abs(area2(poly))<4||z1-z0<0.5)return;
    const o={k:'plan',poly:poly.map(q=>[rd(q[0]),rd(q[1])]),z0:rd(z0),z1:rd(z1),m};if(g)o.g=g;S.push(o);};
  const vert=(p0,p1,prof,th,m,g)=>{prof=dedupe(prof);if(prof.length<3||Math.hypot(p1[0]-p0[0],p1[1]-p0[1])<1||Math.abs(area2(prof))<4)return;
    const o={k:'vert',p0:[rd(p0[0]),rd(p0[1])],p1:[rd(p1[0]),rd(p1[1])],prof:prof.map(q=>[rd(q[0]),rd(q[1])]),th:rd(th),m};if(g)o.g=g;S.push(o);};
  const Fr=(ox,oy,ang)=>{const c=Math.cos(ang),s=Math.sin(ang);return{ox,oy,ang,m:(a,b)=>[ox+a*c-b*s,oy+a*s+b*c]};};
  const H=+p.H,W=+p.W,T=+p.T,nose=+p.nose,tt=+p.tt,hh=+p.hh;
  const sideL=p.railSide==='both'||p.railSide==='left', sideR=p.railSide==='both'||p.railSide==='right';
  const hasRail=p.rail!=='none';
  let N=Math.max(3,Math.ceil(H/p.maxR)), R=H/N; const alpha=Math.atan(R/T), cosA=Math.cos(alpha);
  Object.assign(info,{N,R,T,alpha:alpha/D2R,blondel:2*R+T});

  /* handrail + balusters / glass / rods along a straight plan segment */
  function railSeg(A,B,zline,zbase,zpost,style){
    const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<1)return;
    const ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,pt=s=>[A[0]+ux*s,A[1]+uy*s],hr=40,zr=s=>zline(s)+hh-hr;
    vert(A,B,[[0,zr(0)],[L,zr(L)],[L,zr(L)+hr],[0,zr(0)+hr]],45,'rail');
    if(style==='baluster'){const nb=Math.max(1,Math.round(L/110));for(let j=0;j<nb;j++){const s=(j+.5)*L/nb;plan(sq(pt(s),8),zbase(s),zr(s)+4,'rail');}}
    else if(style==='rod'){[.25,.5,.75].forEach(f=>{const a=s=>zline(s)+f*(hh-hr);vert(A,B,[[0,a(0)],[L,a(L)],[L,a(L)+16],[0,a(0)+16]],16,'rail');});
      const np=Math.max(1,Math.round(L/900));for(let j=0;j<=np;j++){const s=j*L/np;plan(sq(pt(s),12),zpost(s),zr(s)+4,'rail');}}
    else if(style==='glass'){vert(A,B,[[0,zline(0)-120],[L,zline(L)-120],[L,zr(L)],[0,zr(0)]],12,'glass');}
    [0,L].forEach(s=>plan(sq(pt(s),25),zpost(s),zr(s)+hr,'rail'));
  }

  /* one straight flight: n risers, n-1 treads, last riser leads to the landing/floor at z0+nR */
  function flight(F,z0,n,o){
    const rect=(s0,s1,t0,t1,za,zb,m)=>plan([F.m(s0,t0),F.m(s1,t0),F.m(s1,t1),F.m(s0,t1)],za,zb,m);
    const t0=o.floating?-100:0, support=o.support;
    for(let k=1;k<=n;k++){
      if(o.riser==='closed'&&support!=='none'&&support!=='slab')rect((k-1)*T,(k-1)*T+20,0,W,z0+(k-1)*R,z0+k*R,'riser');
      if(k<=n-1)rect((k-1)*T-nose,k*T,t0,W,z0+k*R-tt,z0+k*R,'tread');
    }
    const saw=lower=>{const P=[[0,z0]];for(let k=1;k<=n-1;k++){P.push([(k-1)*T,z0+k*R-lower]);P.push([k*T,z0+k*R-lower]);}P.push([(n-1)*T,z0+n*R-lower]);return P;};
    const bottom=(vo,zmin)=>{const se=(n-1)*T,ze=z0+(n-1)*R-vo;if(ze>=z0){return[[se,ze],[Math.min(vo*T/R,se),z0],[0,z0]];}return[[se,z0],[0,z0]];};
    const zmin=o.zmin;
    if(support==='stringer'){const sT=45,vo=190/cosA;[0,W-sT].forEach(t=>{const P=clipZ(saw(0).concat(bottom(vo)),zmin);vert(F.m(0,t+sT/2),F.m((n-1)*T,t+sT/2),P,sT,'struct');});}
    else if(support==='slab'){const vo=150/cosA,P=clipZ(saw(tt).concat(bottom(vo)),zmin);vert(F.m(0,W/2),F.m((n-1)*T,W/2),P,W,'struct');}
    else if(support==='center'){const vo=220/cosA,top=s=>z0+(R/T)*s-tt-8,se=(n-1)*T+T*0.6;
      const P=clipZ([[0,top(0)],[se,top(se)],[se,top(se)-vo],[0,top(0)-vo]],zmin);vert(F.m(0,W/2),F.m(se,W/2),P,120,'struct');}
    if(hasRail&&!o.noRail){
      const zline=s=>z0+R+(R/T)*s, zbase=s=>z0+Math.min(Math.floor(s/T+1e-6)+1,n)*R, zpost=s=>s<1?z0:zbase(s)-R;
      const L=(n-1)*T,doSide=(t)=>railSeg(F.m(0,t),F.m(L,t),zline,zbase,zpost,p.rail);
      if(o.sides[0])doSide(W-22);if(o.sides[1])doSide(22);
    }
  }
  const landing=(F,s0,s1,t0,t1,z,support)=>{
    const rect=(a,b,c,d,za,zb,m)=>plan([F.m(a,c),F.m(b,c),F.m(b,d),F.m(a,d)],za,zb,m);
    if(support==='slab')rect(s0,s1,t0,t1,0,z-tt,'struct');
    else{rect(s0,s1,t0,t1,z-150,z-tt,'struct');[[s0+60,t0+60],[s1-60,t0+60],[s0+60,t1-60],[s1-60,t1-60]].forEach(c=>plan(sq(F.m(c[0],c[1]),50),0,z-150,'struct'));}
    rect(s0,s1,t0,t1,z-tt,z,'tread');
  };
  const edgeRail=(F,a,b,z)=>{if(!hasRail)return;railSeg(F.m(a[0],a[1]),F.m(b[0],b[1]),()=>z,()=>z,()=>z-150,p.rail);};
  const topFloor=(F,s0,z,t0=-300,t1=W+300)=>{if(p.floor)plan([F.m(s0,t0),F.m(s0+900,t0),F.m(s0+900,t1),F.m(s0,t1)],z-150,z,'struct');};

  /* mirror the whole stair for a right turn (x -> W - x) and swap rail sides */
  let mirror=false;
  const sides=[sideL,sideR];
  const mir=(p.turn==='right'&&['l_landing','u_landing','winder','helical','spiral'].includes(p.type));
  const SD=mir?[sideR,sideL]:sides;

  switch(p.type){
    case 'straight':{
      const F=Fr(W,0,Math.PI/2);flight(F,0,N,{support:p.support,riser:p.riser,sides:SD,zmin:0});topFloor(F,(N-1)*T,N*R);
      Object.assign(info,{run:(N-1)*T,length:(N-1)*T+900});break;}
    case 'l_landing':{
      const n1=Math.round(N/2),n2=N-n1,F1=Fr(W,0,Math.PI/2),S0=(n1-1)*T,z1=n1*R;
      flight(F1,0,n1,{support:p.support,riser:p.riser,sides:SD,zmin:0});landing(F1,S0,S0+W,0,W,z1,p.support);
      const F2=Fr(...F1.m(S0+W,W),Math.PI);flight(F2,z1,n2,{support:p.support,riser:p.riser,sides:SD,zmin:z1-150});topFloor(F2,(n2-1)*T,N*R);
      if(SD[1]){edgeRail(F1,[S0,0],[S0+W,0],z1);edgeRail(F1,[S0+W,0],[S0+W,W],z1);}
      if(SD[0]&&false){}
      info.run=S0+W+(n2-1)*T;break;}
    case 'u_landing':{
      const g=100,n1=Math.round(N/2),n2=N-n1,F1=Fr(W,0,Math.PI/2),S0=(n1-1)*T,z1=n1*R;
      flight(F1,0,n1,{support:p.support,riser:p.riser,sides:SD,zmin:0});landing(F1,S0,S0+W,0,2*W+g,z1,p.support);
      const F2=Fr(...F1.m(S0+W,2*W+g),3*Math.PI/2);flight(F2,z1,n2,{support:p.support,riser:p.riser,sides:SD,zmin:z1-150});topFloor(F2,(n2-1)*T,N*R);
      if(SD[1]){edgeRail(F1,[S0,0],[S0+W,0],z1);}
      if(SD[1]||SD[0]){edgeRail(F1,[S0+W,0],[S0+W,2*W+g],z1);}
      if(SD[0]){edgeRail(F1,[S0+W,2*W+g],[S0,2*W+g],z1);}
      info.run=S0+W;info.width2=2*W+g;break;}
    case 'winder':{
      const nn=Math.max(2,Math.floor((N-2)/2)),n2=N-2-nn,F1=Fr(W,0,Math.PI/2),S0=(nn-1)*T,z0w=nn*R,z1=(nn+2)*R;
      flight(F1,0,nn,{support:p.support==='slab'?'stringer':p.support,riser:p.riser,sides:SD,zmin:0,noRailEnd:true});
      const Pc=[S0,W],B=ph=>{const sn=Math.sin(ph),cs=Math.cos(ph),lam=Math.min(cs>1e-9?W/cs:1e9,sn>1e-9?W/sn:1e9);return[Pc[0]+lam*sn,Pc[1]-lam*cs];};
      for(let k=1;k<=3;k++){const a=(k-1)*30*D2R,b=k*30*D2R,pts=[Pc,B(a)];if(a<Math.PI/4-1e-6&&b>Math.PI/4+1e-6)pts.push([S0+W,0]);pts.push(B(b));
        const z=z0w+(k-1)*R;plan(pts.map(q=>F1.m(q[0],q[1])),z-R-20,z,'tread');}
      [[S0,0],[S0+W,0],[S0+W,W]].forEach(c=>{const q=F1.m(c[0]-(c[0]>S0?60:-60)*0-0,c[1]);});
      [[S0+60,60],[S0+W-60,60],[S0+W-60,W-60]].forEach(c=>plan(sq(F1.m(c[0],c[1]),50),0,z0w-R-20,'struct'));
      const F2=Fr(...F1.m(S0+W,W),Math.PI);flight(F2,z1,n2,{support:p.support==='slab'?'stringer':p.support,riser:p.riser,sides:SD,zmin:z1-R-150});topFloor(F2,(n2-1)*T,N*R);
      if(SD[1]){edgeRail(F1,[S0,0],[S0+W,0],z0w);edgeRail(F1,[S0+W,0],[S0+W,W],z0w+2*R);}
      info.run=S0+W+(n2-1)*T;info.winders=3;break;}
    case 'spiral':{
      const ro=p.D/2,ri=p.post/2,da=p.da*D2R,dir=mir?-1:1,th0=-Math.PI/2;N=Math.max(3,Math.ceil(H/p.maxR));R=H/N;info.N=N;info.R=R;
      const pol=(a0,a1,r0,r1)=>{const n=Math.max(2,Math.ceil(Math.abs(a1-a0)/(10*D2R))),P=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;P.push([r1*Math.cos(a),r1*Math.sin(a)]);}
        for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n;P.push([r0*Math.cos(a),r0*Math.sin(a)]);}return P;};
      const circ=(r,n=16)=>Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
      plan(circ(ri),0,N*R+hh,'struct');
      const tops=[];
      for(let k=1;k<=N-1;k++){const a0=th0+dir*(k-1)*da,a1=th0+dir*k*da;plan(pol(a0,a1,ri,ro),k*R-tt,k*R,'tread');
        if(p.riser==='closed'){const c=Math.cos(a0),s=Math.sin(a0);plan([[ri*c,ri*s],[ro*c,ro*s],[ro*c+dir*(-s)*18,ro*s+dir*c*18],[ri*c+dir*(-s)*18,ri*s+dir*c*18]],(k-1)*R,k*R,'riser');}
        const am=(a0+a1)/2;tops.push({pt:[(ro-18)*Math.cos(am),(ro-18)*Math.sin(am)],z:k*R});}
      const aEnd=th0+dir*(N-1)*da,aL=aEnd+dir*Math.PI/2;
      plan([[0,0]].concat(pol(aEnd,aL,0.01,ro).slice(0,Math.ceil(Math.PI/2/(10*D2R))+1)),N*R-100,N*R,'tread');
      if(hasRail){const q=tops.slice();const nl=5;for(let i=0;i<=nl;i++){const a=aEnd+dir*Math.PI/2*i/nl;q.push({pt:[(ro-18)*Math.cos(a),(ro-18)*Math.sin(a)],z:N*R});}
        q.forEach((c,i)=>{plan(sq(c.pt,8),c.z,c.z+hh,'rail');if(i>0){const a=q[i-1],L=Math.hypot(c.pt[0]-a.pt[0],c.pt[1]-a.pt[1]),zr=z=>z+hh-40;
          vert(a.pt,c.pt,[[0,zr(a.z)],[L,zr(c.z)],[L,zr(c.z)+40],[0,zr(a.z)+40]],45,'rail');}});}
      info.run=p.D;info.length=p.D;break;}
    case 'helical':{
      const ri=+p.rIn,ro=ri+W,rm=(ri+ro)/2,da=T/rm,dir=mir?-1:1,th0=-Math.PI/2;
      const pol=(a0,a1,r0,r1)=>{const n=Math.max(2,Math.ceil(Math.abs(a1-a0)/(8*D2R))),P=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;P.push([r1*Math.cos(a),r1*Math.sin(a)]);}
        for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n;P.push([r0*Math.cos(a),r0*Math.sin(a)]);}return P;};
      const tOut=[],tIn=[];
      for(let k=1;k<=N-1;k++){const a0=th0+dir*(k-1)*da,a1=th0+dir*k*da;plan(pol(a0,a1,ri,ro),Math.max(0,(k-1)*R-150),k*R,'struct');
        plan(pol(a0,a1,ri,ro),k*R-tt,k*R,'tread');const am=(a0+a1)/2;tOut.push({pt:[(ro-18)*Math.cos(am),(ro-18)*Math.sin(am)],z:k*R});tIn.push({pt:[(ri+18)*Math.cos(am),(ri+18)*Math.sin(am)],z:k*R});}
      const aEnd=th0+dir*(N-1)*da,aL=aEnd+dir*70*D2R;plan(pol(aEnd,aL,ri,ro),N*R-150,N*R,'struct');
      if(hasRail){const side=(arr,rr,on)=>{if(!on)return;const q=arr.slice();for(let i=1;i<=4;i++){const a=aEnd+dir*70*D2R*i/4;q.push({pt:[rr*Math.cos(a),rr*Math.sin(a)],z:N*R});}
        q.forEach((c,i)=>{if(p.rail==='baluster')plan(sq(c.pt,8),c.z,c.z+hh,'rail');if(i>0){const a=q[i-1],L=Math.hypot(c.pt[0]-a.pt[0],c.pt[1]-a.pt[1]),zr=z=>z+hh-40;
          if(p.rail==='glass')vert(a.pt,c.pt,[[0,a.z+30],[L,c.z+30],[L,zr(c.z)],[0,zr(a.z)]],12,'glass');
          vert(a.pt,c.pt,[[0,zr(a.z)],[L,zr(c.z)],[L,zr(c.z)+40],[0,zr(a.z)+40]],45,'rail');}});};
        const innerOn=mir?sideR:sideL,outerOn=mir?sideL:sideR;side(tOut,ro-18,outerOn);side(tIn,ri+18,innerOn);}
      info.run=2*ro;info.arc=(N-1)*da/D2R;break;}
    case 'floating':{
      const F=Fr(W,0,Math.PI/2),wT=+p.wallT,n=N;
      for(let k=1;k<=n-1;k++)plan([F.m((k-1)*T-nose,0),F.m(k*T,0),F.m(k*T,W+100),F.m((k-1)*T-nose,W+100)],k*R-tt,k*R,'tread');
      plan([F.m(-300,W),F.m((n-1)*T+900,W),F.m((n-1)*T+900,W+wT),F.m(-300,W+wT)],0,H+1000,'wall');
      if(hasRail&&sideR){const zline=s=>R+(R/T)*s,L=(n-1)*T;railSeg(F.m(0,22),F.m(L,22),zline,s=>Math.min(Math.floor(s/T+1e-6)+1,n)*R,s=>s<1?0:Math.min(Math.floor(s/T+1e-6)+1,n)*R-R,p.rail);}
      topFloor(F,(n-1)*T,N*R,-300,W+wT);info.run=(N-1)*T;break;}
    case 'loft':{
      const a=p.angle*D2R,Lt=H/Math.sin(a),s=Lt/3,Y2=Lt*Math.cos(a),OW=+p.OW,t=90,gp=10,OL=s+150;
      ['A','B','C'].forEach((g,i)=>{const yA=Y2-(i+1)*s,yB=Y2-i*s;
        [[0,45],[OW-45,OW]].forEach(xx=>plan([[xx[0],yA],[xx[1],yA],[xx[1],yB],[xx[0],yB]],H,H+t,'struct',g));
        const nr=Math.max(2,Math.round(s/270));for(let r=0;r<nr;r++){const yc=yB-(r+.5)*s/nr;plan([[45,yc-35],[OW-45,yc-35],[OW-45,yc+35],[45,yc+35]],H+t-25,H+t,'tread',g);}});
      const hx0=-30,hx1=OW+30,hy0=Y2-OL,hy1=Y2,M=500;
      [[hx0-M,hx0,hy0-M,hy1+M],[hx1,hx1+M,hy0-M,hy1+M],[hx0,hx1,hy0-M,hy0],[hx0,hx1,hy1,hy1+M]].forEach(r=>plan([[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]],H,H+120,'wall'));
      info.loft={Y2,H,alpha:a,s,t,g:gp,zh1:H+t+gp/2,zh2:H-gp/2,OL,OW,Lt};info.run=Y2;info.length=Lt;info.rungs=3*Math.max(2,Math.round(s/270));
      info.N=info.rungs;info.R=H/info.rungs;info.T=0;break;}
  }
  info.height=H;info.width=p.type==='loft'?+p.OW:W;
  if(mir&&p.type!=='spiral'&&p.type!=='helical'){S.forEach(o=>{const f=q=>[W-q[0],q[1]];if(o.k==='plan')o.poly=o.poly.map(f);else{o.p0=f(o.p0);o.p1=f(o.p1);}});}
  else if(mir){/* spiral / helical already turned by dir */}
  return{solids:S,info,params:p};
}

/* ---------- preview renderer: isometric (camera at +x,-y,+z) or plan ---------- */
const mulT=(A,B)=>{const C=[];for(let i=0;i<3;i++){C.push([]);for(let j=0;j<4;j++){C[i][j]=A[i][0]*B[0][j]+A[i][1]*B[1][j]+A[i][2]*B[2][j]+(j===3?A[i][3]:0);}}return C;};
const IDT=[[1,0,0,0],[0,1,0,0],[0,0,1,0]];
const rotX=(py,pz,a)=>{const c=Math.cos(a),s=Math.sin(a);return[[1,0,0,0],[0,c,-s,py-(c*py-s*pz)],[0,s,c,pz-(s*py+c*pz)]];};
const applyT=(M,q)=>[M[0][0]*q[0]+M[0][1]*q[1]+M[0][2]*q[2]+M[0][3],M[1][0]*q[0]+M[1][1]*q[1]+M[1][2]*q[2]+M[1][3],M[2][0]*q[0]+M[2][1]*q[1]+M[2][2]*q[2]+M[2][3]];
const rotN=(M,n)=>[M[0][0]*n[0]+M[0][1]*n[1]+M[0][2]*n[2],M[1][0]*n[0]+M[1][1]*n[1]+M[1][2]*n[2],M[2][0]*n[0]+M[2][1]*n[1]+M[2][2]*n[2]];
function loftPose(L,f){const TA=rotX(L.Y2,L.H,L.alpha*f),TB=mulT(TA,rotX(L.Y2-L.s,L.zh1,-Math.PI*(1-f))),TC=mulT(TB,rotX(L.Y2-2*L.s,L.zh2,Math.PI*(1-f)));return{A:TA,B:TB,C:TC};}

function facesOf(s){
  const F=[];
  if(s.k==='plan'){const P=s.poly,n=P.length,sg=area2(P)>0?1:-1;
    F.push({p:P.map(q=>[q[0],q[1],s.z1]),n:[0,0,1]});F.push({p:P.map(q=>[q[0],q[1],s.z0]).reverse(),n:[0,0,-1]});
    for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;F.push({p:[[a[0],a[1],s.z0],[b[0],b[1],s.z0],[b[0],b[1],s.z1],[a[0],a[1],s.z1]],n:[sg*dy/l,-sg*dx/l,0]});}
  }else{const dx=s.p1[0]-s.p0[0],dy=s.p1[1]-s.p0[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy,ny=ux,h=s.th/2,Q=s.prof,n=Q.length,sg=area2(Q)>0?1:-1;
    const A=q=>[s.p0[0]+q[0]*ux-h*nx,s.p0[1]+q[0]*uy-h*ny,q[1]],B=q=>[s.p0[0]+q[0]*ux+h*nx,s.p0[1]+q[0]*uy+h*ny,q[1]];
    F.push({p:Q.map(B),n:[nx,ny,0]});F.push({p:Q.map(A).reverse(),n:[-nx,-ny,0]});
    for(let i=0;i<n;i++){const a=Q[i],b=Q[(i+1)%n],ds=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(ds,dz)||1,ns=sg*dz/l,nz=-sg*ds/l;F.push({p:[A(a),A(b),B(b),B(a)],n:[ns*ux,ns*uy,nz]});}}
  return F;
}
const hexRGB=h=>{h=h.replace('#','');return[parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)];};
const shade=(hex,f)=>{const c=hexRGB(hex).map(v=>Math.max(0,Math.min(255,Math.round(v*f))));return`rgb(${c[0]},${c[1]},${c[2]})`;};
const VIEW=[1/Math.sqrt(3),-1/Math.sqrt(3),1/Math.sqrt(3)],LIGHT=(()=>{const l=[.35,-.55,.76],m=Math.hypot(...l);return l.map(v=>v/m);})();
function project(q,mode){return mode==='plan'?[q[0],-q[1]]:mode==='front'?[q[0],-q[2]]:[(q[0]+q[1])*.866,(q[0]-q[1])*.5-q[2]];}

/* returns {svg, box:[x0,y0,x1,y1]} */
function render(res,colors,o){
  o=o||{};const mode=o.mode||'iso',cnt=o.count==null?res.solids.length:o.count,loft=res.info.loft,pose=loft?loftPose(loft,o.f||0):null;
  const items=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  const list=res.solids.slice(0,cnt);
  list.forEach((s,idx)=>{const M=pose&&s.g?pose[s.g]:null;const fs=facesOf(s).map(f=>M?{p:f.p.map(q=>applyT(M,q)),n:rotN(M,f.n)}:f);
    let cx=0,cy=0,cz=0,c=0;fs.forEach(f=>f.p.forEach(q=>{cx+=q[0];cy+=q[1];cz+=q[2];c++;}));cx/=c;cy/=c;cz/=c;
    items.push({fs,m:s.m,key:mode==='plan'?cz:mode==='front'?-cy+(s.m==='glass'?1e4:0):(cx-cy)*.9+cz*.35+(s.m==='glass'?1e4:0)});});
  items.sort((a,b)=>a.key-b.key);
  let out='';
  items.forEach(it=>{const col=colors[it.m]||'#999';
    const fl=it.fs.map(f=>({f,vis:mode==='plan'?f.n[2]>0.5:mode==='front'?f.n[1]<-0.5:(f.n[0]*VIEW[0]+f.n[1]*VIEW[1]+f.n[2]*VIEW[2]>1e-6)})).filter(x=>x.vis);
    fl.sort((a,b)=>{const d=q=>q.f.p.reduce((s,v)=>s+(v[0]-v[1])*.9+v[2]*.35,0)/q.f.p.length;return d(a)-d(b);});
    fl.forEach(({f})=>{const pts=f.p.map(q=>project(q,mode));pts.forEach(q=>{x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);});
      const lt=Math.max(0,f.n[0]*LIGHT[0]+f.n[1]*LIGHT[1]+f.n[2]*LIGHT[2]),fac=mode==='plan'?1:mode==='front'?.8+.2*lt:.55+.55*lt;
      out+=`<polygon points="${pts.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="${shade(col,fac)}" ${it.m==='glass'?'fill-opacity=".45"':''} stroke="rgba(0,0,0,.35)" stroke-width="${o.sw||6}" stroke-linejoin="round"/>`;});});
  return{svg:out,box:[x0,y0,x1,y1]};
}
function boxOf(res,mode,loftFracs){
  const colors={};let b=[1e9,1e9,-1e9,-1e9];
  (loftFracs||[0]).forEach(f=>{const r=render(res,colors,{mode,f,sw:0});b=[Math.min(b[0],r.box[0]),Math.min(b[1],r.box[1]),Math.max(b[2],r.box[2]),Math.max(b[3],r.box[3])];});
  return b;
}
function volumes(res){const V={};res.solids.forEach(s=>{let v=0;if(s.k==='plan')v=Math.abs(area2(s.poly))*(s.z1-s.z0);else v=Math.abs(area2(s.prof))*s.th;V[s.m]=(V[s.m]||0)+v/1e9;});return V;}

root.StairGeom={TYPES,defaults,generate,render,boxOf,volumes,loftPose,applyT,shade};
})(typeof window!=='undefined'?window:globalThis);
