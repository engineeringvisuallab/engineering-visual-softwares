/* EV-Railing geometry generator: 20 modern railing types (solid-list format of common/solids.rb).
   Local axes (mm): x runs along the railing from its start, the railing centre line is y = 0, z = 0 is the floor
   at the start. A railing on a stair has a slope: every vertical member keeps its height and moves up with x,
   every horizontal member follows the slope. Authoring is done in "flat" coordinates (x, z above the floor line);
   front() / vbox() / voct() apply the slope. Material slots: post, rail, infill, glass, base. */
(function(root){
'use strict';
const TYPES=[['glass_clamp','Glass railing'],['steel_tube','Stainless steel tube railing'],['iron_bar','Iron bar railing'],['alu_rail','Aluminium railing'],['wood_rail','Wooden railing'],
  ['wrought_scroll','Wrought iron scroll railing'],['concrete_slot','Concrete slotted railing'],['stone_balustrade','Stone balustrade'],['cable','Cable railing'],['bamboo','Bamboo railing'],
  ['mesh','Mesh railing'],['chain','Chain railing'],['rope','Rope railing'],['decor_panel','Decorative panel railing'],['slat_h','Horizontal slat railing'],
  ['slat_v','Vertical slat railing'],['curved','Curved railing'],['glass_frame','Glass-metal framed railing'],['double_rail','Double handrail railing'],['minimal','Modern minimalist railing']];
const FINH={concrete:'#B4B4AF',stone:'#D8CFBE',painted:'#F4F4F0',plaster:'#E4DDD0',brick:'#A9452F',steel:'#23272B',alu:'#BFC4C9',oak:'#B98B5A',walnut:'#5B3A24',bamboo:'#C9A94E',rope:'#B8935A',glass:'#BFE0EE'};
const INOX='#C3C8CC';
function defaults(type){
  const b={type,L:3000,H:1000,pw:50,maxBay:1500,gap:100,bar:12,nr:3,cell:150,bw:12,fw:70,sag:140,bulge:500,slope:0,glassT:12,
    postFin:'steel',postHex:FINH.steel,railFin:'steel',railHex:FINH.steel,infillFin:'steel',infillHex:FINH.steel,glassHex:FINH.glass,baseFin:'concrete',baseHex:FINH.concrete};
  const set=o=>Object.assign(b,o);
  const inox=o=>set(Object.assign({postFin:'alu',postHex:INOX,railFin:'alu',railHex:INOX,infillFin:'alu',infillHex:INOX},o));
  switch(type){
    case 'glass_clamp': inox({H:1050,pw:48,maxBay:1400,glassT:12}); break;
    case 'steel_tube': inox({pw:48,bar:32,nr:3,maxBay:1800}); break;
    case 'iron_bar': set({pw:50,bar:20,gap:100,maxBay:1800}); break;
    case 'alu_rail': set({pw:80,bar:50,nr:3,maxBay:1600,postFin:'painted',postHex:FINH.painted,railFin:'painted',railHex:FINH.painted,infillFin:'painted',infillHex:FINH.painted}); break;
    case 'wood_rail': set({pw:110,bar:70,nr:4,maxBay:1800,postFin:'oak',postHex:'#9A6A3A',railFin:'oak',railHex:'#B98B5A',infillFin:'oak',infillHex:'#B98B5A'}); break;
    case 'wrought_scroll': set({pw:50,cell:190,bw:10,maxBay:1800}); break;
    case 'concrete_slot': set({H:1000,pw:200,bar:90,fw:70,maxBay:2400,postFin:'concrete',postHex:FINH.concrete,railFin:'concrete',railHex:'#C4C4BF',infillFin:'concrete',infillHex:FINH.concrete}); break;
    case 'stone_balustrade': set({H:900,pw:300,bar:170,gap:100,maxBay:2000,postFin:'stone',postHex:FINH.stone,railFin:'stone',railHex:'#E2DACB',infillFin:'stone',infillHex:'#E6DFD1',baseFin:'stone',baseHex:'#D2C9B7'}); break;
    case 'cable': inox({pw:48,bar:5,gap:90,maxBay:1800}); break;
    case 'bamboo': set({pw:70,bar:50,nr:3,maxBay:1500,postFin:'oak',postHex:FINH.bamboo,railFin:'oak',railHex:'#D8BB5C',infillFin:'oak',infillHex:'#D8BB5C'}); break;
    case 'mesh': inox({pw:48,cell:75,bw:5,maxBay:2000,infillHex:'#9EA4AA'}); break;
    case 'chain': inox({H:1000,pw:70,bar:14,nr:3,sag:140,maxBay:1500}); break;
    case 'rope': set({H:1000,pw:100,bar:28,nr:3,sag:140,maxBay:1500,postFin:'oak',postHex:'#C99A5C',railFin:'oak',railHex:FINH.rope,infillFin:'oak',infillHex:FINH.rope}); break;
    case 'decor_panel': set({pw:50,cell:140,bw:22,maxBay:1800}); break;
    case 'slat_h': set({H:1000,pw:100,bar:90,gap:100,maxBay:1800,postFin:'painted',postHex:FINH.painted,railFin:'painted',railHex:FINH.painted,infillFin:'painted',infillHex:FINH.painted}); break;
    case 'slat_v': set({pw:60,bar:40,gap:70,maxBay:1800,slope:30,postFin:'steel',postHex:FINH.steel,infillFin:'steel',infillHex:'#2E3338'}); break;
    case 'curved': inox({pw:48,nr:3,bulge:500,maxBay:1300,slope:0}); break;
    case 'glass_frame': set({H:1050,pw:50,maxBay:1500,glassT:10,postFin:'steel',postHex:FINH.steel,railFin:'steel',railHex:FINH.steel}); break;
    case 'double_rail': inox({H:950,pw:48,bar:42,nr:2,maxBay:1600,slope:30}); break;
    case 'minimal': set({pw:90,bar:4,gap:90,maxBay:2000,postFin:'steel',postHex:'#1E2226',railFin:'steel',railHex:'#1E2226',infillFin:'alu',infillHex:INOX}); break;
    /* extra designs used by EV-Balcony (not listed in the EV-Railing dialog) */
    case 'glass_ss': inox({H:1050,pw:48,maxBay:1500,glassT:12,baseFin:'alu',baseHex:INOX}); break;
    case 'glass_tint': set({H:1050,pw:40,maxBay:1500,glassT:12,glassHex:'#5E9C98',postFin:'alu',postHex:INOX,railFin:'alu',railHex:INOX}); break;
    case 'glass_frost': inox({H:1050,pw:48,maxBay:1500,glassT:12,glassHex:'#DCEBEA',baseFin:'painted',baseHex:'#F7FBFA'}); break;
    case 'mixed': set({H:1050,pw:70,maxBay:1500,glassT:12,postFin:'oak',postHex:'#C48A3C',railFin:'oak',railHex:'#D39A48',infillFin:'oak',infillHex:'#D39A48'}); break;
    case 'stone_pillar': set({H:1000,pw:260,bar:36,nr:5,maxBay:2200,postFin:'stone',postHex:'#CFC6B4',railFin:'steel',railHex:FINH.steel,infillFin:'steel',infillHex:FINH.steel}); break;
    case 'geometric': set({pw:50,cell:170,bw:14,maxBay:1800}); break;
    case 'double_h': inox({pw:48,bar:25,nr:3,maxBay:1600}); break;
  }
  return b;
}
const r1=v=>Math.round(v*10)/10;
const area2=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};
function clipRect(P,x0,z0,x1,z1){
  for(const [ax,v,sg] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]){
    const out=[];
    for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ia=sg*(a[ax]-v)>=-1e-9,ib=sg*(b[ax]-v)>=-1e-9;
      if(ia)out.push(a);
      if(ia!==ib){const t=(v-a[ax])/(b[ax]-a[ax]);out.push(ax===0?[v,a[1]+t*(b[1]-a[1])]:[a[0]+t*(b[0]-a[0]),v]);}}
    P=out; if(P.length<3)return [];
  }
  return P;
}
const ngon=(cx,cz,r,n,a0)=>Array.from({length:n},(_,i)=>{const a=(a0==null?Math.PI/n:a0)+2*Math.PI*i/n;return[cx+r*Math.cos(a),cz+r*Math.sin(a)];});

function generate(pp){
  const p=Object.assign(defaults(pp.type),pp), type=p.type, S=[];
  const num=(k,lo,hi)=>Math.min(Math.max(+p[k]||0,lo),hi);
  const L=num('L',300,60000), H=num('H',600,1600), pw=num('pw',20,500), maxBay=num('maxBay',600,4000);
  const gap=num('gap',20,300), bar=num('bar',3,400), glassT=num('glassT',6,30), fw=num('fw',20,300);
  const slopeDeg=type==='curved'?0:num('slope',-45,45), T=Math.tan(slopeDeg*Math.PI/180);
  const info={type,warn:[],posts:0,bars:0,gapMax:0,glassArea:0,climb:false,slope:slopeDeg};
  const plan=(poly,z0,z1,m)=>{if(poly.length<3||z1-z0<0.5||Math.abs(area2(poly))<4)return;S.push({k:'plan',poly:poly.map(q=>[r1(q[0]),r1(q[1])]),z0:r1(z0),z1:r1(z1),m});};
  const vert=(a,b,prof,th,m)=>{if(Math.hypot(b[0]-a[0],b[1]-a[1])<1||prof.length<3||Math.abs(area2(prof))<2||th<0.5)return;
    S.push({k:'vert',p0:[r1(a[0]),r1(a[1])],p1:[r1(b[0]),r1(b[1])],prof:prof.map(q=>[r1(q[0]),r1(q[1])]),th:r1(th),m});};
  /* flat plate in the (x,z) plane at y = yc, thickness th: sheared by the slope */
  const front=(yc,th,prof,m)=>vert([0,yc],[100,yc],prof.map(q=>[q[0],q[1]+q[0]*T]),th,m);
  /* vertical members: keep their height, move up with x */
  const vbox=(x0,x1,y0,y1,z0,z1,m)=>{const d=(x0+x1)/2*T;plan([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0+d,z1+d,m);};
  const voct=(cx,cy,r,z0,z1,m,n)=>{const d=cx*T;plan(ngon(cx,cy,r,n||8),z0+d,z1+d,m);};
  /* horizontal members */
  const hbox=(x0,x1,y0,y1,z0,z1,m)=>front((y0+y1)/2,y1-y0,[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],m);
  const hrod=(x0,x1,zc,d,m,n)=>{ if(T===0){const xm=(x0+x1)/2;vert([xm,0],[xm,100],ngon(0,zc,d/2,n||8),x1-x0,m);} else hbox(x0,x1,-d/2,d/2,zc-d/2,zc+d/2,m); };
  /* ribbon along a polyline (flat coordinates), width w, thickness th, clipped to a rectangle when given */
  const ribbon=(pts,w,th,m,yc,clip)=>{for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<0.5)continue;
      const ux=dx/l,uz=dz/l,nx=-uz*w/2,nz=ux*w/2,e=w*0.3;
      let P=[[a[0]-ux*e+nx,a[1]-uz*e+nz],[b[0]+ux*e+nx,b[1]+uz*e+nz],[b[0]+ux*e-nx,b[1]+uz*e-nz],[a[0]-ux*e-nx,a[1]-uz*e-nz]];
      if(clip)P=clipRect(P,clip[0],clip[1],clip[2],clip[3]); if(P.length>=3){front(yc||0,th,P,m);info.bars++;}}};
  const turned=(xc,w,z0,z1,m,fr)=>{const h=z1-z0;let z=z0;fr.forEach(([f,k])=>{voct(xc,0,w*k/2/Math.cos(Math.PI/8)*0.96,z,z+h*f,m);z+=h*f;});};
  const gapUpd=g=>{info.gapMax=Math.max(info.gapMax,g);};
  const hpos=(z0,z1,w,g0)=>{const gg=g0||gap,k=Math.max(1,Math.ceil((z1-z0-gg)/(w+gg))),g=(z1-z0-k*w)/(k+1);gapUpd(g);return Array.from({length:k},(_,j)=>z0+g*(j+1)+w*(j+.5));};
  const evenly=(z0,z1,n)=>Array.from({length:n},(_,i)=>z0+(i+1)*(z1-z0)/(n+1));
  const vbars=(x0,x1,w,z0,z1,m,fn,g0)=>{const gg=g0||gap,k=Math.max(1,Math.ceil((x1-x0-gg)/(w+gg))),g=(x1-x0-k*w)/(k+1);gapUpd(g);
    for(let j=0;j<k;j++){fn(x0+g*(j+1)+w*(j+.5),w,z0,z1,m);info.bars++;}};
  const lattice=(x0,z0,x1,z1,cell,bw,m,yc,th)=>{ // square grid of bars clipped to a rectangle
    const bar_=(a,b,c,d)=>{const dx=c-a,dz=d-b,l=Math.hypot(dx,dz),nx=-dz/l*bw/2,nz=dx/l*bw/2;
      const P=clipRect([[a+nx,b+nz],[c+nx,d+nz],[c-nx,d-nz],[a-nx,b-nz]],x0,z0,x1,z1);if(P.length>=3){front(yc,th,P,m);info.bars++;}};
    for(let x=x0+cell/2;x<x1;x+=cell)bar_(x,z0-10,x,z1+10);for(let z=z0+cell/2;z<z1;z+=cell)bar_(x0-10,z,x1+10,z);};

  /* posts */
  const nb=Math.max(1,Math.ceil((L-pw)/maxBay)), xs=Array.from({length:nb+1},(_,i)=>pw/2+i*(L-pw)/nb);
  const spans=[];for(let i=0;i<nb;i++)spans.push([xs[i]+pw/2,xs[i+1]-pw/2]);
  const BH=80;
  const sqPosts=(w,z1,m)=>{xs.forEach(x=>{vbox(x-w/2,x+w/2,-w/2,w/2,0,z1,m||'post');info.posts++;});};
  const roundPosts=(d,z1,m)=>{xs.forEach(x=>{voct(x,0,d/2,0,z1,m||'post',12);info.posts++;});};
  let cellS=num('cell',40,600);
  const shrinkFor=(est)=>{let g=0;while(est()>1100&&g++<8)cellS*=1.25;if(g>0)info.warn.push('Pattern size enlarged to '+Math.round(cellS)+' mm to keep the part count low.');};

  switch(type){
    case 'glass_clamp':{
      roundPosts(pw,H-50);
      spans.forEach(s=>{const x0=s[0]+10,x1=s[1]-10;front(0,glassT,[[x0,100],[x1,100],[x1,H-60],[x0,H-60]],'glass');info.glassArea+=(x1-x0)*(H-160)/1e6;info.bars++;});
      xs.forEach(x=>[200,H-260].forEach(z=>[-1,1].forEach(sd=>front(sd*(glassT/2+9),16,ngon(x,z,32,10),'rail'))));
      hrod(0,L,H-25,50,'rail',12); gapUpd(100); break;}
    case 'steel_tube':{
      roundPosts(pw,H-45);
      evenly(150,H-60,Math.round(num('nr',1,8))).forEach(z=>{hrod(pw/2,L-pw/2,z,bar,'infill',10);info.bars++;});
      hrod(0,L,H-25,50,'rail',12); gapUpd(150); info.climb=true;
      {const n=Math.round(num('nr',1,8));gapUpd((H-60-150)/(n+1)-bar);} break;}
    case 'iron_bar':{
      sqPosts(pw,H-30); hbox(0,L,-25,25,H-30,H,'rail');
      spans.forEach(s=>{hbox(s[0],s[1],-15,15,70,100,'rail');vbars(s[0],s[1],bar,100,H-30,'infill',(xc,w,z0,z1,m)=>vbox(xc-w/2,xc+w/2,-w/2,w/2,z0,z1,m));});
      gapUpd(70); break;}
    case 'alu_rail':{
      sqPosts(pw,H-40); hbox(0,L,-40,40,H-40,H,'rail');
      const n=Math.round(num('nr',1,8)),rh=bar;
      spans.forEach(s=>evenly(110,H-40,n).forEach(z=>{hbox(s[0],s[1],-18,18,z-rh/2,z+rh/2,'infill');info.bars++;}));
      xs.forEach(x=>vbox(x-pw*0.62,x+pw*0.62,-pw*0.62,pw*0.62,0,25,'base'));
      gapUpd(110); gapUpd((H-40-110)/(n+1)-rh); info.climb=true; break;}
    case 'wood_rail':{
      vbox(0,0,0,0,0,0,'post');
      xs.forEach(x=>{vbox(x-pw/2,x+pw/2,-pw/2,pw/2,0,H+90,'post');vbox(x-pw*0.64,x+pw*0.64,-pw*0.64,pw*0.64,H+90,H+125,'rail');info.posts++;});
      hbox(0,L,-75,75,H-50,H,'rail');
      const n=Math.round(num('nr',1,8)),bh=bar;
      spans.forEach(s=>evenly(90,H-50,n).forEach(z=>{hbox(s[0],s[1],-22,22,z-bh/2,z+bh/2,'infill');info.bars++;}));
      gapUpd(90); gapUpd((H-50-90)/(n+1)-bh); info.climb=true; break;}
    case 'wrought_scroll':{
      sqPosts(pw,H-30); hbox(0,L,-20,20,H-30,H,'rail');
      const bwr=num('bw',4,40);
      shrinkFor(()=>spans.reduce((a,s)=>a+((s[1]-s[0])/cellS)*((H-130)/cellS)*10,0));
      spans.forEach(s=>{hbox(s[0],s[1],-15,15,70,100,'rail');
        const z0=100,z1=H-30,cols=Math.max(1,Math.round((s[1]-s[0])/cellS)),rows=Math.max(1,Math.round((z1-z0)/cellS)),cw=(s[1]-s[0])/cols,ch=(z1-z0)/rows;
        for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){const cx=s[0]+cw*(c+.5),cz=z0+ch*(r+.5),dir=((c+r)%2)?1:-1,R=Math.min(cw,ch)*0.47,pts=[];
          for(let i=0;i<=10;i++){const t=i/10,a=(c%2?Math.PI:0)+dir*t*2.3*Math.PI,rr=R*(1-0.78*t);pts.push([cx+rr*Math.cos(a),cz+rr*Math.sin(a)]);}
          ribbon(pts,bwr,12,'infill',0);}
        gapUpd(Math.min(cw,ch)*0.5);});
      break;}
    case 'concrete_slot':{
      const slot=bar;
      hbox(0,L,-60,60,H-130,H,'rail'); hbox(0,L,-60,60,0,110,'base');
      xs.forEach(x=>{vbox(x-pw/2,x+pw/2,-60,60,110,H-130,'post');info.posts++;});
      spans.forEach(s=>{const n=Math.max(1,Math.ceil((s[1]-s[0]-slot)/(fw+slot))),g=((s[1]-s[0])-n*fw)/(n+1);gapUpd(g);
        for(let j=0;j<n;j++){const xc=s[0]+g*(j+1)+fw*(j+.5);vbox(xc-fw/2,xc+fw/2,-60,60,110,H-130,'infill');info.bars++;}});
      break;}
    case 'stone_balustrade':{
      const cap=110,plh=140,fr=[[.08,1],[.07,.62],[.1,.5],[.3,1],[.12,.8],[.1,.55],[.1,.7],[.13,1]];
      xs.forEach(x=>{vbox(x-pw/2,x+pw/2,-pw/2,pw/2,0,H+40,'post');vbox(x-pw*0.6,x+pw*0.6,-pw*0.6,pw*0.6,H+40,H+80,'post');
        [[.55,50],[.8,60],[.95,60],[.8,50],[.5,30]].forEach(([k,h],i,a)=>{const z=H+80+a.slice(0,i).reduce((s,q)=>s+q[1],0);voct(x,0,pw*0.5*k/Math.cos(Math.PI/8)*0.95,z,z+h,'post',8);});info.posts++;});
      hbox(0,L,-pw*0.34,pw*0.34,H-cap,H,'rail'); hbox(0,L,-pw*0.3,pw*0.3,0,plh,'base');
      spans.forEach(s=>vbars(s[0],s[1],bar,plh,H-cap,'infill',(xc,w,z0,z1,m)=>turned(xc,w,z0,z1,m,fr)));
      break;}
    case 'cable':{
      roundPosts(pw,H-45); hrod(0,L,H-22,45,'rail',12);
      hpos(BH,H-45,bar,gap).forEach(z=>{hrod(pw/2,L-pw/2,z,bar,'infill',5);info.bars++;});
      gapUpd(BH); info.climb=true; break;}
    case 'bamboo':{
      const d=pw;
      xs.forEach(x=>{voct(x,0,d/2,0,H+100,'post',8);for(let z=150;z<H+80;z+=300)voct(x,0,d/2*1.2,z,z+22,'post',8);info.posts++;});
      const rails=[H-40,H*0.52,150].slice(0,Math.max(1,Math.min(3,Math.round(num('nr',1,3)))));
      rails.forEach(z=>{hrod(0,L,z,bar,'rail',8);});
      spans.forEach(s=>{ribbon([[s[0],170],[s[1],H-65]],bar*0.7,bar*0.7,'infill',0);ribbon([[s[0],H-65],[s[1],170]],bar*0.7,bar*0.7,'infill',0);info.bars+=0;});
      info.climb=true; gapUpd(Math.max(H/(rails.length+1)-bar,200)); break;}
    case 'mesh':{
      roundPosts(pw,H-45); hrod(0,L,H-22,45,'rail',12);
      const bwr=num('bw',2,30); shrinkFor(()=>spans.reduce((a,s)=>a+((s[1]-s[0])+(H-150))/cellS,0));
      spans.forEach(s=>{hbox(s[0],s[1],-18,18,60,100,'rail');vbox(s[0],s[0]+22,-12,12,100,H-45,'rail');vbox(s[1]-22,s[1],-12,12,100,H-45,'rail');
        hbox(s[0],s[1],-12,12,H-67,H-45,'rail');lattice(s[0],100,s[1],H-67,cellS,bwr,'infill',0,bwr);});
      info.gapMax=Math.max(0,cellS-bwr); gapUpd(60); break;}
    case 'chain':case 'rope':{
      const isChain=type==='chain', n=Math.round(num('nr',1,6)), sag=num('sag',0,600), top=H-70, bot=Math.max(250,top-(n-1)*320);
      if(isChain){roundPosts(pw,H,'post');xs.forEach(x=>voct(x,0,pw*0.62,H,H+30,'rail',12));}
      else{xs.forEach(x=>{vbox(x-pw/2,x+pw/2,-pw/2,pw/2,0,H,'post');vbox(x-pw*0.62,x+pw*0.62,-pw*0.62,pw*0.62,H,H+30,'rail');info.posts++;});}
      const rowsZ=n===1?[top]:Array.from({length:n},(_,k)=>top-k*(top-bot)/(n-1));
      for(let i=0;i<nb;i++)rowsZ.forEach(zt=>{
        const a=xs[i],b=xs[i+1],len=b-a,k=Math.max(4,Math.round(len/(isChain?45:60)));
        const pts=Array.from({length:k+1},(_,j)=>{const t=j/k;return[a+len*t,zt-sag*4*t*(1-t)];});
        if(isChain){for(let j=0;j<k;j++){const q0=pts[j],q1=pts[j+1];const alt=j%2;ribbon([q0,q1],bar,alt?5:bar,'infill',0);} }
        else{for(let j=0;j<k;j++){ribbon([pts[j],pts[j+1]],bar,bar,'infill',(j%2?3:-3));} }
        info.bars++;});
      info.climb=true; gapUpd(rowsZ.length>1?(top-bot)/(rowsZ.length-1)-bar:H); break;}
    case 'decor_panel':{
      sqPosts(pw,H-40); hbox(0,L,-20,20,H-40,H,'rail');
      const w=num('bw',6,40);
      shrinkFor(()=>spans.reduce((a,s)=>a+((s[1]-s[0])/cellS)*((H-140)/(cellS*0.87))*6,0));
      spans.forEach(s=>{hbox(s[0],s[1],-15,15,70,100,'rail');
        const z0=100,z1=H-40,R=cellS/2,dz=cellS*0.87;
        for(let r=0,z=z0;z-R<z1;r++,z=z0+R*0.2+r*dz){const off=(r%2)?cellS/2:0;
          for(let x=s[0]+R-cellS/2+off;x-R<s[1];x+=cellS){const ring=ngon(x,z,R,6,0);ring.push(ring[0]);ribbon(ring,w,12,'infill',0,[s[0],z0,s[1],z1]);}}});
      gapUpd(Math.max(0,cellS-2*w)); break;}
    case 'slat_h':{
      const sh=bar;
      xs.forEach(x=>{vbox(x-pw/2,x+pw/2,-pw/2,pw/2,0,H,'post');vbox(x-pw*0.62,x+pw*0.62,-pw*0.62,pw*0.62,H,H+28,'rail');info.posts++;});
      hpos(100,H-30,sh,gap).forEach(z=>{hbox(0,L,-(pw/2+30),-pw/2,z-sh/2,z+sh/2,'infill');info.bars++;});
      gapUpd(100); info.climb=true; break;}
    case 'slat_v':{
      sqPosts(pw,H-45); hbox(0,L,-35,35,H-45,H,'rail');
      spans.forEach(s=>{hbox(s[0],s[1],-35,35,60,110,'rail');vbars(s[0],s[1],bar,110,H-45,'infill',(xc,w,z0,z1,m)=>vbox(xc-w/2,xc+w/2,-15,15,z0,z1,m));});
      gapUpd(60); break;}
    case 'curved':{
      const b=num('bulge',50,2500), R=(L*L/4+b*b)/(2*b), cy=R-b, half=Math.asin(Math.min(1,(L/2)/R)), arcLen=2*R*half;
      const ptAt=t=>{const a=-half+2*half*t;return[L/2+R*Math.sin(a),cy-R*Math.cos(a)];};
      const nPosts=Math.max(2,Math.ceil(arcLen/maxBay)+1), nSeg=Math.max(8,Math.ceil(arcLen/160));
      const seg=(i0,i1,t0,t1,w,z0,z1,m)=>{};
      for(let i=0;i<nPosts;i++){const q=ptAt(i/(nPosts-1));plan(ngon(q[0],q[1],pw/2,12),0,H-45,'post');info.posts++;}
      const rail=(w,z0,z1,m)=>{for(let i=0;i<nSeg;i++){const a=ptAt(i/nSeg),c=ptAt((i+1)/nSeg),dx=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,nx=-uy*w/2,ny=ux*w/2,e=w*0.25;
        plan([[a[0]-ux*e+nx,a[1]-uy*e+ny],[c[0]+ux*e+nx,c[1]+uy*e+ny],[c[0]+ux*e-nx,c[1]+uy*e-ny],[a[0]-ux*e-nx,a[1]-uy*e-ny]],z0,z1,m);}};
      rail(55,H-45,H,'rail');
      const n=Math.round(num('nr',1,8)); evenly(120,H-45,n).forEach(z=>{rail(26,z-13,z+13,'infill');info.bars++;});
      gapUpd(120); gapUpd((H-45-120)/(n+1)-26); info.climb=true; info.arcLen=arcLen; break;}
    case 'glass_frame':{
      sqPosts(pw,H-50); hbox(0,L,-35,35,H-50,H,'rail');
      spans.forEach(s=>{const x0=s[0]+8,x1=s[1]-8,z0=125,z1=H-58;
        hbox(s[0],s[1],-30,30,60,115,'rail');
        front(0,glassT,[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],'glass');info.glassArea+=(x1-x0)*(z1-z0)/1e6;info.bars++;
        front(0,30,[[x0-8,z0-8],[x0+17,z0-8],[x0+17,z1+8],[x0-8,z1+8]],'rail');front(0,30,[[x1-17,z0-8],[x1+8,z0-8],[x1+8,z1+8],[x1-17,z1+8]],'rail');
        front(0,30,[[x0,z1-6],[x1,z1-6],[x1,z1+8],[x0,z1+8]],'rail');});
      gapUpd(60); break;}
    case 'double_rail':{
      roundPosts(pw,H-30);
      const n=Math.round(num('nr',1,5)), zs=n===1?[H-bar/2]:Array.from({length:n},(_,k)=>H-bar/2-k*(H-bar/2-320)/(n-1));
      zs.forEach(z=>{hrod(0,L,z,bar,'rail',12);info.bars++;});
      if(n>1)gapUpd((H-bar/2-320)/(n-1)-bar); gapUpd(H); info.climb=true; info.noGap=false; break;}
    case 'minimal':{
      xs.forEach(x=>{vbox(x-pw/2,x+pw/2,-pw/2,pw/2,0,H,'post');vbox(x-pw/2-6,x+pw/2+6,-pw/2-6,pw/2+6,H,H+18,'rail');info.posts++;});
      hpos(BH,H-30,bar,gap).forEach(z=>{hrod(pw/2,L-pw/2,z,bar,'infill',5);info.bars++;});
      gapUpd(BH); info.climb=true; break;}
    case 'glass_ss':{
      roundPosts(pw,H-50); hbox(0,L,-45,45,0,90,'base');
      spans.forEach(sp=>{const x0=sp[0]+8,x1=sp[1]-8;front(0,glassT,[[x0,90],[x1,90],[x1,H-60],[x0,H-60]],'glass');info.glassArea+=(x1-x0)*(H-150)/1e6;info.bars++;});
      hrod(0,L,H-25,50,'rail',12); gapUpd(10); break;}
    case 'glass_tint':{
      sqPosts(pw,H-45); hbox(0,L,-30,30,H-45,H,'rail');
      spans.forEach(sp=>{const x0=sp[0]+6,x1=sp[1]-6;front(0,glassT,[[x0,95],[x1,95],[x1,H-50],[x0,H-50]],'glass');info.glassArea+=(x1-x0)*(H-145)/1e6;info.bars++;});
      gapUpd(95); break;}
    case 'glass_frost':{
      roundPosts(pw,H-50);
      spans.forEach(sp=>{const x0=sp[0]+10,x1=sp[1]-10,w=x1-x0;front(0,glassT,[[x0,100],[x1,100],[x1,H-60],[x0,H-60]],'glass');info.glassArea+=w*(H-160)/1e6;info.bars++;
        const nl=Math.max(1,Math.round(w/420)),cz=(100+H-60)/2;
        for(let k=0;k<nl;k++){const cx=x0+w*(k+.5)/nl;
          [[-30,0.32,60],[28,-0.3,20],[0,0,-30]].forEach(([dx,rot,dz])=>{const pts=ngon(0,0,1,10,0).map(q=>{const X=q[0]*34,Z=q[1]*105,c=Math.cos(rot),s_=Math.sin(rot);return[cx+dx+X*c-Z*s_,cz+dz+X*s_+Z*c];});
            front(0,glassT+2,pts,'base');});
          front(0,glassT+2,[[cx-3,cz-190],[cx+3,cz-190],[cx+3,cz+40],[cx-3,cz+40]],'base');}});
      hrod(0,L,H-25,50,'rail',12); gapUpd(100); break;}
    case 'mixed':{
      sqPosts(pw,H-50); hbox(0,L,-35,35,H-50,H,'rail');
      spans.forEach(sp=>{hbox(sp[0],sp[1],-30,30,60,115,'rail');
        const x0=sp[0]+60,x1=sp[1]-60;front(0,glassT,[[x0,115],[x1,115],[x1,H-55],[x0,H-55]],'glass');info.glassArea+=(x1-x0)*(H-170)/1e6;info.bars++;
        [[sp[0],sp[0]+40],[sp[1]-40,sp[1]]].forEach(q=>vbox(q[0],q[1],-18,18,115,H-50,'infill'));});
      gapUpd(60); break;}
    case 'stone_pillar':{
      xs.forEach(x=>{vbox(x-pw/2,x+pw/2,-pw/2,pw/2,0,H-30,'post');vbox(x-pw*0.6,x+pw*0.6,-pw*0.6,pw*0.6,H-30,H+20,'post');info.posts++;});
      const n=Math.round(num('nr',1,10));
      spans.forEach(sp=>{evenly(80,H-30,n).forEach(z=>{hbox(sp[0],sp[1],-10,10,z-bar/2,z+bar/2,'infill');info.bars++;});hbox(sp[0],sp[1],-30,30,H-30,H,'rail');});
      gapUpd(80); gapUpd((H-30-80)/(n+1)-bar); info.climb=true; break;}
    case 'geometric':{
      sqPosts(pw,H-40); hbox(0,L,-20,20,H-40,H,'rail');
      const w=num('bw',6,40);
      shrinkFor(()=>spans.reduce((a,sp)=>a+((sp[1]-sp[0])/cellS)*((H-140)/cellS)*8,0));
      spans.forEach(sp=>{hbox(sp[0],sp[1],-15,15,70,100,'rail');
        const z0=100,z1=H-40,cols=Math.max(1,Math.round((sp[1]-sp[0])/cellS)),rows=Math.max(1,Math.round((z1-z0)/cellS)),cw=(sp[1]-sp[0])/cols,ch=(z1-z0)/rows;
        for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){const cx=sp[0]+cw*(c+.5),cz=z0+ch*(r+.5);
          [0.92,0.5].forEach(k=>{const a=cw*k/2,b=ch*k/2,ring=[[cx-a,cz-b],[cx+a,cz-b],[cx+a,cz+b],[cx-a,cz+b],[cx-a,cz-b]];ribbon(ring,w,14,'infill',0);});}
        gapUpd(Math.min(cw,ch)*0.5-w);});
      break;}
    case 'double_h':{
      roundPosts(pw,H-45); hrod(0,L,H-22,45,'rail',12);
      const n=Math.round(num('nr',1,6));
      evenly(150,H-60,n).forEach(z=>[-1,1].forEach(sd=>{hrod(pw/2,L-pw/2,z+sd*28,bar,'infill',8);info.bars++;}));
      gapUpd(150); gapUpd((H-60-150)/(n+1)-60); info.climb=true; break;}
  }
  const mats={post:{fin:p.postFin,hex:p.postHex},rail:{fin:p.railFin,hex:p.railHex},infill:{fin:p.infillFin,hex:p.infillHex},glass:{fin:'glass',hex:p.glassHex},base:{fin:p.baseFin,hex:p.baseHex}};
  info.L=type==='curved'?(info.arcLen||L):L;info.chord=L;info.H=H;info.solids=S.length;info.gapMax=Math.round(info.gapMax*10)/10;
  info.noGap=['glass_clamp','glass_frame'].includes(type);
  info.horizontal=info.climb;
  info.rise=Math.round(L*T);
  if(S.length>2500)info.warn.push('Too many parts ('+S.length+'). Use a shorter railing or a bigger pattern size.');
  return{solids:S,info,mats,params:Object.assign({},p,{L,H})};
}
function colors(res){const o={};Object.keys(res.mats).forEach(k=>o[k]=res.mats[k].hex);return o;}
const EXTRA=['glass_ss','glass_tint','glass_frost','mixed','stone_pillar','geometric','double_h'];
const SLOTL={
 glass_clamp:{post:'Posts',rail:'Handrail and clamps',glass:'Glass'},steel_tube:{post:'Posts',rail:'Handrail',infill:'Tubes'},iron_bar:{post:'Posts',rail:'Rails',infill:'Bars'},alu_rail:{post:'Posts',rail:'Top rail',infill:'Rails',base:'Base plates'},
 wood_rail:{post:'Posts',rail:'Top beam and caps',infill:'Beams'},wrought_scroll:{post:'Posts',rail:'Rails',infill:'Scrolls'},concrete_slot:{post:'Piers',rail:'Top beam',infill:'Fins',base:'Plinth'},
 stone_balustrade:{post:'Piers and finials',rail:'Cap',infill:'Balusters',base:'Plinth'},cable:{post:'Posts',rail:'Handrail',infill:'Cables'},bamboo:{post:'Poles',rail:'Rails',infill:'Cross braces'},
 mesh:{post:'Posts',rail:'Frame and handrail',infill:'Wires'},chain:{post:'Posts',rail:'Post caps',infill:'Chains'},rope:{post:'Posts',rail:'Post caps',infill:'Ropes'},decor_panel:{post:'Posts',rail:'Frame',infill:'Pattern'},
 slat_h:{post:'Posts',rail:'Post caps',infill:'Slats'},slat_v:{post:'Posts',rail:'Top and bottom rail',infill:'Slats'},curved:{post:'Posts',rail:'Top rail',infill:'Rails'},glass_frame:{post:'Posts',rail:'Frames and rails',glass:'Glass'},
 double_rail:{post:'Posts',rail:'Handrails'},minimal:{post:'Posts',rail:'Post caps',infill:'Cables'},
 glass_ss:{post:'Posts',rail:'Handrail',glass:'Glass',base:'Bottom channel'},glass_tint:{post:'Posts',rail:'Top rail',glass:'Tinted glass'},glass_frost:{post:'Posts',rail:'Handrail',glass:'Frosted glass',base:'Etched pattern'},
 mixed:{post:'Wood posts',rail:'Wood rails',infill:'Wood bars',glass:'Glass'},stone_pillar:{post:'Stone pillars',rail:'Top rail',infill:'Flat bars'},geometric:{post:'Posts',rail:'Frame',infill:'Pattern'},double_h:{post:'Posts',rail:'Handrail',infill:'Paired tubes'}};
root.RailingGeom={TYPES,EXTRA,SLOTL,defaults,generate,colors,FINH};
})(typeof window!=='undefined'?window:globalThis);
