/* EVFurniture preview renderer, shared by every tool dialog, the contact sheets and the manual.
   Copied from EVArchit's stair_geom.js renderer and cleaned (no stair code, no loft animation, added side view and areas).
   Input = result of a *_geom.js generate(): {solids, info}. Everything in millimetres.
   solid kinds: {k:'plan', poly:[[x,y],..], z0, z1, m}   polygon extruded from z0 to z1
                {k:'vert', p0:[x,y], p1:[x,y], prof:[[s,z],..], th, m}   profile in the vertical plane through p0-p1, extruded th (centred)
   Modes: iso (camera at +x,-y,+z: the FRONT of a piece of furniture is -Y) | front | side (seen from +x, front on the left) | plan. */
(function(root){
'use strict';
function area2(P){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;}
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
function project(q,mode){return mode==='plan'?[q[0],-q[1]]:mode==='front'?[q[0],-q[2]]:mode==='side'?[q[1],-q[2]]:[(q[0]+q[1])*.866,(q[0]-q[1])*.5-q[2]];}


/* returns {svg, box:[x0,y0,x1,y1]} */
function render(res,colors,o){
  o=o||{};const mode=o.mode||'iso',cnt=o.count==null?res.solids.length:o.count;
  const items=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  res.solids.slice(0,cnt).forEach(s=>{const fs=facesOf(s);
    let cx=0,cy=0,cz=0,c=0;fs.forEach(f=>f.p.forEach(q=>{cx+=q[0];cy+=q[1];cz+=q[2];c++;}));cx/=c;cy/=c;cz/=c;
    items.push({fs,m:s.m,key:mode==='plan'?cz:mode==='front'?-cy:mode==='side'?cx:(cx-cy)*.9+cz*.35});});
  items.sort((a,b)=>a.key-b.key);
  let out='';
  items.forEach(it=>{const col=colors[it.m]||'#999';
    const fl=it.fs.map(f=>({f,vis:mode==='plan'?f.n[2]>0.5:mode==='front'?f.n[1]<-0.5:mode==='side'?f.n[0]>0.5:(f.n[0]*VIEW[0]+f.n[1]*VIEW[1]+f.n[2]*VIEW[2]>1e-6)})).filter(x=>x.vis);
    fl.sort((a,b)=>{const d=q=>q.f.p.reduce((s,v)=>s+(v[0]-v[1])*.9+v[2]*.35,0)/q.f.p.length;return d(a)-d(b);});
    fl.forEach(({f})=>{const pts=f.p.map(q=>project(q,mode));pts.forEach(q=>{x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);});
      const lt=Math.max(0,f.n[0]*LIGHT[0]+f.n[1]*LIGHT[1]+f.n[2]*LIGHT[2]),fac=mode==='plan'?1:mode==='front'||mode==='side'?.8+.2*lt:.55+.55*lt;
      out+=`<polygon points="${pts.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="${shade(col,fac)}" stroke="rgba(0,0,0,.35)" stroke-width="${o.sw==null?6:o.sw}" stroke-linejoin="round"/>`;});});
  return{svg:out,box:[x0,y0,x1,y1]};
}
function boxOf(res,mode){const r=render(res,{},{mode,sw:0});return r.box;}
function volumes(res){const V={};res.solids.forEach(s=>{let v=0;if(s.k==='plan')v=Math.abs(area2(s.poly))*(s.z1-s.z0);else v=Math.abs(area2(s.prof))*s.th;V[s.m]=(V[s.m]||0)+v/1e9;});return V;}
/* surface area per slot in m2 (all faces of every solid): upholstery cover, finish areas */
function areas(res){const A={};res.solids.forEach(s=>{let a=0;facesOf(s).forEach(f=>{let nx=0,ny=0,nz=0;const P=f.p;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];nx+=(p[1]-q[1])*(p[2]+q[2]);ny+=(p[2]-q[2])*(p[0]+q[0]);nz+=(p[0]-q[0])*(p[1]+q[1]);}a+=Math.hypot(nx,ny,nz)/2;});A[s.m]=(A[s.m]||0)+a/1e6;});return A;}
function allPoints(s){const P=[];if(s.k==='plan'){s.poly.forEach(q=>{P.push([q[0],q[1],s.z0],[q[0],q[1],s.z1]);});}
  else{const dx=s.p1[0]-s.p0[0],dy=s.p1[1]-s.p0[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy,ny=ux,h=s.th/2;s.prof.forEach(q=>{[-h,h].forEach(o=>P.push([s.p0[0]+q[0]*ux+o*nx,s.p0[1]+q[0]*uy+o*ny,q[1]]));});}return P;}
root.EVRender={render,boxOf,volumes,areas,shade,facesOf,allPoints,area2};
})(typeof window!=='undefined'?window:globalThis);
