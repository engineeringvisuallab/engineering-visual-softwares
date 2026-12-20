/* EV-Wall geometry generator. Output uses the same solid format as EV-Stair (see common/solids.rb) so the shared
   renderer StairGeom.render (stair/stair_geom.js) draws the preview.  Everything in millimetres.
   The wall runs along +X from x = 0 (start of the baseline) to x = L, thickness across Y, height along Z.
   Outside face = -Y (the side seen in SketchUp's Front view), inside face = +Y. */
(function(root){
'use strict';
const TYPES=[['brick10','Brick wall 10 in, plastered'],['brick5','Brick partition 5 in'],['exposed','Exposed brick wall'],['block','Concrete block wall'],['cavity','Cavity wall with insulation'],
  ['rcc','RCC wall'],['stone','Stone-clad wall'],['tile','Tiled wet wall'],['curtain','Glass curtain wall'],['drywall','Drywall partition']];
const FINH={brick:'#A9452F',block:'#9CA0A3',stone:'#9A8F80',plaster:'#E4DDD0',concrete:'#A8A8A4',painted:'#F2F2EE',alu:'#3E4348',steel:'#2B2F33',oak:'#B98B5A'};

function defaults(type){
  const b={type,L:4000,H:3000,t:275,pl:12,align:'center',plinthH:0,beltZ:0,top:'none',dadoH:1200,
    coreFin:'brick',coreHex:'#A9452F',outerFin:'plaster',outerHex:'#D8CDB8',innerFin:'plaster',innerHex:'#F2EFE6',trimFin:'concrete',trimHex:'#B9B9B4',
    stoneHex:'#9A8F80',tileHex:'#EDEDED',frameHex:'#3E4348',gridW:1500,gridH:1200,mullion:50,stud:400,openings:[],e0:0,e1:0};
  switch(type){
    case 'brick5': b.t=150; break;
    case 'exposed': b.t=262; break;
    case 'block': b.t=225; b.coreFin='block'; b.coreHex='#9CA0A3'; break;
    case 'cavity': b.t=272; break;
    case 'rcc': b.t=216; b.coreFin='concrete'; b.coreHex='#A8A8A4'; b.pl=8; break;
    case 'stone': b.t=242; break;
    case 'tile': b.t=159; b.H=2700; b.L=3000; break;
    case 'curtain': b.t=150; b.L=6000; b.H=3300; b.pl=0; break;
    case 'drywall': b.t=100; b.pl=0; b.coreFin='steel'; b.coreHex='#9AA4AE'; break;
  }
  return b;
}
/* layers from the outside (-Y) to the inside (+Y) */
function layersOf(p){
  const t=+p.t,pl=+p.pl,L=[];
  switch(p.type){
    case 'brick10': case 'brick5': L.push({w:pl,m:'outer',n:'Plaster'},{w:t-2*pl,m:'core',n:'Brick'},{w:pl,m:'inner',n:'Plaster'}); break;
    case 'block': L.push({w:pl,m:'outer',n:'Plaster'},{w:t-2*pl,m:'core',n:'Concrete block'},{w:pl,m:'inner',n:'Plaster'}); break;
    case 'exposed': L.push({w:t-pl,m:'core',n:'Facing brick'},{w:pl,m:'inner',n:'Plaster'}); break;
    case 'cavity':{const l1=110,l3=100;L.push({w:l1,m:'core',n:'Facing brick'},{w:Math.max(t-l1-l3-pl,20),m:'insul',n:'Cavity insulation'},{w:l3,m:'core2',n:'Concrete block'},{w:pl,m:'inner',n:'Plaster'});break;}
    case 'rcc': L.push({w:pl,m:'outer',n:'Finish coat'},{w:t-2*pl,m:'core',n:'RCC'},{w:pl,m:'inner',n:'Finish coat'}); break;
    case 'stone': L.push({w:30,m:'stone',n:'Stone cladding'},{w:t-30-pl,m:'core',n:'Brick'},{w:pl,m:'inner',n:'Plaster'}); break;
    case 'tile': L.push({w:pl,m:'outer',n:'Plaster'},{w:t-2*pl-10,m:'core',n:'Brick'},{w:pl,m:'inner',n:'Plaster'},{w:10,m:'tile',n:'Ceramic tile',h:+p.dadoH}); break;
    case 'drywall': L.push({w:12.5,m:'outer',n:'Gypsum board'},{w:t-25,m:'frame',n:'Steel stud cavity',cavity:true},{w:12.5,m:'inner',n:'Gypsum board'}); break;
    case 'curtain': L.push({w:t,m:'frame',n:'Glazing system',cavity:true}); break;
  }
  return L;
}
const KINDS=['door','window','arch','segmental','pointed','round','slot','vent','niche','jali'];
function clipPoly(P,x0,z0,x1,z1){
  for(const [ax,v,sg] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]){const out=[];
    for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ia=sg*(a[ax]-v)>=-1e-9,ib=sg*(b[ax]-v)>=-1e-9;
      if(ia)out.push(a);
      if(ia!==ib){const t=(v-a[ax])/(b[ax]-a[ax]);out.push(ax===0?[v,a[1]+t*(b[1]-a[1])]:[a[0]+t*(b[0]-a[0]),v]);}}
    P=out;if(P.length<3)return [];}
  return P;
}
function generate(pp){
  const p=Object.assign(defaults(pp.type),pp), S=[], type=p.type;
  const L=+p.L,H=+p.H,t=+p.t, e0=type==='curtain'?0:+p.e0||0, e1=type==='curtain'?0:+p.e1||0, xa=-e0, xb=L+e1;
  const y0=p.align==='outer'?0:p.align==='inner'?-t:-t/2, yOut=y0, yIn=y0+t;
  const vert=(a,b,yc,th,prof,m)=>{if(b-a<1)return;S.push({k:'vert',p0:[a,yc],p1:[b,yc],prof:prof.map(q=>[Math.round(q[0]*10)/10,Math.round(q[1]*10)/10]),th:Math.round(th*10)/10,m});};
  const plan=(poly,z0,z1,m)=>{if(z1-z0<1)return;S.push({k:'plan',poly:poly.map(q=>[Math.round(q[0]*10)/10,Math.round(q[1]*10)/10]),z0:Math.round(z0*10)/10,z1:Math.round(z1*10)/10,m});};
  const rectP=(x0,x1,ya,yb,z0,z1,m)=>plan([[x0,ya],[x1,ya],[x1,yb],[x0,yb]],z0,z1,m);
  // openings (relative to the start of the baseline). Kinds: door window arch segmental pointed round slot vent niche jali
  let ops=(type==='curtain'?[]:(p.openings||[])).map(o=>{const x0=Math.max(+o.x,0),x1=Math.min(+o.x+ +o.w,L),w=x1-x0,h=+o.h,sill=+o.sill||0,kind=KINDS.includes(o.kind)?o.kind:'window';
      return{kind,x0,x1,w,zb:sill,zt:Math.min(sill+h,H),h:Math.min(sill+h,H)-sill,nd:+o.nd||0,side:o.side==='out'?'out':'in'};})
    .filter(o=>o.w>50&&o.h>50&&o.x1>0&&o.x0<L).sort((a,b)=>a.x0-b.x0);
  const clean=[];for(const o of ops){if(clean.length&&o.x0<clean[clean.length-1].x1)continue;clean.push(o);}ops=clean;
  /* top and bottom boundary of the hole of an opening, left to right (absolute x, z) */
  const NS=16;
  function curves(o){
    const w=o.w,h=o.h,xc=(o.x0+o.x1)/2,zb=o.zb,zt=o.zt;
    let top=[[o.x0,zt],[o.x1,zt]],bot=[[o.x0,zb],[o.x1,zb]];
    if(o.kind==='arch'&&h>w/2+50){const r=w/2,sp=zt-r;top=[];for(let i=0;i<=NS;i++){const a=Math.PI-Math.PI*i/NS;top.push([xc+r*Math.cos(a),sp+r*Math.sin(a)]);}}
    else if(o.kind==='segmental'&&h>w*0.12+50){const rise=Math.min(w*0.15,h-50),R=(w*w/4+rise*rise)/(2*rise);top=[];for(let i=0;i<=NS;i++){const x=o.x0+w*i/NS;top.push([x,zt-rise+Math.sqrt(Math.max(R*R-(x-xc)*(x-xc),0))-(R-rise)]);}}
    else if(o.kind==='pointed'&&h>0.866*w+50){const sp=zt-0.866*w;top=[];for(let i=0;i<=NS;i++){const x=o.x0+(w/2)*i/NS;top.push([x,sp+Math.sqrt(Math.max(w*w-(x-o.x1)*(x-o.x1),0))]);}
      for(let i=1;i<=NS;i++){const x=xc+(w/2)*i/NS;top.push([x,sp+Math.sqrt(Math.max(w*w-(x-o.x0)*(x-o.x0),0))]);}}
    else if(o.kind==='round'){const zc=(zb+zt)/2,a=w/2,b=h/2;top=[];bot=[];for(let i=0;i<=NS;i++){const t_=Math.PI-Math.PI*i/NS;top.push([xc+a*Math.cos(t_),zc+b*Math.sin(t_)]);}
      for(let i=0;i<=NS;i++){const t_=Math.PI+Math.PI*i/NS;bot.push([xc+a*Math.cos(t_),zc+b*Math.sin(t_)]);}}
    return{top,bot};
  }
  const area2=P=>{let a=0;for(let i=0;i<P.length;i++){const p0=P[i],q=P[(i+1)%P.length];a+=p0[0]*q[1]-q[0]*p0[1];}return a/2;};
  ops.forEach(o=>{o.c=curves(o);o.poly=o.c.top.concat(o.c.bot.slice().reverse());o.area=Math.abs(area2(o.poly))/1e6;
    o.through=o.kind!=='niche'; o.doorLike=o.through&&o.zb<=0;
    if(o.kind==='niche'){const nd=Math.min(Math.max(o.nd||Math.min(230,t/2),20),t-20);o.nd=nd;o.ya=o.side==='in'?yIn-nd:yOut;o.yb=o.side==='in'?yIn:yOut+nd;}});

  /* one slab between ya and yb, z0..z1, cut by the openings that go through it */
  function slab(ya,yb,m,z0,z1,act){
    const yc=(ya+yb)/2,th=yb-ya;
    const rect=(a,b,za,zb)=>{if(b-a<1||zb-za<1)return;vert(a,b,yc,th,[[0,za],[b-a,za],[b-a,zb],[0,zb]],m);};
    const cl=z=>Math.min(Math.max(z,z0),z1);
    const piece=(o,P)=>{const Q=P.map(q=>[q[0]-o.x0,q[1]]);if(Math.abs(area2(Q))<4)return;vert(o.x0,o.x1,yc,th,Q,m);};
    let cur=xa;
    for(const o of ops){
      if(o.x0>cur)rect(cur,o.x0,z0,z1);
      piece(o,[[o.x0,z0],[o.x1,z0]].concat(o.c.bot.slice().reverse().map(q=>[q[0],cl(q[1])])));
      piece(o,o.c.top.map(q=>[q[0],cl(q[1])]).concat([[o.x1,z1],[o.x0,z1]]));
      // a niche that does not reach this layer leaves the hole region solid, cut in the same pieces so every layer is built alike
      if(!act.includes(o))piece(o,o.c.top.map(q=>[q[0],cl(q[1])]).concat(o.c.bot.slice().reverse().map(q=>[q[0],cl(q[1])])));
      cur=Math.max(cur,o.x1);
    }
    if(xb>cur)rect(cur,xb,z0,z1);
  }
  /* one layer between yA and yB: split in y where a niche starts or ends */
  function layer(yA,yB,m,z0,z1){
    const bps=[yA,yB];ops.forEach(o=>{if(!o.through){[o.ya,o.yb].forEach(v=>{if(v>yA+1&&v<yB-1)bps.push(v);});}});
    bps.sort((a,b)=>a-b);
    for(let i=0;i<bps.length-1;i++){const a=bps[i],b=bps[i+1];if(b-a<1)continue;const mid=(a+b)/2;
      slab(a,b,m,z0,z1,ops.filter(o=>o.through||(mid>o.ya&&mid<o.yb)));}
  }
  // x intervals not interrupted by door-like openings (sill = 0)
  const doorFree=()=>{const out=[];let cur=xa;for(const o of ops){if(o.doorLike){if(o.x0>cur)out.push([cur,o.x0]);cur=Math.max(cur,o.x1);}}if(xb>cur)out.push([cur,xb]);return out;};

  const layers=layersOf(p);
  if(type==='curtain'){
    const nW=Math.max(1,Math.round(L/ +p.gridW)),pw=L/nW,nH=Math.max(1,Math.round(H/ +p.gridH)),ph=H/nH,mw=+p.mullion,yc=y0+t/2;
    for(let i=0;i<nW;i++)for(let j=0;j<nH;j++)vert(i*pw+mw/2,(i+1)*pw-mw/2,yc,12,[[0,j*ph+mw/2],[pw-mw,j*ph+mw/2],[pw-mw,(j+1)*ph-mw/2],[0,(j+1)*ph-mw/2]],'glass');
    for(let i=0;i<=nW;i++){const c=i*pw,a=Math.max(0,c-mw/2),b=Math.min(L,c+mw/2);rectP(a,b,y0,y0+t,0,H,'frame');}
    for(let j=0;j<=nH;j++){const c=j*ph,za=Math.max(0,c-mw/2),zb=Math.min(H,c+mw/2);vert(0,L,yc,t,[[0,za],[L,za],[L,zb],[0,zb]],'frame');}
  } else {
    let y=y0;
    layers.forEach(l=>{
      const zTop=l.h?Math.min(l.h,H):H;
      if(l.cavity){ // drywall: studs and tracks between the boards
        const yc=y+l.w/2,sp=+p.stud||400;
        for(let x=Math.ceil(xa/sp)*sp;x<=xb;x+=sp){if(ops.some(o=>x>o.x0-20&&x<o.x1+20))continue;rectP(x-20,x+20,y,y+l.w,40,H-40,'frame');}
        vert(xa,xb,yc,l.w,[[0,0],[xb-xa,0],[xb-xa,40],[0,40]],'frame');vert(xa,xb,yc,l.w,[[0,H-40],[xb-xa,H-40],[xb-xa,H],[0,H]],'frame');
      } else layer(y,y+l.w,l.m,0,zTop);
      y+=l.w;
    });
  }
  /* details on the outside face */
  const plH=+p.plinthH||0;
  if(plH>0&&type!=='curtain')doorFree().forEach(r=>rectP(r[0],r[1],yOut-20,yOut,0,plH,'trim'));
  const bz=+p.beltZ||0;
  if(bz>0&&bz+150<=H&&type!=='curtain')rectP(xa,xb,yOut-25,yOut,bz,bz+150,'trim');
  ops.forEach(o=>{if(o.kind==='window')rectP(o.x0-50,o.x1+50,yOut-40,yOut+80,Math.max(o.zb-35,0),o.zb+10,'trim');});
  /* infill of jali and vent openings */
  const ycm=(yOut+yIn)/2;
  ops.forEach(o=>{
    if(o.kind==='jali'){
      let cell=100;const bwj=14;while(((o.w+o.h)/cell)*2>260)cell*=1.25;
      const bar=(a,b,c,d)=>{const dx=c-a,dz=d-b,l=Math.hypot(dx,dz),nx=-dz/l*bwj/2,nz=dx/l*bwj/2;
        const P=[[a+nx,b+nz],[c+nx,d+nz],[c-nx,d-nz],[a-nx,b-nz]];const Q=clipPoly(P,o.x0,o.zb,o.x1,o.zt);if(Q.length>=3)vert(o.x0,o.x1,ycm,20,Q.map(q=>[q[0]-o.x0,q[1]]),'frame');};
      for(let k=Math.floor((o.x0-o.zt)/cell)-1;k<=Math.ceil((o.x1-o.zb)/cell)+1;k++){const c=k*cell;bar(c+o.zb-10,o.zb-10,c+o.zt+10,o.zt+10);}
      for(let k=Math.floor((o.x0+o.zb)/cell)-1;k<=Math.ceil((o.x1+o.zt)/cell)+1;k++){const c=k*cell;bar(c-o.zb+10,o.zb-10,c-o.zt-10,o.zt+10);}
    }
    if(o.kind==='vent'){const n=Math.max(1,Math.floor(o.h/40));for(let i=0;i<n;i++){const z=o.zb+(i+0.5)*o.h/n-5;vert(o.x0,o.x1,ycm,14,[[0,z],[o.w,z+10],[o.w,z+16],[0,z+6]],'frame');}}
  });
  if(p.top==='coping'&&type!=='curtain')rectP(xa-10,xb+10,Math.min(yOut,yIn)-25,Math.max(yOut,yIn)+25,H,H+60,'trim');

  /* ---------- information ---------- */
  const A=(L*H)/1e6, aOp=ops.reduce((s,o)=>s+(o.through?o.area:0),0), aNiche=ops.reduce((s,o)=>s+(o.through?0:o.area),0), net=A-aOp;
  const MAT={core:{brick:['Brick',1800,.8],block:['Concrete block',1500,.9],concrete:['RCC',2400,1.7],stone:['Stone',2600,2.3],steel:['Steel',7850,50],plaster:['Plaster',1800,.7]},
    outer:['Plaster',1800,.7],inner:['Plaster',1800,.7],core2:['Concrete block',1500,.9],insul:['Insulation',30,.035],stone:['Stone',2600,2.3],tile:['Tile',2300,1.3]};
  let weight=0,R=.17,bricks=0,blocks=0,plaster=0,paint=0,tileA=0,stoneA=0,conc=0,steelM=0;
  layers.forEach(l=>{
    const w=l.w/1000;let rho=1800,lam=.8;
    if(l.m==='core'){const c=MAT.core[p.coreFin]||MAT.core.brick;rho=c[1];lam=c[2];}
    else if(l.m==='core2'){rho=1500;lam=.9;}else if(l.m==='insul'){rho=30;lam=.035;}else if(l.m==='stone'){rho=2600;lam=2.3;}
    else if(l.m==='tile'){rho=2300;lam=1.3;}else if(l.m==='outer'||l.m==='inner'){rho=type==='drywall'?800:1800;lam=type==='drywall'?.25:.7;}
    else if(l.m==='frame'){rho=type==='drywall'?60:0;lam=type==='drywall'?1:1;}
    if(type==='drywall'&&l.cavity){R+=.18;weight+=0.12*9.81;return;}
    if(type==='curtain'){return;}
    weight+=w*rho*9.81/1000; R+=w/lam;
    const area=l.h?Math.max(net*Math.min(l.h/H,1),0):net;
    if(l.m==='core'){const v=net*w;if(p.coreFin==='brick')bricks+=v*500;else if(p.coreFin==='block')blocks+=net*12.5;else if(p.coreFin==='concrete')conc+=v;}
    if(l.m==='core2')blocks+=net*12.5;
    if(l.m==='outer'||l.m==='inner'){plaster+=area;paint+=area;}
    if(l.m==='tile')tileA+=area; if(l.m==='stone')stoneA+=area;
  });
  if(type==='curtain'){R=1/2.8;weight=0.45*9.81;}
  const info={type,L,H,t,gross:A,openingsArea:aOp,nicheArea:aNiche,opList:ops.map(o=>({kind:o.kind,x0:o.x0,x1:o.x1,w:o.w,h:o.h,zb:o.zb,zt:o.zt,area:o.area,through:o.through,nd:o.nd,side:o.side})),net,openings:ops.length,weight:weight,U:1/R,R,bricks:Math.round(bricks),blocks:Math.round(blocks),plasterA:plaster,paintA:paint,tileA,stoneA,concrete:conc,
    layers:layers.map(l=>({n:l.n,w:l.w,m:l.m})),y0,yOut,yIn};
  const mats={core:{fin:p.coreFin,hex:p.coreHex},core2:{fin:'block',hex:'#9CA0A3'},outer:{fin:p.outerFin,hex:p.outerHex},inner:{fin:p.innerFin,hex:p.innerHex},stone:{fin:'stone',hex:p.stoneHex},
    tile:{fin:'painted',hex:p.tileHex},insul:{fin:'plaster',hex:'#F0D27A'},trim:{fin:p.trimFin,hex:p.trimHex},frame:{fin:type==='drywall'?'steel':'alu',hex:type==='drywall'?'#9AA4AE':p.frameHex},glass:{fin:'glass',hex:'#BFE0EE'}};
  return{solids:S,info,mats,params:p};
}
function colors(res){const o={};Object.keys(res.mats).forEach(k=>o[k]=res.mats[k].hex);return o;}
root.WallGeom={TYPES,KINDS,defaults,generate,colors,FINH,layersOf};
})(typeof window!=='undefined'?window:globalThis);
