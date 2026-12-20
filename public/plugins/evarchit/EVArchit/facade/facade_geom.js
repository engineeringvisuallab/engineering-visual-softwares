/* EV-Facade geometry generator (solid-list format shared with EV-Stair / EV-Wall / EV-Balcony, see common/solids.rb).
   Local axes (mm): x runs along the wall from the left end of the element, the wall face is the plane y = 0,
   the element projects OUTWARD to -Y (same outside direction as EV-Wall), z = 0 is the bottom of the element
   (the clicked height on the wall). Surround: the opening bottom (top of the sill) is z = 0. */
(function(root){
'use strict';
const TYPES=[['chhajja','Chhajja / sunshade slab'],['fins','Vertical fins'],['louvers','Horizontal louvers'],['jali','Jali (perforated) screen'],['brise','Brise-soleil frame'],
  ['cladding','Cladding panel grid'],['band','Decorative band / cornice'],['pilasters','Pilasters'],['surround','Window surround'],['colonnade','Arched colonnade / portico']];
const FINH={concrete:'#A8A8A4',stone:'#9A8F80',painted:'#F2F2EE',plaster:'#E4DDD0',brick:'#A9452F',steel:'#2B2F33',alu:'#3E4348',oak:'#B98B5A',walnut:'#5B3A24'};

function defaults(type){
  const b={type,W:2400,H:2400,D:400,T:60,sp:300,sp2:500,n:4,angle:30,tip:60,taper:0,bw:20,pattern:'grid',profile:'cornice',head:'cornice',sillX:80,aw:150,
    pw:600,ph:1200,jt:10,stagger:true,mix:'none',cap:true,entab:true,col:300,bay:1400,at:200,
    mainFin:'plaster',mainHex:FINH.plaster,frameFin:'concrete',frameHex:FINH.concrete,trimFin:'concrete',trimHex:'#B9B9B4',accentFin:'painted',accentHex:'#C9A27A'};
  const set=(o)=>Object.assign(b,o);
  switch(type){
    case 'chhajja': set({W:2400,H:600,D:600,T:150,tip:60,n:3,mainFin:'concrete',mainHex:FINH.concrete,frameFin:'concrete',frameHex:'#9E9E9A'}); break;
    case 'fins': set({W:2400,H:2400,D:400,T:60,sp:300,taper:0,mainFin:'concrete',mainHex:FINH.concrete,frameFin:'steel',frameHex:FINH.steel}); break;
    case 'louvers': set({W:2400,H:2000,D:250,T:20,sp:120,angle:30,mainFin:'alu',mainHex:'#6B7077',frameFin:'alu',frameHex:FINH.alu}); break;
    case 'jali': set({W:1200,H:2000,D:100,T:60,sp:150,bw:25,pattern:'diamond',mainFin:'concrete',mainHex:'#B9B1A0',frameFin:'concrete',frameHex:'#9E9E9A'}); break;
    case 'brise': set({W:2400,H:2400,D:500,T:25,sp:600,sp2:500,mainFin:'concrete',mainHex:'#B9B9B4',frameFin:'concrete',frameHex:'#9E9E9A'}); break;
    case 'cladding': set({W:3000,H:2400,T:20,pw:600,ph:1200,jt:10,stagger:true,mix:'none',mainFin:'stone',mainHex:'#9A8F80',accentFin:'stone',accentHex:'#6F665A',frameFin:'steel',frameHex:FINH.steel}); break;
    case 'band': set({W:3000,H:400,D:250,profile:'cornice',mainFin:'plaster',mainHex:'#EDE7DA',frameFin:'plaster',frameHex:'#D8CDB8'}); break;
    case 'pilasters': set({W:3600,H:3000,D:150,n:4,pw:300,cap:true,entab:true,mainFin:'plaster',mainHex:'#EDE7DA',trimFin:'stone',trimHex:'#CFC6B4',frameFin:'plaster',frameHex:'#D8CDB8'}); break;
    case 'surround': set({W:1200,H:1500,D:60,aw:150,sillX:80,head:'cornice',mainFin:'plaster',mainHex:'#F2EEE4',trimFin:'stone',trimHex:'#CFC6B4'}); break;
    case 'colonnade': set({W:4200,H:3200,D:1500,T:150,n:3,bay:1400,col:300,at:200,mainFin:'plaster',mainHex:'#EDE7DA',trimFin:'stone',trimHex:'#CFC6B4',frameFin:'stone',frameHex:'#9A8F80'}); break;
  }
  return b;
}
const r1=v=>Math.round(v*10)/10;
const area2=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};
/* Sutherland-Hodgman clip of a polygon to an axis-aligned rectangle */
function clipRect(P,x0,z0,x1,z1){
  const edges=[[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]];
  for(const [ax,v,sg] of edges){
    const out=[];
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length],ia=sg*(a[ax]-v)>=-1e-9,ib=sg*(b[ax]-v)>=-1e-9;
      if(ia)out.push(a);
      if(ia!==ib){const t=(v-a[ax])/(b[ax]-a[ax]);out.push(ax===0?[v,a[1]+t*(b[1]-a[1])]:[a[0]+t*(b[0]-a[0]),v]);}
    }
    P=out; if(P.length<3)return [];
  }
  return P;
}
function arcPts(cx,cz,r,a0,a1,n){return Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+r*Math.cos(a),cz+r*Math.sin(a)];});}

function generate(pp){
  const p=Object.assign(defaults(pp.type),pp), S=[], type=p.type;
  const num=(k,lo,hi)=>Math.min(Math.max(+p[k]||0,lo),hi);
  let W=num('W',100,30000), H=num('H',0,12000), D=num('D',20,3000), T=num('T',5,600);
  const info={type,count:0,warn:[]};
  let tw=W; // total width on the wall (differs from W for surround and colonnade)

  const plan=(poly,z0,z1,m)=>{if(poly.length<3||z1-z0<0.5||Math.abs(area2(poly))<4)return;S.push({k:'plan',poly:poly.map(q=>[r1(q[0]),r1(q[1])]),z0:r1(z0),z1:r1(z1),m});};
  const vert=(a,b,prof,th,m)=>{if(Math.hypot(b[0]-a[0],b[1]-a[1])<1||prof.length<3||Math.abs(area2(prof))<4||th<0.5)return;
    S.push({k:'vert',p0:[r1(a[0]),r1(a[1])],p1:[r1(b[0]),r1(b[1])],prof:prof.map(q=>[r1(q[0]),r1(q[1])]),th:r1(th),m});};
  const box=(x0,x1,y0,y1,z0,z1,m)=>plan([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1,m);
  /* profile in the plane perpendicular to the wall through x = xc: s = distance out from the wall, extruded w along x */
  const perp=(xc,w,prof,m)=>vert([xc,0],[xc,-100],prof,w,m);
  /* profile in a plane parallel to the wall at y = yc: s = x, extruded th in depth */
  const front=(yc,th,prof,m)=>vert([0,yc],[100,yc],prof,th,m);
  const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];

  switch(type){
    case 'chhajja':{
      const tip=Math.min(num('tip',10,T),T);
      perp(W/2,W,[[0,0],[D,0],[D,tip],[0,T]],'main');
      perp(W/2,W,[[D-30,tip],[D,tip],[D,tip+70],[D-30,tip+70+(T-tip)*0.0]],'frame'); // front upstand lip
      const nb=Math.round(num('n',0,12)), bh=H;
      if(bh>5&&nb>0){ const bd=D*0.85; for(let i=0;i<nb;i++){const x=nb===1?W/2:150+i*(W-300)/(nb-1);perp(x,100,[[0,0],[bd,0],[0,-bh]],'frame');} }
      info.shadeDepth=D; info.pf=D/Math.max(H||1500,1);
      break;}
    case 'fins':{
      const sp=num('sp',60,2000), n=Math.max(1,Math.floor((W-T)/sp)+1), used=(n-1)*sp, off=(W-used)/2, tp=Math.min(Math.max(+p.taper||0,0),0.8), Dt=D*(1-tp);
      for(let i=0;i<n;i++){const x=off+i*sp;perp(x,T,[[0,0],[D,0],[Dt,H],[0,H]],'main');}
      box(0,W,-45,0,0,45,'frame'); box(0,W,-45,0,H-45,H,'frame');
      info.count=n; info.pf=D/sp; info.shadeDepth=D; info.gapClear=sp-T;
      break;}
    case 'louvers':{
      const a=num('angle',0,75)*Math.PI/180, pitch=num('sp',40,600), drop=D*Math.tan(a), bt=Math.max(T,5), fw=40;
      const n=Math.max(1,Math.floor((H-drop-bt)/pitch)+1);
      for(let i=0;i<n;i++){const z=drop+i*pitch;perp(W/2,W-2*fw,[[0,z+bt],[D,z+bt-drop],[D,z-drop+0],[0,z]],'main');}
      box(0,fw,-D,0,0,H,'frame'); box(W-fw,W,-D,0,0,H,'frame');
      info.count=n; info.pf=D/pitch; info.shadeDepth=D; info.openRatio=Math.max(0,1-(bt+drop)/pitch);
      if(a>=1.3)info.warn.push('Blades are almost vertical.');
      break;}
    case 'jali':{
      const gap=D, th=T, yc=-(gap+th/2), cell=num('sp',50,600), bw=num('bw',8,100), pat=p.pattern||'grid', fw=Math.max(bw*1.6,40);
      const bar=(x0,z0,x1,z1)=>{ // bar of width bw along the line (x0,z0)-(x1,z1), clipped to the screen
        const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),nx=-dz/l*bw/2,nz=dx/l*bw/2;
        const P=clipRect([[x0+nx,z0+nz],[x1+nx,z1+nz],[x1-nx,z1-nz],[x0-nx,z0-nz]],0,0,W,H); if(P.length>=3)front(yc,th,P,'main'); };
      if(pat==='grid'||pat==='star'){
        for(let x=cell/2;x<W;x+=cell)bar(x,-10,x,H+10);
        for(let z=cell/2;z<H;z+=cell)bar(-10,z,W+10,z);
      }
      if(pat==='diamond'||pat==='star'){
        const c=cell*(pat==='star'?1:1);
        for(let k=-H-c;k<W+c;k+=c){bar(k-10,-10,k+H+10,H+10); }
        for(let k=-c;k<W+H+c;k+=c){bar(k+10,-10,k-H-10,H+10); }
      }
      if(pat==='circles'){
        for(let x=cell/2;x<W;x+=cell)for(let z=cell/2;z<H;z+=cell){
          const r=cell*0.38,P=arcPts(x,z,r,0,2*Math.PI,8).slice(0,8),Q=arcPts(x,z,r-bw,0,2*Math.PI,8).slice(0,8);
          for(let i=0;i<8;i++){const j=(i+1)%8;const poly=clipRect([P[i],P[j],Q[j],Q[i]],0,0,W,H);if(poly.length>=3)front(yc,th,poly,'main');}
        }
        for(let x=0;x<=W+1;x+=cell)bar(Math.min(x,W-bw/2),-10,Math.min(x,W-bw/2),H+10);
        for(let z=0;z<=H+1;z+=cell)bar(-10,Math.min(z,H-bw/2),W+10,Math.min(z,H-bw/2));
      }
      // frame
      front(yc,th+10,rect(0,0,fw,H),'frame'); front(yc,th+10,rect(W-fw,0,W,H),'frame');
      front(yc,th+10,rect(0,0,W,fw),'frame'); front(yc,th+10,rect(0,H-fw,W,H),'frame');
      // four wall brackets
      [[fw*0.5,fw*0.5],[W-fw*0.5,fw*0.5],[fw*0.5,H-fw*0.5],[W-fw*0.5,H-fw*0.5]].forEach(q=>box(q[0]-15,q[0]+15,-gap,0,q[1]-15,q[1]+15,'frame'));
      info.openRatio=pat==='grid'?Math.pow(1-bw/cell,2):pat==='circles'?0.45:pat==='star'?Math.max(0.1,Math.pow(1-bw/cell,2)*0.55):Math.max(0.1,1-2*bw*1.414/cell);
      info.shadeDepth=gap+th; D=gap+th;
      break;}
    case 'brise':{
      const nh=Math.max(2,Math.round(H/num('sp2',100,2000))+1), nv=Math.max(2,Math.round(W/num('sp',100,2000))+1);
      for(let j=0;j<nh;j++){const z=j*(H-T)/(nh-1);box(0,W,-D,0,z,z+T,'main');}
      for(let i=0;i<nv;i++){const x=i*(W-T)/(nv-1);box(x,x+T,-D,0,0,H,'frame');}
      info.count=nh+nv; info.pf=D/(H/(nh-1)); info.shadeDepth=D; info.cellW=W/(nv-1)-T; info.cellH=H/(nh-1)-T;
      break;}
    case 'cladding':{
      let pw=num('pw',100,3000), ph=num('ph',100,4000); const jt=num('jt',2,40), gap=40;
      let rows,cols; for(let g=0;g<6;g++){rows=Math.ceil(H/ph);cols=Math.ceil(W/pw)+1;if(rows*cols<=1500)break;pw*=1.5;ph*=1.5;}
      D=gap+T;
      for(let r=0;r<rows;r++){
        const off=(p.stagger&&r%2)?pw/2:0;
        for(let c=-1;c<cols;c++){
          let x0=c*pw-off+jt/2, x1=(c+1)*pw-off-jt/2, z0=r*ph+jt/2, z1=(r+1)*ph-jt/2;
          x0=Math.max(x0,0);x1=Math.min(x1,W);z1=Math.min(z1,H); if(x1-x0<5||z1-z0<5)continue;
          const m=(p.mix==='checker'&&(r+c)%2===0)||(p.mix==='stripes'&&r%2===1)?'accent':'main';
          box(x0,x1,-D,-gap,z0,z1,m); info.count++;
        }
      }
      const nr=Math.floor(W/600)+1; for(let i=0;i<nr;i++){const x=nr===1?W/2:20+i*(W-40)/(nr-1);box(x-20,x+20,-gap,0,0,H,'frame');}
      info.shadeDepth=0;
      break;}
    case 'band':{
      const pr=p.profile||'cornice', h=H;
      const P={cornice:[[0,0],[D*.3,0],[D*.3,h*.2],[D*.6,h*.2],[D*.6,h*.45],[D,h*.55],[D,h*.8],[D*.7,h*.8],[D*.7,h],[0,h]],
        stepped:[[0,0],[D*.3,0],[D*.3,h*.25],[D*.6,h*.25],[D*.6,h*.5],[D,h*.5],[D,h],[0,h]],
        plain:[[0,0],[D,0],[D,h],[0,h]],
        dentil:[[0,h*.55],[D,h*.55],[D,h],[0,h]]}[pr]||[[0,0],[D,0],[D,h],[0,h]];
      perp(W/2,W,P,'main');
      if(pr==='dentil'){ perp(W/2,W,[[0,h*.2],[D*.55,h*.2],[D*.55,h*.55],[0,h*.55]],'main');
        const dw=Math.max(h*.16,30),st=dw*2,n=Math.floor((W-dw)/st)+1,off=(W-((n-1)*st+dw))/2;
        for(let i=0;i<n;i++){const x=off+i*st;box(x,x+dw,-D*.5,0,0,h*.2,'frame');} info.count=n; }
      info.shadeDepth=D;
      break;}
    case 'pilasters':{
      const n=Math.max(1,Math.round(num('n',1,20))), pw=num('pw',100,1200), cap=!!p.cap, bh=cap?pw*0.5:0, ch=cap?pw*0.45:0;
      for(let i=0;i<n;i++){
        const x=n===1?W/2:pw/2+i*(W-pw)/(n-1);
        if(cap){box(x-pw/2-25,x+pw/2+25,-(D+20),0,0,bh,'trim');box(x-pw/2-30,x+pw/2+30,-(D+30),0,H-ch,H,'trim');}
        box(x-pw/2,x+pw/2,-D,0,bh,H-ch,'main');
        // two shallow flutes drawn as thin grooves would cost parts; use a raised center panel on wide pilasters
        if(pw>=250)box(x-pw*0.16,x+pw*0.16,-(D+10),-D,bh+pw*0.3,H-ch-pw*0.3,'frame');
      }
      if(p.entab){const ew=pw*0.6;box(0,W,-(D+40),0,H,H+ew,'frame');box(-20,W+20,-(D+70),0,H+ew,H+ew+40,'trim');}
      info.count=n; info.shadeDepth=D; info.totalH=H+(p.entab?pw*0.6+40:0); info.clear=(W-n*pw)/Math.max(n-1,1);
      break;}
    case 'surround':{
      const ow=W, oh=H, aw=num('aw',40,600), sx=num('sillX',0,300), tot=ow+2*aw; tw=tot;
      box(0,aw,-D,0,0,oh,'main'); box(aw+ow,tot,-D,0,0,oh,'main');
      box(0,tot,-D,0,oh,oh+aw,'main');
      // projecting sill below the opening
      box(aw-sx,aw+ow+sx,-(D+70),0,-70,0,'trim'); box(aw-sx+20,aw+ow+sx-20,-D,0,-170,-70,'trim');
      const hd=p.head||'cornice', top=oh+aw;
      if(hd==='cornice'){box(-60,tot+60,-(D+50),0,top,top+60,'trim');box(-30,tot+30,-(D+25),0,top+60,top+100,'trim');}
      else if(hd==='pediment'){const ph=tot*0.22; box(-60,tot+60,-(D+40),0,top,top+50,'trim');
        front(-(D+40)/2,D+40,[[-60,top+50],[tot+60,top+50],[tot/2,top+50+ph]],'trim');}
      else if(hd==='keystone'){box(tot/2-70,tot/2+70,-(D+30),0,top-aw*0.2,top+aw*0.9,'trim');box(-40,tot+40,-(D+20),0,top,top+40,'trim');}
      info.shadeDepth=D+70; info.totalH=top+(hd==='pediment'?tot*0.22+50:100); info.openW=ow; info.openH=oh; info.totalW=tot;
      break;}
    case 'colonnade':{
      const n=Math.max(1,Math.round(num('n',1,8))), col=num('col',100,800), bay=Math.max(num('bay',col+600,6000),col+600), slab=T;
      const ri=(bay-col)/2, at=Math.min(num('at',60,600),col/2), ro=ri+at;
      const ch=H-slab-ri-at; tw=n*bay+col; W=tw;
      if(ch<1800)info.warn.push('Columns are only '+Math.round(ch)+' mm high: increase the total height or reduce the bay width.');
      const yf=-D+col/2, pc=col*0.5;
      box(0,tw,-D,0,-80,0,'frame');
      for(let k=0;k<=n;k++){
        const xc=col/2+k*bay;
        box(xc-col/2,xc+col/2,-D,-D+col,0,Math.max(ch,200),'main');
        box(xc-col/2-30,xc+col/2+30,-D-30,-D+col+30,0,150,'trim'); box(xc-col/2-30,xc+col/2+30,-D-30,-D+col+30,Math.max(ch,200)-150,Math.max(ch,200),'trim');
        box(xc-col/2,xc+col/2,-pc,0,0,Math.max(ch,200),'main');
      }
      for(let k=0;k<n;k++){
        const xc=col/2+(k+.5)*bay, z=Math.max(ch,200);
        const outer=arcPts(xc,z,ro,0,Math.PI,16), inner=arcPts(xc,z,ri,Math.PI,0,16);
        front(yf,col,outer.concat(inner),'trim');
        const sp=[[xc-bay/2,z],[xc+bay/2,z],[xc+bay/2,z+ro+at+10],[xc-bay/2,z+ro+at+10]];
        const sp2=[[xc+bay/2,z],[xc+ro,z]].concat(arcPts(xc,z,ro,0,Math.PI,16)).concat([[xc-bay/2,z],[xc-bay/2,z+ro+at+10],[xc+bay/2,z+ro+at+10]]);
        front(yf,col,sp2,'main');
      }
      box(-60,tw+60,-D-60,0,H-slab,H,'frame'); box(-80,tw+80,-D-80,-D-60,H-slab,H-slab+60,'trim');
      info.count=n; info.shadeDepth=D; info.clearH=ch; info.clearBay=ri*2; info.totalW=tw; info.floor=(tw*(D))/1e6;
      break;}
  }
  /* info */
  const mats={main:{fin:p.mainFin,hex:p.mainHex},frame:{fin:p.frameFin,hex:p.frameHex},trim:{fin:p.trimFin,hex:p.trimHex},accent:{fin:p.accentFin,hex:p.accentHex}};
  const totalW=type==='surround'?info.totalW:(type==='colonnade'?tw:W);
  Object.assign(info,{W:totalW,H:type==='surround'?info.totalH:(type==='pilasters'?info.totalH:H),D,faceArea:totalW*(type==='surround'?info.totalH:(type==='chhajja'?0:H))/1e6,totalW,solids:S.length});
  info.dropAt60=(info.shadeDepth||0)*Math.tan(60*Math.PI/180);
  const params=Object.assign({},p,{W:type==='colonnade'?tw:W});
  return{solids:S,info,mats,params};
}
function colors(res){const o={};Object.keys(res.mats).forEach(k=>o[k]=res.mats[k].hex);return o;}
root.FacadeGeom={TYPES,defaults,generate,colors,FINH};
})(typeof window!=='undefined'?window:globalThis);
