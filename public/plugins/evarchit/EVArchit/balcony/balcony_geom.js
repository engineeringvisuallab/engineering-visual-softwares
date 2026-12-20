/* EV-Balcony geometry generator (solid-list format shared with EV-Stair / EV-Wall, see common/solids.rb).
   Local axes (mm): x runs along the building wall from the left end of the balcony, the wall face is the line y = 0,
   the balcony projects OUTWARD to -Y (same outside direction as EV-Wall), z = 0 is the top of the floor finish.
   The 20 types are the 20 modern balcony railing designs; the railing runs are built by RailingGeom (../railing/railing_geom.js,
   load it first). The balcony shape (straight, corner wrap-around, Juliet) and the optional roof are separate parameters. */
(function(root){
'use strict';
const TYPES=[['glass','Glass railing'],['ss_tube','Stainless steel railing'],['alu_glass','Aluminium glass railing'],['decor_panel','Decorative panel railing'],['alu_slat','Aluminium slat railing'],
  ['ss_glass','SS with glass railing'],['vertical_bar','Vertical bar railing'],['mixed','Mixed design railing'],['cable','Cable railing'],['bamboo','Bamboo style railing'],
  ['stone_pillar','Stone pillar railing'],['curved','Curved railing'],['mesh','Mesh railing'],['rope','Rope railing'],['glass_tint','Tinted glass railing'],
  ['geometric','Geometric railing'],['planter','Planter railing'],['glass_frost','Frosted glass railing'],['double_h','Double horizontal railing'],['minimal','Minimalist railing']];
const BLACK='#1E2226';
const DESIGN={
  glass:['glass_clamp',{}],
  ss_tube:['steel_tube',{nr:5,bar:25,pw:42}],
  alu_glass:['glass_frame',{pw:60,postFin:'steel',postHex:BLACK,railFin:'steel',railHex:BLACK}],
  decor_panel:['decor_panel',{}],
  alu_slat:['slat_h',{bar:70,gap:60,pw:60,postFin:'steel',postHex:BLACK,railFin:'steel',railHex:BLACK,infillFin:'steel',infillHex:'#262B30'}],
  ss_glass:['glass_ss',{}],
  vertical_bar:['iron_bar',{bar:20,pw:60}],
  mixed:['mixed',{}],
  cable:['cable',{}],
  bamboo:['bamboo',{}],
  stone_pillar:['stone_pillar',{}],
  curved:['curved',{nr:4}],
  mesh:['mesh',{postFin:'steel',postHex:BLACK,railFin:'steel',railHex:BLACK,infillFin:'steel',infillHex:'#3A3F44'}],
  rope:['rope',{}],
  glass_tint:['glass_tint',{}],
  geometric:['geometric',{}],
  planter:['steel_tube',{nr:3,bar:20,pw:40,postFin:'steel',postHex:BLACK,railFin:'steel',railHex:BLACK,infillFin:'steel',infillHex:BLACK}],
  glass_frost:['glass_frost',{}],
  double_h:['double_h',{}],
  minimal:['glass_frame',{pw:30,H:1050,postFin:'steel',postHex:BLACK,railFin:'steel',railHex:BLACK}]
};
/* railing parameters that are passed on to RailingGeom */
const RP_KEYS=['pw','bar','nr','cell','bw','gap','maxBay','glassT','sag','fw','postFin','postHex','railFin','railHex','infillFin','infillHex','glassHex','baseFin','baseHex'];
const FINH={concrete:'#A8A8A4',stone:'#9A8F80',painted:'#F2F2EE',plaster:'#E4DDD0',brick:'#A9452F',steel:'#2B2F33',alu:'#BFC4C9',oak:'#B98B5A',walnut:'#5B3A24'};

function RG(){ if(!root.RailingGeom)throw new Error('railing_geom.js must be loaded before balcony_geom.js'); return root.RailingGeom; }
function defaults(type){
  const d=DESIGN[type]||DESIGN.glass, rg=RG().defaults(d[0]);
  const b={type,W:3000,D:1500,T:150,hh:1000,shape:'balcony',roof:false,pt:150,bulge:700,Dw:1200,Lw:2000,roofH:3000,col:250,sides:'all',
    slabFin:'concrete',slabHex:'#A8A8A4',floorFin:'stone',floorHex:'#9A8F80',parapetFin:'plaster',parapetHex:'#E4DDD0',trimFin:'concrete',trimHex:'#B9B9B4'};
  RP_KEYS.forEach(k=>{if(rg[k]!==undefined)b[k]=rg[k];});
  b.hh=rg.H;
  Object.keys(d[1]).forEach(k=>{if(k==='H')b.hh=d[1][k];else b[k]=d[1][k];});
  if(type==='curved'){b.D=1700;b.shape='balcony';}
  if(type==='planter')b.D=1500;
  return b;
}
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const area2=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};
const r1=v=>Math.round(v*10)/10;

function generate(pp){
  const p=Object.assign(defaults(pp.type),pp), S=[], type=p.type, rid=(DESIGN[type]||DESIGN.glass)[0];
  const shape=type==='curved'?'curved':(p.shape||'balcony');
  const W=+p.W, D=(type==='curved')?Math.max(+p.D,600):+p.D, T=+p.T, hh=+p.hh;
  const plan=(poly,z0,z1,m)=>{if(z1-z0<1||poly.length<3)return;S.push({k:'plan',poly:poly.map(q=>[r1(q[0]),r1(q[1])]),z0:r1(z0),z1:r1(z1),m});};
  const oct=(c,r)=>Array.from({length:8},(_,i)=>[c[0]+r*Math.cos(i*Math.PI/4+Math.PI/8),c[1]+r*Math.sin(i*Math.PI/4+Math.PI/8)]);
  const info={type,railLen:0,maxGap:0,noGap:false,climb:false,glassArea:0,posts:0,warn:[]};
  const rp0={};RP_KEYS.forEach(k=>{if(p[k]!==undefined)rp0[k]=p[k];});

  /* railing runs: a straight run from A to B, or an arc; interior of the balcony is on the LEFT of the direction A->B */
  let railSolids=[];
  const addRun=(A,B,opt,rp)=>{
    const L=dist(A,B); if(L<250)return;
    const r=RG().generate(Object.assign({},rp,{type:opt&&opt.arc?'curved':rid,L,H:hh,slope:0},opt&&opt.arc?{bulge:opt.bulge}:{}));
    const ang=Math.atan2(B[1]-A[1],B[0]-A[0]),c=Math.cos(ang),s=Math.sin(ang),rot=q=>[A[0]+q[0]*c-q[1]*s,A[1]+q[0]*s+q[1]*c];
    r.solids.forEach(sd=>{
      if(sd.k==='plan')railSolids.push(Object.assign({},sd,{poly:sd.poly.map(rot)}));
      else railSolids.push(Object.assign({},sd,{p0:rot(sd.p0),p1:rot(sd.p1)}));
    });
    info.railLen+=r.info.L; info.maxGap=Math.max(info.maxGap,r.info.gapMax); info.glassArea+=r.info.glassArea; info.posts+=r.info.posts;
    info.noGap=info.noGap||r.info.noGap; info.climb=info.climb||r.info.horizontal;
    (r.info.warn||[]).forEach(w=>{if(!info.warn.includes(w))info.warn.push(w);});
  };

  let outline,paths=[],extra=()=>{};
  const roofOn=!!p.roof&&shape!=='juliet';
  const inset=roofOn?+p.col/2:45, side=p.sides||'all';
  const frontOnly=side==='front', noLeft=side==='right', noRight=side==='left';
  const rectPath=(x0,x1,yf)=>{
    const L=[[x0,-20],[x0,yf],[x1,yf],[x1,-20]];
    if(frontOnly)return [[[x0,yf],[x1,yf]]];
    if(noLeft)return [[[x0,yf],[x1,yf],[x1,-20]]];
    if(noRight)return [[[x0,-20],[x0,yf],[x1,yf]]];
    return [L];
  };
  let arcRun=null;
  if(shape==='curved'){
    const b=Math.min(Math.max(+p.bulge,200),D-200),r=(W*W/4+b*b)/(2*b),cy=-D+r,cx=W/2,ys=-(D-b);
    outline=[[0,0],[W,0],[W,ys]];
    const a0=Math.atan2(ys-cy,W-cx),a1=Math.atan2(ys-cy,0-cx),n=14,arc=(rr)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+rr*Math.cos(a),cy+rr*Math.sin(a)];});
    arc(r).forEach((q,i)=>{if(i>0)outline.push(q);});
    const ap=arc(r-inset), left=ap[n], right=ap[0], mid=ap[Math.round(n/2)], chordMidY=(left[1]+right[1])/2;
    arcRun={A:left,B:right,bulge:Math.max(50,chordMidY-mid[1])};
    if(!frontOnly&&!noRight)paths.push([[inset,-20],left]);
    if(!frontOnly&&!noLeft)paths.push([right,[W-inset,-20]]);
  } else if(shape==='corner'){
    const Dw=+p.Dw,Lw=+p.Lw;
    outline=[[0,0],[W,0],[W,-D],[-Dw,-D],[-Dw,Lw],[0,Lw]];
    paths.push(frontOnly?[[-Dw+inset,-(D-inset)],[W-inset,-(D-inset)]]:[[-20,Lw-inset],[-Dw+inset,Lw-inset],[-Dw+inset,-(D-inset)],[W-inset,-(D-inset)],[W-inset,-20]]);
  } else {
    outline=[[0,0],[W,0],[W,-D],[0,-D]];
    if(type==='planter'&&shape==='balcony'){
      const pd=350,ph=600,yb=-D,y1=-D+pd;
      // interior is on the left of the direction: the left rail runs from the wall towards the front, the right rail from the front to the wall
      if(side!=='right'&&!frontOnly)paths.push([[inset,-20],[inset,y1+20]]);
      if(side!=='left'&&!frontOnly)paths.push([[W-inset,y1+20],[W-inset,-20]]);
      extra=()=>{
        const sh=70;plan([[0,yb],[W,yb],[W,y1],[0,y1]],0,40,'parapet');
        plan([[0,yb],[W,yb],[W,yb+sh],[0,yb+sh]],0,ph,'parapet');plan([[0,y1-sh],[W,y1-sh],[W,y1],[0,y1]],0,ph,'parapet');
        plan([[0,yb],[sh,yb],[sh,y1],[0,y1]],0,ph,'parapet');plan([[W-sh,yb],[W,yb],[W,y1],[W-sh,y1]],0,ph,'parapet');
        plan([[sh,yb+sh],[W-sh,yb+sh],[W-sh,y1-sh],[sh,y1-sh]],40,ph-70,'soil');
        plan([[-30,yb-30],[W+30,yb-30],[W+30,yb],[-30,yb]],ph,ph+40,'trim');
        const n=Math.max(2,Math.round(W/450));for(let k=0;k<n;k++){const cx=(k+.5)*W/n,cy=(yb+y1)/2,rr=110+((k*37)%50);plan(oct([cx,cy],rr),ph-70,ph+300,'plant');plan(oct([cx,cy],rr*.6),ph+300,ph+480,'plant');}
      };
      info.planter=true;
    } else rectPath(inset,W-inset,-(D-inset)).forEach(q=>paths.push(q));
    if(roofOn){
      const c=+p.col,rh=+p.roofH;
      extra=()=>{[[0,-D],[W-c,-D]].forEach(q=>plan([[q[0],q[1]],[q[0]+c,q[1]],[q[0]+c,q[1]+c],[q[0],q[1]+c]],0,rh,'parapet'));
        plan([[-120,-D-120],[W+120,-D-120],[W+120,0],[-120,0]],rh,rh+130,'slab');plan([[-150,-D-150],[W+150,-D-150],[W+150,-D-120],[-150,-D-120]],rh+130,rh+170,'trim');};
    }
  }
  if(roofOn&&shape!=='balcony'){const c=+p.col,rh=+p.roofH;const prev=extra;extra=()=>{prev();[[0,-D],[W-c,-D]].forEach(q=>plan([[q[0],q[1]],[q[0]+c,q[1]],[q[0]+c,q[1]+c],[q[0],q[1]+c]],0,rh,'parapet'));
    plan([[-120,-D-120],[W+120,-D-120],[W+120,0],[-120,0]],rh,rh+130,'slab');};}

  /* build the railing, enlarging the pattern when there would be too many parts */
  let tries=0,rp=Object.assign({},rp0);
  for(;;){
    railSolids=[];info.railLen=0;info.maxGap=0;info.glassArea=0;info.posts=0;info.noGap=false;info.climb=false;info.warn=[];
    paths.forEach(pt=>{for(let i=1;i<pt.length;i++)addRun(pt[i-1],pt[i],null,rp);});
    if(arcRun)addRun(arcRun.A,arcRun.B,{arc:true,bulge:arcRun.bulge},rp);
    if(railSolids.length<=2300||tries>=4||!rp.cell)break;
    rp.cell=Math.round(rp.cell*1.4);tries++;
  }
  if(tries>0)info.warn.push('Pattern size enlarged to '+rp.cell+' mm to keep the part count low.');

  plan(outline,-T,-20,'slab'); plan(outline,-20,0,'floor');
  if(shape==='juliet'){ [W*.2,W*.8].forEach(x=>plan([[x-40,0],[x+40,0],[x+40,-D+20],[x-40,-D+20]],-T-120,-T,'slab')); }
  extra();
  railSolids.forEach(sd=>S.push(sd));
  if(S.length>2500)info.warn.push('Too many parts ('+S.length+'). Use a smaller balcony or a bigger pattern size.');

  const A=Math.abs(area2(outline))/1e6;
  Object.assign(info,{W,D,area:A,T,hh,style:rid,gapMax:info.maxGap,railLenM:info.railLen/1000,outline,shape,roof:roofOn,solids:S.length});
  const rg=RG().generate(Object.assign({},rp,{type:rid,L:1000,H:hh}));
  const mats=Object.assign({slab:{fin:p.slabFin,hex:p.slabHex},floor:{fin:p.floorFin,hex:p.floorHex},parapet:{fin:p.parapetFin,hex:p.parapetHex},trim:{fin:p.trimFin,hex:p.trimHex},soil:{fin:'plaster',hex:'#4A3A2A'},plant:{fin:'plaster',hex:'#4F8A3C'}},rg.mats);
  return{solids:S,info,mats,params:Object.assign({},p,rp)};
}
function colors(res){const o={};Object.keys(res.mats).forEach(k=>o[k]=res.mats[k].hex);return o;}
root.BalconyGeom={TYPES,DESIGN,RP_KEYS,defaults,generate,colors,FINH};
})(typeof window!=='undefined'?window:globalThis);
