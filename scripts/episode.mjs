// Heilbronn phantom — fresh build. 22 shots, 1654 frames (55.11s voice, 30fps).
// Every pose is a pure function of (frame, seconds). No external imports.
export const frames=1654
// [start, exclusive end, caption, emphasis] — shot start+6 .. shot end-4.
// Last caption ends 1642, leaving 12 frames clear before 1654.
export const words=[
 [6,62,'40 جريمة',1],[72,128,'مين دي؟'],
 [138,186,'سرقة.. قتل'],[196,243,'3 دول',1],
 [253,336,'DNA',1],[346,429,'أكيد؟'],
 [439,508,'الشبح',1],[518,586,'300 ألف',1],
 [596,653,'آلاف الساعات'],[663,719,'ولا أثر'],
 [729,813,'راجل؟'],[823,906,'الشبح!',1],
 [916,958,'إزاي؟'],[968,1009,'الغلط فين'],
 [1019,1095,'ركّز'],[1105,1181,'العصاية!',1],
 [1191,1252,'متعقمة'],[1262,1323,'DNA لسه',1],
 [1333,1403,'هي دي',1],[1413,1483,'شغلها بس'],
 [1493,1566,'سنين'],[1576,1642,'تاني!',1]
]
export const notes=[]
// Hits anchored to visible contacts: pins, stamp, money, head-bang, device,
// swab reveal, steam, factory reach, bag hook, run steps, pack open.
export const hits=[
 [40,'click'],[210,'click'],[224,'click'],[238,'click'],[392,'click'],
 [470,'step'],[556,'wash'],[700,'click'],[862,'peep'],[1050,'click'],
 [1120,'click'],[1200,'wash'],[1365,'click'],[1430,'click'],
 [1505,'step'],[1540,'step'],[1608,'click']
]
// Fly-through / dissolve boundaries (shot list: FT 10, DZ 6, CUT 5).
const FT=[66,190,340,512,657,817,910,1099,1256,1407]
const DZ=[247,590,962,1185,1327,1570]
export const shutter=f=>{
 for(const b of FT)if(f>b-7&&f<b)return .22
 for(const b of DZ)if(f>b-4&&f<b+4)return .1
 return 0
}
// Shot ranges: round(seconds*30) halves of the 11 scenes.
const R=[[0,66],[66,132],[132,190],[190,247],[247,340],[340,433],[433,512],[512,590],
 [590,657],[657,723],[723,817],[817,910],[910,962],[962,1013],[1013,1099],[1099,1185],
 [1185,1256],[1256,1327],[1327,1407],[1407,1487],[1487,1570],[1570,1654]]

export function build(api){
 const {root,scene,cam,light,practical,sunLight,keeper,group,ball,box,cyl,ring,rod,curve,
  bubble,glow,shadow,mesh,mat,lit,surface,step,cl,mix,pi,tau,sin,cos,ease,spring,V,reach}=api
 light(0,0,1);sunLight.color.set(0xfff1d6)

 const BLUE=0x2563eb,GRAY=0x9aa3ad,GREEN=0x22a55b,YELLOW=0xf7b500,ORANGE=0xf97316,
  WHITE=0xfff7e8,BLACK=0x141824,RED=0xe63946,TEAL=0x12b5a5,PINK=0xff7bac,CREAM=0xffe8c2

 // ---- cast: one colour + one accessory ----
 function bean(parent,kind,x,z,ry=0){
  const paint={det:BLUE,ghost:GRAY,asylum:GREEN,worker:YELLOW,suspect:ORANGE}[kind]
  const f=keeper(parent,kind==='det',paint)
  f.a.position.set(x,0,z);f.a.rotation.y=ry
  if(kind!=='det')f.hat.visible=false
  if(kind==='ghost'){
   ball(f.head,GRAY,0,0,.02,.56,.54,.52)
   const q=group(f.a,0,2.78,0);f.q=q
   curve(q,lit(0xffd23f,1.6),[[-.17,.16,0],[-.16,.36,0],[.05,.44,0],[.19,.3,0],[.1,.12,0],[0,.02,0]],.055)
   ball(q,lit(0xffd23f,1.6),0,-.24,0,.075)
  }
  if(kind==='worker'){
   ring(f.head,WHITE,0,.3,-.05,.46,.035,true)
   for(let i=0;i<8;i++){const a=i*tau/8;ball(f.head,WHITE,.4*sin(a),.34,.4*cos(a)-.05,.05)}
  }
  if(kind==='asylum'){
   const p=box(f.body,WHITE,0,.22,.36,.52,.68,.045);p.rotation.x=-.12
   for(let i=0;i<4;i++)box(p,0x8a93a3,0,.28-i*.17,.6,.72,.07,.1)
  }
  if(kind==='suspect'){
   const p=box(f.body,WHITE,0,.3,.35,.56,.44,.04)
   rod(p,BLACK,[-.05,.28,.6],[-.05,-.28,.6],.07);rod(p,BLACK,[-.16,.12,.6],[-.05,.28,.6],.06)
  }
  return f
 }
 const pose=(f,o={})=>f.pose({left:o.l??.22,right:o.r??.22,look:o.look||0,pitch:o.pitch||0,
  tilt:o.tilt||0,shock:o.shock||0,happy:o.happy||0,angry:o.angry||0,say:o.say||0,aim:o.aim||0,blink:o.blink,
  travel:o.travel??0,heading:o.heading??0,strideEnd:o.strideEnd??0,walk:o.walk??0,run:!!o.run})
 // Straight-lane travel (BUILD.md): root = start + sin/cos(heading)*travel.
 const lane=(f,x0,z0,heading,travel,strideEnd,walk,run=false)=>{
  f.a.position.set(x0+sin(heading)*travel,0,z0+cos(heading)*travel)
  f.a.rotation.y=heading
  return {travel,heading,strideEnd,walk,run}}

 // ---- deterministic environment helpers ----
 const hash=(i,salt=0)=>{const v=Math.sin(i*127.1+salt*311.7)*43758.5453;return v-Math.floor(v)}
 function panel(parent,x,y,z=-4.4,w=2.4,h=4.4,kind='paint',c=0x6b7f9e,v=0){
  return box(parent,surface(kind,c,v),x,y,z,w,h,.06)
 }
 function patch(parent,x,z,w,d,kind,c,v=0){
  return box(parent,surface(kind,c,v),x,.02,z,w,.04,d)
 }
 function banner(parent,x,y,z,w,h,ry=0,c=0x334155){ // side return wall
  const o=box(parent,c,x,y,z,w,h,.18);o.rotation.y=ry;return o
 }
 function fg(parent,x,z,w,h,ry=0,c=0x20304a){ // foreground edge prop
  const o=box(parent,c,x,h/2,z,w,h,.28);o.rotation.y=ry
  shadow(parent,x,.012,z,w*.9,.8,.55);return o
 }
 function scat(parent,n,x0,x1,z0,z1,cols,baseY=.04){
  const out=[]
  for(let i=0;i<n;i++){const hx=hash(i,1),hz=hash(i,2),hs=hash(i,3)
   const o=box(parent,cols[i%cols.length],x0+(x1-x0)*hx,baseY+hs*.05,z0+(z1-z0)*hz,
    .08+hs*.22,.05+hash(i,4)*.07,.08+hash(i,5)*.2);o.rotation.y=hx*3.14;out.push(o)}
  return out
 }
 function tuft(parent,x,z,s=1,c=0x3f9e4d){
  const g=group(parent,x,0,z);g.scale.setScalar(s)
  for(let k=0;k<3;k++){const b=box(g,c,(k-1)*.07,.16,0,.035,.34,.02);b.rotation.z=(k-1)*.28}
  return g
 }
 function house(parent,x,z,s=1,bodyC=0x8a6a4a,roofC=0x5b4632){
  const g=group(parent,x,0,z);g.scale.setScalar(s)
  box(g,bodyC,0,1.1,-.5,2,2.2,1)
  const r=box(g,roofC,0,2.35,-.5,2.3,.14,1.25);r.rotation.x=.12
  box(g,0x4a3826,-.55,.55,.03,.4,1.1,.06)
  box(g,lit(0xffd98a,1.6),.55,1.25,.03,.55,.55,.04)
  shadow(g,0,.012,.3,2,.8,.5);return g
 }
 function lampPost(parent,x,z,h=2.6){
  const g=group(parent,x,0,z)
  cyl(g,0x334155,0,h/2,0,.055,h)
  ball(g,lit(0xffd98a,2.2),0,h+.1,0,.13)
  glow(g,0xffd98a,0,h+.1,.15,1.15,.55)
  shadow(g,0,.012,0,.7,.7,.55);return g
 }
 function bulb(parent,x,y,z){
  const g=group(parent,x,y,z)
  rod(g,0x222a38,[0,.55,0],[0,0,0],.012)
  ball(g,lit(0xffe6a8,2.4),0,-.1,0,.11)
  glow(g,0xffe6a8,0,-.1,.1,1.2,.5);return g
 }
 function crate(parent,x,z,s=1){
  const g=group(parent,x,.42*s,z);g.scale.setScalar(s)
  box(g,0xb07a45,0,0,0,.85,.85,.85);box(g,0x8a5a33,0,.38,0,.9,.06,.9)
  shadow(g,0,.012,.42,.95,.8,.55);return g
 }
 function barrel(parent,x,z,c=0x8a5a33){
  const g=group(parent,x,0,z)
  cyl(g,c,0,.55,0,.34,1.1);ring(g,0x5b4632,0,.55,.36,.34,.03)
  shadow(g,0,.012,.3,.8,.8,.55);return g
 }
 function shelf(parent,x,z,w=2.2,y=1.9){
  const g=group(parent,x,0,z)
  box(g,0x8a5a33,0,y,0,w,.08,.7)
  for(let i=0;i<3;i++)box(g,0xdbeafe,-w/2+.5+i*.7,y+.18,0,.4,.35,.4)
  return g
 }
 function plant(parent,x,z){
  const g=group(parent,x,0,z)
  cyl(g,0xb07a45,0,.22,0,.2,.44)
  for(let i=0;i<5;i++){const a=i*tau/5;ball(g,0x3f9e4d,.18*sin(a),.55,.18*cos(a),.22,.32,.22)}
  return g
 }
 function motes(parent,n,x0,x1,y0,y1,z,c=0xffe9b0){
  const out=[]
  for(let i=0;i<n;i++)out.push(ball(parent,lit(c,1.3),x0+(x1-x0)*hash(i,7),y0+(y1-y0)*hash(i,8),z,.035))
  return out
 }
 function leaves(parent,n,x0,x1,z){
  const out=[]
  for(let i=0;i<n;i++)out.push(ball(parent,0x6ab04c,x0+(x1-x0)*hash(i,9),.4+hash(i,10)*.6,z,.09,.05,.09))
  return out
 }
 function desk(parent,x,z,w=2.4){
  const g=group(parent,x,0,z)
  box(g,0x8a5a33,0,.78,0,w,.09,1)
  for(const sx of[-1,1])box(g,0x6f4525,sx*(w/2-.12),.37,0,.12,.74,.85)
  return g
 }
 function files(parent,x,y,z,n=6){
  const g=group(parent,x,y,z),cols=[RED,TEAL,0xffd23f,BLUE,PINK,0x7c5cff]
  const items=[]
  for(let i=0;i<n;i++){const b=box(g,cols[i%6],(i%3-1)*.05,i*.13,0,.62,.12,.45);b.rotation.y=(i%3-1)*.14;items.push(b)}
  g.userData.items=items;return g
 }
 function tape(parent,x,y,z,w){
  const g=group(parent,x,y,z)
  for(let s of[-1,1]){cyl(g,0x334155,s*w/2,-y+.55,0,.035,1.1);ball(g,RED,s*w/2,-y+1.12,0,.06)}
  const n=Math.max(4,Math.round(w/.42))
  for(let i=0;i<n;i++)box(g,i%2?BLACK:0xffd23f,-w/2+(i+.5)*w/n,0,0,w/n+.01,.17,.03)
  return g
 }
 function swab(parent,x,y,z,s=1,rz=0){
  const g=group(parent,x,y,z);g.rotation.z=rz;g.scale.setScalar(s)
  rod(g,WHITE,[0,-.85,0],[0,.85,0],.045)
  for(const e of[-1,1]){ball(g,WHITE,0,e*.95,0,.17,.24,.17)
   for(let i=0;i<7;i++){const a=i*2.4;ball(g,0xffffff,.11*sin(a),e*.95+.13*cos(a*1.7),.11*cos(a),.085)}}
  return g
 }
 function dna(parent,x,y,z,s=1){
  const g=group(parent,x,y,z);g.scale.setScalar(s)
  for(let i=0;i<15;i++){const yy=-1.15+i*.165,a=i*.62
   ball(g,lit(0x38e1ff,1.5),.34*sin(a),yy,.34*cos(a),.095)
   ball(g,lit(0xff5d8f,1.5),.34*sin(a+pi),yy,.34*cos(a+pi),.095)
   if(i%2===0)rod(g,0xdbeafe,[.34*sin(a),yy,.34*cos(a)],[.34*sin(a+pi),yy,.34*cos(a+pi)],.03)}
  glow(g,0x38e1ff,0,0,0,2.6,.35);return g
 }
 function poster(parent,x,y,z,s=1){
  const g=group(parent,x,y,z);g.scale.setScalar(s)
  box(g,WHITE,0,0,0,1.25,1.7,.06);box(g,RED,0,.68,.045,1.25,.3,.03)
  ball(g,GRAY,0,.12,.06,.34,.38,.1);box(g,GRAY,0,-.48,.06,.72,.55,.08)
  curve(g,lit(0xffd23f,1.4),[[-.11,.32,.14],[-.1,.47,.14],[.06,.52,.14],[.14,.4,.14],[.05,.26,.14],[0,.18,.14]],.04)
  ball(g,lit(0xffd23f,1.4),0,-.02,.14,.05)
  for(let i=0;i<3;i++)box(g,0x9aa3ad,0,-.72-i*.13,.05,.8-i*.15,.06,.03)
  return g
 }
 function qmark(parent,x,y,z){
  const g=group(parent,x,y,z)
  curve(g,lit(0xffd23f,1.6),[[-.17,.16,0],[-.16,.36,0],[.05,.44,0],[.19,.3,0],[.1,.12,0],[0,.02,0]],.055)
  ball(g,lit(0xffd23f,1.6),0,-.24,0,.075);return g
 }
 function screen(parent,x,y,z,w,h,c=0x0b2239){
  const g=group(parent,x,y,z)
  box(g,0x1f2937,0,0,0,w+.12,h+.12,.09)
  g.userData.face=box(g,lit(c,1.1),0,0,.055,w,h,.03);return g
 }

 // ---- shot registry: camera keys are [p, eye|angle, aim|radius, h|fov, ...] ----
 const shots=[]
 function shot(i,wall,floor,camSpec,buildFn){
  const g=group(root,i*16,0,0)
  box(g,floor,0,-.06,-1,16,.12,13)
  box(g,wall,0,3.4,-4.6,16,7.2,.25)
  const figs=[]
  const B=(kind,x,z,ry)=>{const f=bean(g,kind,x,z,ry);figs.push(f);return f}
  const update=buildFn(g,B)||(()=>{})
  shots.push({g,figs,camSpec,update,x:i*16})
 }
 function seg(keys,p){
  let i=0;while(i<keys.length-2&&p>keys[i+1][0])i++
  const a=keys[i],b=keys[i+1],u=ease(cl((p-a[0])/(b[0]-a[0])))
  return [a,b,u]
 }
 function camFromSpec(c,p){
  const [a,b,u]=seg(c.keys,p)
  if(c.orbit){
   const ang=mix(a[1],b[1],u),r=mix(a[2],b[2],u),h=mix(a[3],b[3],u)
   return {eye:[c.orbit[0]+r*sin(ang),h,c.orbit[2]+r*cos(ang)],aim:c.orbit,fov:mix(a[4],b[4],u),ap:mix(a[5]??0.84,b[5]??0.84,u)}
  }
  const lerp3=(x,y)=>[mix(x[0],y[0],u),mix(x[1],y[1],u),mix(x[2],y[2],u)]
  return {eye:lerp3(a[1],b[1]),aim:lerp3(a[2],b[2]),fov:mix(a[3],b[3],u),ap:mix(a[4]??0.84,b[4]??0.84,u)}
 }

 // L1 — street: ghost behind multiplying tape, detective walks in
 shot(0,0x7ec8f7,0x5b8c5a,{keys:[
  [0,[0,1.9,7.2],[0,1.7,-1],44,.84],[.55,[-1.2,2.0,5.2],[0,1.8,-1.2],43,.84],[1,[.4,2,3.4],[0,1.9,-1],44,.84]]},(g,B)=>{
  const ghost=B('ghost',0,-1.2),det=B('det',-1.7,.9,.5)
  const tapes=[]
  for(let i=0;i<5;i++)tapes.push(tape(g,0,1.05-i*.06,.7-i*1.15,3.4+i*1.7))
  box(g,0x3f7d4e,-3.4,1.1,-3.4,1.6,2.2,1.2);box(g,0x3f7d4e,3.6,1.4,-3.6,2,2.8,1.2)
  panel(g,-4,2.2,2.4,4,'paint',0x9fc8e8,1);panel(g,4.1,2.2,2.4,4,'paint',0x8fd0f5,2)
  house(g,-5.6,-3.9,.9,0x7aa8d6,0x4a5a78);house(g,5.6,-4,.8,0x9ecbe8,0x6b4c2e)
  lampPost(g,-3.4,.6);lampPost(g,3.6,.2)
  patch(g,-3.2,.6,3.4,2.6,'shore',0x7fb069,1);patch(g,3.4,.8,3,2.2,'shore',0x8ac06a,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x5b8c5a);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x5b8c5a)
  for(let i=0;i<6;i++)tuft(g,-4.6+i*1.5,.4+(i%2)*.5,1.1)
  const lv=leaves(g,7,-4,4,1.8)
  const litter=scat(g,9,-4.6,4.6,-.2,2.4,[0x9aa3ad,0xf7b500,0xdbeafe])
  fg(g,-4.6,3.1,1.1,2.4,.15,0x3f7d4e);fg(g,4.6,3.1,1.1,2.4,-.15,0x3f7d4e)
  return(p,f,t)=>{
   pose(ghost,{l:.5+.2*sin(t*2),r:.5-.2*sin(t*2),tilt:.08*sin(t*1.6)})
   ghost.q.position.y=2.78+.09*sin(t*2.6);ghost.q.rotation.y=.5*sin(t*1.8)
   pose(det,{...lane(det,-2.5,.9,pi/2,1.3*step(.05,.5,p),1.3,step(.05,.15,p)*(1-step(.45,.55,p))),
    look:mix(-.9,.55,ease(p)),shock:step(.45,.8,p),l:.3,r:2.5*step(.5,.85,p),aim:1})
   tapes.forEach((tp,i)=>{tp.visible=p>i*.13;tp.position.y=1.05-i*.06+.05*sin(t*3+i)})
   lv.forEach((lf,i)=>{lf.position.y=.5+hash(i,10)*.6+.16*sin(t*2+i*1.3);lf.position.x=-4+hash(i,9)*8+.12*sin(t*1.1+i)})
   litter.forEach((l,i)=>{l.rotation.y=hash(i,3)*3.14+step(.05,.6,p)*1.2})}
 })
 // L2 — orbit the faceless head
 shot(1,0x2b3a67,0x27324d,{orbit:[0,1.95,-.6],keys:[
  [0,-1.15,2.3,2.1,42,.84],[.5,-.1,2.05,1.95,42,.84],[1,1.15,1.9,1.85,42,.84]]},(g,B)=>{
  const ghost=B('ghost',0,-.6)
  for(let i=0;i<7;i++)ball(g,lit(0xbfd9ff,1.2),-3+i,3.6+(i%3)*.5,-4.2,.045)
  tape(g,0,.85,.9,4.4)
  panel(g,-3.8,2.4,2.2,4.4,'blocks',0x2f3d5e,1);panel(g,3.8,2.4,2.2,4.4,'blocks',0x33415e,2)
  patch(g,-3,1.4,3,3,'blocks',0x3a4660,1);patch(g,3,1.2,3,2.6,'blocks',0x424f6d,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x27324d);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x27324d)
  const dust=motes(g,12,-3.5,3.5,.6,3.2,-.4,0xbfd9ff)
  const b1=bulb(g,-3.4,3.5,-3.4),b2=bulb(g,3.4,3.5,-3.4)
  fg(g,-4.6,2.2,1.4,2.6,.15,0x1c2740);fg(g,4.6,2.2,1.4,2.6,-.15,0x1c2740)
  return(p,f,t)=>{
   pose(ghost,{...lane(ghost,0,-.2,0,.7*step(.1,.45,p),.7,step(.1,.2,p)*(1-step(.42,.52,p))),
    l:.65,r:.65,look:.85*sin(p*tau),tilt:.12*sin(t*2)})
   ghost.q.rotation.y=t*1.4;ghost.q.position.y=2.78+.1*sin(t*3)
   dust.forEach((m,i)=>{m.position.y=.6+(i%5)*.55+.12*sin(t*1.2+i);m.position.x=-3.5+((i*2.7+t*.35)%7)})
   b1.rotation.z=.08*sin(t*1.6);b2.rotation.z=.08*sin(t*1.6+1.2)}
 })
 // L3 — shopfront: shadow, open safe, tape drops; detective crosses the back
 shot(2,0xf2c894,0x8a6a4a,{keys:[
  [0,[-2.2,1.8,5.6],[-.6,1.5,-1.6],44,.84],[.55,[0,1.75,5.1],[0,1.45,-1.7],44,.84],[1,[1.6,1.7,4.6],[.8,1.3,-1.6],44,.84]]},(g,B)=>{
  const sil=group(g,-1.7,0,-4.25)
  ball(sil,0x3a3f4a,0,2.05,0,.5,.56,.12);box(sil,0x3a3f4a,0,1.05,0,1.05,1.5,.12)
  curve(sil,lit(0xffd23f,1.3),[[-.15,2.5,.1],[-.14,2.72,.1],[.08,2.78,.1],[.2,2.62,.1],[.06,2.46,.1],[0,2.38,.1]],.05)
  ball(sil,lit(0xffd23f,1.3),0,2.2,.1,.06)
  const safe=group(g,1.5,0,-2.4)
  box(safe,0x334155,0,1,0,1.7,2,1.1);box(safe,0x111827,0,1,.56,1.3,1.6,.06)
  const door=group(safe,-.65,1,.6);box(door,0x475569,.65,0,0,1.3,1.6,.1)
  ring(door,0xf7b500,.95,0,.09,.26,.05);ball(door,0xf7b500,.95,0,.1,.07)
  for(let i=0;i<5;i++)box(safe,0x7ee2a0,-.35+(i%3)*.35,.55+Math.floor(i/3)*.3,.62,.3,.16,.2)
  const drop=tape(g,0,3.6,-.6,5.6)
  const det=B('det',-3.4,-3.2,.4)
  panel(g,-3.4,2.2,2.4,4,'paint',0xd9a05b,1);panel(g,3.2,2.2,2.4,4,'paint',0xc98a4a,2)
  patch(g,-2.5,0,4,3.4,'oak',0xa87f57,1);patch(g,2.5,-.2,3.6,2.8,'oak',0x9a6b45,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x8a6a4a);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x8a6a4a)
  const reg=group(g,-3,0,-3.2);box(reg,0x222a38,0,.85,0,1.1,.7,.7);ring(reg,0xffe6a8,0,1.3,.36,.12,.03)
  crate(g,-3.1,-2.6);crate(g,-3.9,-2.5,.8);barrel(g,3.6,-2.8)
  const hanging=bulb(g,0,3.9,-2.6)
  fg(g,-4.4,2.6,.8,1.2,.2,0x4a3826);fg(g,4.4,2.6,.8,1.2,-.2,0x4a3826)
  const bits=scat(g,7,-3.5,3.5,-.5,1.8,[0xf7ead1,0x8a6a4a,0x334155])
  const dust3=motes(g,8,-3.4,3.4,.5,3.2,-2.4,0xffe9b0)
  return(p,f,t)=>{
   door.rotation.y=-1.9*ease(step(.15,.7,p));sil.position.x=-1.7+.5*sin(p*pi)
   drop.position.y=mix(3.6,1.05,ease(step(.45,1,p)))
   pose(det,{...lane(det,-3.4,-3.2,pi/2,2.4*step(.1,.6,p),2.4,step(.1,.2,p)*(1-step(.55,.65,p))),r:1.6,aim:1,look:.3})
   hanging.rotation.z=.07*sin(t*1.5)
   bits.forEach((b,i)=>{b.rotation.y=hash(i,6)*3.14+step(.15,.5,p)*.5})
   dust3.forEach((m,i)=>{m.position.y=.5+(i%4)*.6+.1*sin(t*1.4+i)})}
 })
 // L4 — crane over the map, three pins slam
 shot(3,0xa8dcff,0x6aa84f,{keys:[
  [0,[0,1.2,6.4],[0,1.2,-1.4],46,.84],[.55,[0,3.0,5.8],[0,1.5,-1.7],46,.84],[1,[0,4.6,5.2],[0,1.7,-1.8],46,.84]]},(g,B)=>{
  const det=B('det',-2.1,-.2,.35)
  const map=group(g,.3,1.55,-2.2);map.rotation.x=-.32
  box(map,0xf7ead1,0,0,0,4.6,2.9,.1)
  const lands=[[0x8fd18b,-1.1,.5,1.5,1.1],[0xf2c14e,.7,.75,1.7,.9],[0xf49ac1,-.2,-.75,2,1],[0x7ec8f7,1.5,-.6,1.2,.8]]
  for(const[c,x,y,w,h]of lands){const b=box(map,c,x,y,.07,w,h,.05);b.rotation.z=x*.2}
  const pins=[[-1.15,.55],[.75,.8],[-.15,-.7]].map(([x,y])=>{
   const pin=group(map,x,y+.9,.35);ball(pin,lit(RED,1.5),0,.32,0,.17);rod(pin,0xdbeafe,[0,.2,0],[0,-.25,0],.035);return pin})
  panel(g,-4.2,2.6,2.4,4.6,'paint',0x7ec8f7,1);panel(g,4.2,2.6,2.4,4.6,'paint',0x9fc8e8,2)
  patch(g,-3,1.2,4,3,'blocks',0x8a9db5,1);patch(g,3,1,3.4,2.6,'blocks',0x7c8da6,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x6aa84f);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x6aa84f)
  const table=group(g,-2.8,0,-3.2);box(table,0x5b4632,0,.75,0,2.2,.08,1);box(table,0x6f4525,-.9,.38,0,.12,.74,.8);box(table,0x6f4525,.9,.38,0,.12,.74,.8)
  ball(table,0x3a6ea5,0,1.1,0,.28)
  const flags=[]
  for(let i=0;i<3;i++){const fl=curve(g,[RED,0xffd23f,TEAL][i],[[-3.8+i*3.8,3.5,-4.3],[-3.5+i*3.8,3.6,-4.3],[-3.2+i*3.8,3.45,-4.3]],.05);flags.push(fl)}
  const radio=group(g,3.4,0,-3.3);box(radio,0x222a38,0,.55,0,.8,1.1,.4);ring(radio,lit(0xffd23f,1.4),0,.9,.22,.07,.02)
  crate(g,-4.2,-2.8,.9);barrel(g,4.2,-2.8)
  fg(g,-4.6,3.1,1.1,2.2,.15,0x5b4632);fg(g,4.6,3.1,1.1,2.2,-.15,0x5b4632)
  const motesL4=motes(g,9,-4,4,.5,3.4,-2.6,0xfff2c2)
  return(p,f,t)=>{
   pose(det,{...lane(det,-2.6,-.4,1.9,3.07*step(.05,.6,p),3.07,step(.05,.12,p)*(1-step(.55,.65,p))),
    r:2.6,aim:1,look:.5,shock:step(.7,1,p)})
   reach(det,1,V(g.position.x+.3,1.6,-1.9),.7*step(.65,.85,p))
   pins.forEach((pin,i)=>{const q=ease(step(.12+i*.24,.34+i*.24,p))
    pin.position.y=[.55,.8,-.7][i]+.9*(1-q);pin.scale.setScalar(1+.35*sin(q*pi))})
   flags.forEach((fl,i)=>{fl.rotation.z=.05*sin(t*2+i*1.1)})
   motesL4.forEach((m,i)=>{m.position.y=.5+(i%4)*.7+.1*sin(t*1.4+i)})}
 })
 // L5 — DNA macro, camera climbs the helix; a detective crosses behind
 shot(4,0x10203f,0x0c1830,{orbit:[0,1.9,-1],keys:[
  [0,-.9,3.4,.7,44,.84],[.5,.3,3.0,1.9,44,.84],[1,1.5,2.5,3.1,44,.84]]},(g,B)=>{
  const helix=dna(g,0,1.9,-1,1.25)
  for(let i=0;i<26;i++)ball(g,lit(i%2?0x38e1ff:0xff5d8f,1.3),-3.4+(i*1.37)%6.8,.4+(i*.83)%3.8,-3.6+(i%4)*.5,.05)
  const det=B('det',-4.4,-3.6,pi/2)
  panel(g,-3.8,2.6,2.4,4.6,'slate',0x1d3a5e,1);panel(g,3.8,2.6,2.4,4.6,'slate',0x24406a,2)
  patch(g,-3,1.2,3.2,3,'slate',0x16263f,1);patch(g,3,1.2,3.2,3,'slate',0x1a2f4d,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x10203f);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x10203f)
  cyl(g,0x334155,0,.14,-1,1.3,.28)
  const vials=[]
  for(let i=0;i<4;i++){const v=group(g,-2.4+i*1.2,.8,-3.4);cyl(v,0x9fd8ef,0,.35,0,.13,.7);ball(v,lit(i%2?0x38e1ff:0xff5d8f,1.2),0,.15,0,.09);vials.push(v)}
  const frags=motes(g,10,-3.4,3.4,.4,3.6,-2.8,0x8fd8ff)
  const h5=bulb(g,-3.4,3.6,-3.6)
  return(p,f,t)=>{
   helix.rotation.y=t*1.1;helix.position.y=1.9+.14*sin(t*2)
   pose(det,{...lane(det,-4.4,-3.6,pi/2,3.2*step(.05,.7,p),3.2,step(.05,.12,p)*(1-step(.65,.75,p))),l:1.2,r:1.2})
   vials.forEach((v,i)=>{v.position.y=.8+.05*sin(t*2+i*1.4)})
   frags.forEach((m,i)=>{m.position.y=.4+(i%5)*.7+.15*sin(t*1.6+i*2);m.position.x=-3.4+((i*2.2+t*.3)%6.8)})
   h5.rotation.z=.06*sin(t*1.5)}
 })
 // L6 — stamp of certainty cracks
 shot(5,0xf7d9a8,0x9a6b45,{keys:[
  [0,[0,2,5.8],[0,1.2,-.8],42,.84],[.55,[-.5,2.1,4.4],[-.6,1.6,-.9],42,.84],[1,[-.9,2.15,3],[-.9,1.95,-.8],42,.84]]},(g,B)=>{
  const det=B('det',-.95,-1.5,.1)
  desk(g,.35,-.55,3.2)
  const paper=box(g,WHITE,.75,.86,-.5,1.5,.04,1.05);paper.rotation.y=-.15
  ring(g,lit(RED,1.2),.75,.9,-.5,.34,.045,true)
  const stamp=group(g,.75,2.3,-.5)
  cyl(stamp,0x8a5a33,0,.42,0,.11,.55);ball(stamp,0xa06a3d,0,.78,0,.17)
  box(stamp,RED,0,0,0,.95,.22,.7)
  const cracks=[]
  for(let i=0;i<5;i++){const c=rod(g,BLACK,[.45+i*.14,.905,-.75+(i%2)*.35],[.6+i*.13,.905,-.35-(i%2)*.2],.018);cracks.push(c)}
  panel(g,-3.8,2.4,2.4,4.4,'paint',0xd9b98a,1);panel(g,3.8,2.4,2.4,4.4,'paint',0xc9a877,2)
  patch(g,-3,1.2,4,3,'oak',0xa87f57,1);patch(g,3,1.2,3.4,2.6,'oak',0x9a6b45,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x9a6b45);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x9a6b45)
  const cab=group(g,-3.4,0,-3.6);box(cab,0x5b6b7f,0,1.2,0,1.2,2.4,.8)
  for(let i=0;i<3;i++)box(cab,0x334155,0,.7+i*.55,.42,.95,.4,.04)
  const inkPot=cyl(g,0x222a38,2.2,.95,-.6,.14,.25);ball(inkPot,0x38e1ff,0,.14,0,.1)
  const phone=group(g,2.2,0,-2.9);box(phone,0x222a38,0,.5,0,.7,.5,.3);ring(phone,0xffe6a8,0,.62,.17,.08,.015)
  plant(g,-4.2,-2.6)
  const h6=bulb(g,-1.4,4,-3.6)
  fg(g,-4.6,3,1.1,2,.15,0x8a5a33);fg(g,4.6,3,1.1,2,-.15,0x8a5a33)
  return(p,f,t)=>{
   const q=step(.18,.42,p),up=step(.55,.85,p)
   stamp.position.y=mix(2.3,1.02,ease(q))+up*1.1;stamp.rotation.z=.1*sin(q*pi)
   cracks.forEach((c,i)=>c.visible=p>.42+i*.05)
   pose(det,{...lane(det,-2.0,-1.5,pi/2,1.05*step(.05,.35,p),1.05,step(.05,.12,p)*(1-step(.32,.42,p))),
    r:2.3-1.6*up,aim:1,shock:step(.45,.75,p),angry:.4*step(.5,.8,p),look:.25})
   h6.rotation.z=.06*sin(t*1.8)}
 })
 // L7 — warehouse sweep: two detectives, doors, crates, flashlight beams
 shot(6,0x24365e,0x1d2a47,{keys:[
  [0,[-2.6,1.9,6],[-1.4,1.4,-1.6],46,.84],[.5,[0,2.0,5.4],[0,1.5,-1.7],46,.84],[1,[2.6,1.9,6],[1.4,1.4,-1.6],46,.84]]},(g,B)=>{
  const d1=B('det',-1.8,-.4,.7),d2=B('det',1.7,-.9,-.6)
  const doors=[]
  for(let i=0;i<3;i++){const fr=group(g,-2.6+i*2.6,0,-3.4)
   box(fr,0x5b4632,0,1.5,-.1,1.5,3.1,.18)
   const d=group(fr,-.62,0,0);box(d,i%2?0x7a5a38:0x6b4c2e,.62,1.5,.05,1.24,3,.1);ball(d,0xf7b500,1.05,1.45,.14,.06)
   doors.push(d)}
  const crates=[]
  for(let i=0;i<5;i++){const c=box(g,i%2?0xb07a45:0x96683a,-2.4+i*1.25,.42,-1.9+(i%2)*.7,.85,.85,.85);c.userData.x=-2.4+i*1.25;c.userData.z=-1.9+(i%2)*.7;crates.push(c)}
  const beams=[glow(g,0xffd98a,-1.2,1.7,.2,1.9,.55),glow(g,0xffd98a,1.1,1.7,-.3,1.9,.55)]
  panel(g,-4.4,2.4,2.4,4.4,'blocks',0x3a4763,1);panel(g,4.4,2.4,2.4,4.4,'blocks',0x424f6d,2)
  patch(g,-3.2,1.4,4,3,'blocks',0x2b3547,1);patch(g,3.2,1.2,3.4,2.6,'blocks',0x333f55,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x24365e);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x24365e)
  crate(g,-3.8,-2.6);crate(g,3.6,-2.8,.9);barrel(g,-4.4,-1.6);barrel(g,4.4,-1.4,0x6b7f9e)
  const lb1=bulb(g,-2.4,3.8,-3.4),lb2=bulb(g,2.4,3.8,-3.4)
  const dust7=motes(g,9,-4,4,.4,3.2,-1.2,0xffd98a)
  const nearCrate=ax=>{let bi=0,bd=1e9;crates.forEach((c,ci)=>{const d=Math.abs(ax-c.userData.x);if(d<bd){bd=d;bi=ci}});return{x:crates[bi].userData.x,z:crates[bi].userData.z,w:cl(.7*(1-bd/1.4),0,.7)}}
  return(p,f,t)=>{
   const tr=3.6*step(.05,.85,p),wk=step(.05,.12,p)*(1-step(.82,.92,p))
   pose(d1,{...lane(d1,-2.6,-.7,pi/2,tr,3.6,wk),r:1.5,aim:1,look:.7*sin(t*2.2)})
   let c1=nearCrate(-2.6+tr);reach(d1,1,V(g.position.x+c1.x,1.15,c1.z),c1.w)
   pose(d2,{...lane(d2,2.4,-.7,-pi/2,tr,3.6,wk),l:1.5,aim:1,look:-.7*sin(t*2.2+1)})
   let c2=nearCrate(2.4-tr);reach(d2,0,V(g.position.x+c2.x,1.15,c2.z),c2.w)
   doors.forEach((d,i)=>d.rotation.y=-1.5*step(.1+i*.22,.4+i*.22,p))
   crates.forEach((c,i)=>{c.rotation.z=.5*step(.2+i*.12,.5+i*.12,p);c.position.y=.42+.25*sin(step(.2+i*.12,.5+i*.12,p)*pi)})
   beams[0].position.x=-1.2+.9*sin(t*2.2);beams[1].position.x=1.1-.9*sin(t*2.2+1)
   lb1.rotation.z=.05*sin(t*1.5);lb2.rotation.z=.05*sin(t*1.5+1.1)
   dust7.forEach((m,i)=>{m.position.y=.4+(i%5)*.55+.12*sin(t*1.3+i*1.7)})}
 })
 // L8 — wanted poster, money pile grows
 shot(7,0x8fd0f5,0x6aa84f,{keys:[
  [0,[0,1,6.2],[0,.9,-1.8],44,.84],[.55,[0,1.35,5.6],[0,1.5,-2],44,.84],[1,[0,1.7,4.8],[0,2.1,-1.8],44,.84]]},(g,B)=>{
  const det=B('det',-2.1,-.6,.45)
  poster(g,.2,2.05,-2.6,1.25)
  const bills=[]
  for(let i=0;i<42;i++){const b=box(g,i%3?0x7ee2a0:0x4caf6d,-1.3+(i*1.93)%3.2,3.6,-1.5+(i%5)*.22,.52,.05,.3);bills.push(b)}
  panel(g,-4,2.4,2.4,4.4,'paint',0x9fc8e8,1);panel(g,4.1,2.4,2.4,4.4,'paint',0x8fd0f5,2)
  house(g,-5.2,-4,.85,0x7aa8d6,0x4a5a78);house(g,5.2,-4,.75,0x9ecbe8,0x6b4c2e)
  patch(g,-3,1.2,3.4,2.8,'shore',0x7fb069,1);patch(g,3.2,1.2,3,2.4,'shore',0x8ac06a,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x6aa84f);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x6aa84f)
  for(let i=0;i<5;i++)tuft(g,-4.4+i*2.2,.8+(i%2)*.6,1.1)
  const lv=leaves(g,6,-3.4,3.4,1.6)
  lampPost(g,-3.6,.4)
  const table8=group(g,-3.4,0,-3.2);box(table8,0x5b4632,0,.75,0,2.2,.08,1);box(table8,0x6f4525,-.9,.38,0,.12,.74,.8);box(table8,0x6f4525,.9,.38,0,.12,.74,.8)
  fg(g,-4.6,3.1,1.1,2.2,.15,0x5b4632);fg(g,4.6,3.1,1.1,2.2,-.15,0x5b4632)
  return(p,f,t)=>{
   pose(det,{...lane(det,-3.0,-.6,pi/2,.9*step(.05,.3,p),.9,step(.05,.12,p)*(1-step(.27,.37,p))),r:2.6,aim:1,look:.45,happy:.5})
   bills.forEach((b,i)=>{const q=((p*1.6+i/42)%1);b.position.y=mix(4.1,.16+Math.floor(i/9)*.09,ease(q))
    b.rotation.set(q*5+i,q*3,i);b.visible=p>.05})
   lv.forEach((lf,i)=>{lf.position.y=.5+hash(i,10)*.6+.15*sin(t*2+i*1.2);lf.position.x=-3.4+hash(i,9)*6.8+.12*sin(t*1.2+i)})}
 })
 // L9 — time-lapse clock, files bury the sleeping detective
 shot(8,0x33415e,0x2a3550,{keys:[
  [0,[0,2,6.4],[0,1.5,-1.2],44,.84],[.55,[-.2,1.95,5.3],[0,1.45,-1.3],44,.84],[1,[.3,1.9,4.2],[0,1.4,-1.2],44,.84]]},(g,B)=>{
  const det=B('det',-.8,-1.7,0)
  desk(g,-.5,-.7,3)
  const clock=group(g,1.9,2.9,-3.6)
  cyl(clock,WHITE,0,0,0,.78,.1).rotation.x=pi/2;ring(clock,BLACK,0,0,.07,.78,.06)
  const hour=group(clock,0,0,.1),min=group(clock,0,0,.12)
  rod(hour,BLACK,[0,0,0],[0,.42,0],.045);rod(min,RED,[0,0,0],[0,.64,0],.03)
  const stack=files(g,.75,.86,-.75,11)
  panel(g,-3.8,2.4,2.4,4.4,'paint',0x8a93b8,1);panel(g,3.8,2.4,2.4,4.4,'paint',0x7c88ad,2)
  patch(g,-3,1.2,3.6,2.8,'oak',0x8a5a33,1);patch(g,3,1.2,3.2,2.4,'oak',0x9a6b45,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x33415e);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x33415e)
  const cab9=group(g,-3.4,0,-3.6);box(cab9,0x5b6b7f,0,1.2,0,1.2,2.4,.8)
  for(let i=0;i<3;i++)box(cab9,0x334155,0,.7+i*.55,.42,.95,.4,.04)
  cyl(g,WHITE,2.2,1,.95,.14,.2)
  const papers=scat(g,6,-2.6,2.6,-.4,1.4,[0xfff7e8,0xdbeafe,0xf7ead1])
  plant(g,-4.2,-2.4)
  const h9=bulb(g,0,4,-3.2)
  return(p,f,t)=>{
   hour.rotation.z=-p*tau*2;min.rotation.z=-p*tau*14
   stack.userData.items.forEach((b,i)=>b.visible=p>i/12)
   pose(det,{...lane(det,-.8,-2.6,0,.9*step(.05,.35,p),.9,step(.05,.12,p)*(1-step(.32,.42,p))),
    pitch:.55+.12*sin(t*1.4),l:.5,r:.5,tilt:.18,blink:.85})
   h9.rotation.z=.05*sin(t*1.6);papers.forEach((pp,i)=>{pp.rotation.y=hash(i,5)*3.14+step(.1,.4,p)*.8})}
 })
 // L10 — empty CCTV wall, head meets desk
 shot(9,0x1e2a44,0x182238,{keys:[
  [0,[0,2.1,6.6],[0,1.8,-2],44,.84],[.55,[-.4,2.0,5.4],[-.4,1.6,-1.6],44,.84],[1,[0,1.9,4.6],[-.6,1.3,-1.2],44,.84]]},(g,B)=>{
  const det=B('det',-.7,-1.6,0)
  desk(g,-.5,-.65,2.8)
  const scans=[]
  for(let r=0;r<2;r++)for(let c=0;c<3;c++){
   const s=screen(g,-2.3+c*2.3,3.15-r*1.55,-3.9,1.95,1.3,r||c?0x12324d:0x1d4a5f)
   box(s,0x9fd8ef,-.55,-.32,.09,.5,.35,.02);box(s,0x9fd8ef,.62,-.42,.09,.42,.5,.02)
   const scan=box(s,lit(0x7ee2ff,1.4),0,.5,.1,1.9,.05,.02);scans.push(scan)}
  panel(g,-4.4,2.4,2.4,4.4,'blocks',0x1e2a44,1);panel(g,4.4,2.4,2.4,4.4,'blocks',0x263352,2)
  patch(g,-3.2,1.4,3.6,2.8,'slate',0x16223c,1);patch(g,3.2,1.2,3.2,2.4,'slate',0x1a2a4a,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x1e2a44);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x1e2a44)
  const rack=group(g,-3.6,0,-3.6);box(rack,0x222a38,0,1.1,0,.8,2.2,.8)
  for(let i=0;i<4;i++)box(rack,lit(0x7ee2ff,1.3),0,.4+i*.45,.42,.55,.15,.03)
  const radio=group(g,3.5,0,-3.3);box(radio,0x222a38,0,.55,0,.8,1.1,.4);ring(radio,lit(0xffd23f,1.4),0,.9,.22,.07,.02)
  const kb=group(g,-.4,0,1.6);box(kb,0x334155,0,.05,0,1.1,.1,.5);for(let i=0;i<6;i++)box(kb,0xdbeafe,-.4+i*.16,.11,0,.12,.03,.12)
  const h10=bulb(g,0,4,-3.2)
  return(p,f,t)=>{
   scans.forEach((s,i)=>s.position.y=.55-1.1*((t*.7+i*.17)%1))
   h10.rotation.z=.06*sin(t*1.5)
   const bang=Math.max(0,sin(t*5.2))**3
   pose(det,{...lane(det,-.7,-2.4,0,.8*step(.05,.3,p),.8,step(.05,.12,p)*(1-step(.27,.37,p))),
    pitch:.18+.5*bang,l:.7,r:.7,shock:.4,angry:.5})}
 })
 // L11 — asylum seeker fingerprints the form
 shot(10,0xf2e3c6,0xa87f57,{keys:[
  [0,[-1.6,1.9,5.8],[-.4,1.5,-1],42,.84],[.55,[-.4,1.6,4.0],[.2,1.3,-.8],42,.84],[1,[.75,1.35,2.4],[.75,1.05,-.7],42,.84]]},(g,B)=>{
  const man=B('asylum',-1.15,-1.1,.25),det=B('det',-2.5,-1.3,.5)
  desk(g,.45,-.7,3.1)
  const paper=box(g,WHITE,.78,.87,-.68,1.35,.04,1);paper.rotation.y=-.1
  const print=group(g,.78,.91,-.68);print.rotation.x=-pi/2
  const rings=[]
  for(let i=0;i<6;i++){const r=ring(print,0x334155,0,0,i*.004,.09+i*.055,.016);r.scale.y=1.35;rings.push(r)}
  const pad=cyl(g,0x1f2937,1.65,.9,-.55,.3,.07)
  panel(g,-3.8,2.4,2.4,4.4,'paint',0xe8d8b8,1);panel(g,3.8,2.4,2.4,4.4,'paint',0xdcc99e,2)
  patch(g,-3,1.2,3.6,2.8,'oak',0xb08a5a,1);patch(g,3,1.2,3.2,2.4,'oak',0xa87f57,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0xa87f57);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0xa87f57)
  lampPost(g,-3.4,-3.4)
  const stamp11=group(g,2.3,.95,-.5);cyl(stamp11,0x8a5a33,0,.2,0,.1,.4);ball(stamp11,0xa06a3d,0,.45,0,.13)
  const papers11=scat(g,6,-2.4,2.4,-.2,1.2,[0xfff7e8,0xf7ead1,0xdbeafe])
  plant(g,-4.2,-2.4)
  const h11=bulb(g,0,4,-3.6)
  return(p,f,t)=>{
   const press=step(.2,.5,p)
   rings.forEach((r,i)=>{const q=step(.25+i*.07,.55+i*.07,p);r.scale.set(q,q*1.35,1);r.visible=q>0})
   pose(man,{...lane(man,-1.7,-1.35,1.2,2.1*step(.05,.55,p),2.1,step(.05,.12,p)*(1-step(.52,.62,p))),
    r:mix(.4,1.35,press),aim:1,pitch:.35,look:.4,shock:.3*step(.6,.9,p)})
   reach(man,1,V(g.position.x+.55,.95,-.62),press)
   pose(det,{look:.55,pitch:.25,r:.9,aim:1})
   h11.rotation.z=.05*sin(t*1.7);papers11.forEach((pp,i)=>{pp.rotation.y=hash(i,6)*3.14+step(.05,.3,p)*.5})}
 })
 // L12 — device screams red: the ghost
 shot(11,0x2b2440,0x241e36,{keys:[
  [0,[-1.4,1.9,5.4],[-.9,1.6,-1.4],44,.84],[.55,[-.2,1.95,5.0],[0,1.7,-1.5],44,.84],[1,[1.5,2,4.4],[1.3,1.8,-1.2],44,.84]]},(g,B)=>{
  const det=B('det',1.45,-1.2,-.3)
  desk(g,-.9,-.8,2.6)
  const dev=screen(g,-.9,1.95,-1.7,1.9,1.55,0x3d0a12)
  const ghostIcon=group(dev,0,-.15,.12)
  ball(ghostIcon,GRAY,0,.28,0,.3,.34,.07);box(ghostIcon,GRAY,0,-.22,0,.62,.5,.06)
  curve(ghostIcon,lit(0xffd23f,1.6),[[-.1,.5,.08],[-.09,.66,.08],[.05,.7,.08],[.13,.58,.08],[.04,.44,.08],[0,.37,.08]],.035)
  ball(ghostIcon,lit(0xffd23f,1.6),0,.24,.08,.045)
  const alarm=glow(g,RED,-.9,2,-1.2,3.2,.0)
  cyl(g,0x475569,-.9,.95,-1.7,.09,.7)
  panel(g,-3.8,2.4,2.4,4.4,'blocks',0x2b2440,1);panel(g,3.8,2.4,2.4,4.4,'blocks',0x332b4c,2)
  patch(g,-3,1.4,3.4,2.8,'blocks',0x241e36,1);patch(g,3,1.2,3,2.4,'blocks',0x2b2440,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x2b2440);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x2b2440)
  const rack12=group(g,-3.6,0,-3.6);box(rack12,0x222a38,0,1.1,0,.8,2.2,.8)
  for(let i=0;i<4;i++)box(rack12,lit(0xff6b6b,1.3),0,.4+i*.45,.42,.55,.15,.03)
  barrel(g,3.6,-2.8,0x475569)
  const h12=bulb(g,-1.4,4,-3.4)
  const dust12=motes(g,8,-3.4,3.4,.5,3.2,-2.4,0xff9a9a)
  return(p,f,t)=>{
   const on=step(.22,.4,p),pulse=on*(.55+.45*sin(t*14))
   ghostIcon.position.y=mix(-1.1,-.05,ease(on));ghostIcon.visible=on>0
   alarm.material.opacity=.65*pulse
   pose(det,{...lane(det,2.4,-1.2,-pi/2,.95*step(.05,.3,p),.95,step(.05,.12,p)*(1-step(.27,.37,p))),
    shock:on,l:2.5*on,r:2.5*on,look:-.6,say:.7*on})
   h12.rotation.z=.06*sin(t*1.6);dust12.forEach((m,i)=>{m.position.y=.5+(i%4)*.6+.1*sin(t*1.4+i)})}
 })
 // L13 — detective looks man / poster / man; shrug
 shot(12,0xf2e3c6,0xa87f57,{keys:[
  [0,[0,1.95,6.2],[0,1.6,-1.4],44,.84],[.5,[.8,1.95,5.6],[.4,1.6,-1.4],44,.84],[1,[0,1.95,5],[0,1.6,-1.4],44,.84]]},(g,B)=>{
  const det=B('det',0,-1.2,0),man=B('asylum',2.15,-1.35,-.3)
  poster(g,-2.2,2,-2.7,1.05)
  panel(g,-4,2.4,2.4,4.4,'paint',0xe8d8b8,1);panel(g,4,2.4,2.4,4.4,'paint',0xdcc99e,2)
  patch(g,-3,1.2,3.4,2.8,'oak',0xb08a5a,1);patch(g,3,1.2,3,2.4,'oak',0xa87f57,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0xa87f57);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0xa87f57)
  lampPost(g,-3.5,-3.4)
  const papers13=scat(g,6,-3,3,.2,1.6,[0xfff7e8,0xf7ead1])
  desk(g,-3.2,-3.2,2.2)
  return(p,f,t)=>{
   const look=sin(t*4.6)
   papers13.forEach((pp,i)=>{pp.rotation.y=hash(i,4)*3.14+step(.05,.4,p)*.6})
   pose(det,{...lane(det,-.6,-1.2,pi/2,.6*step(.05,.3,p),.6,step(.05,.12,p)*(1-step(.27,.37,p))),
    look:look*.95,shock:.75,l:.9,r:.9,tilt:.14*look})
   const shrug=.5+.5*sin(t*3.4)
   pose(man,{...lane(man,2.7,-1.35,-pi/2,.55*step(.05,.3,p),.55,step(.05,.12,p)*(1-step(.27,.37,p))),
    l:1.15+.55*shrug,r:1.15+.55*shrug,tilt:.16*sin(t*3.4),happy:.25})}
 })
 // L14 — dolly-zoom on the detective, background stretches
 shot(13,0x7ec8f7,0x5b8c5a,{keys:[
  [0,[0,1.95,4.6],[0,1.85,-1],56,.84],[.5,[0,1.95,3.5],[0,1.85,-1],44,.84],[1,[0,1.95,2.5],[0,1.85,-1],30,.84]]},(g,B)=>{
  const det=B('det',0,-1,0)
  const bg=[]
  for(let i=0;i<6;i++){const b=box(g,[RED,TEAL,0xffd23f,BLUE,PINK,0x7c5cff][i],-3.4+i*1.36,1.5,-4,1,3,.5);bg.push(b)}
  tape(g,0,.8,.6,5)
  patch(g,-3,1.2,3.4,2.8,'shore',0x7fb069,1);patch(g,3,1.2,3,2.4,'shore',0x8ac06a,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x5b8c5a);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x5b8c5a)
  lampPost(g,-3.8,-3.4);lampPost(g,3.8,-3.4)
  house(g,-5.4,-3.9,.8,0x7aa8d6,0x4a5a78);house(g,5.4,-3.9,.8,0x9ecbe8,0x6b4c2e)
  const grass14=[]
  for(let i=0;i<6;i++)grass14.push(tuft(g,-4.2+i*1.7,.9+(i%2)*.5,1.1))
  scat(g,7,-4,4,-.2,1.8,[0x9aa3ad,0xf7b500,0xdbeafe])
  return(p,f,t)=>{
   bg.forEach((b,i)=>{b.scale.x=1+2.6*p;b.position.x=(-3.4+i*1.36)*(1+.55*p)})
   pose(det,{...lane(det,0,-2.2,0,1.2*step(.05,.35,p),1.2,step(.05,.12,p)*(1-step(.32,.42,p))),
    shock:.9,look:.12*sin(t*7),tilt:.1*sin(t*5),l:1.1,r:1.1,say:.4})
   grass14.forEach((gr,i)=>{gr.rotation.z=.1*sin(t*1.8+i*1.3)})}
 })
 // L15 — flashback panels, a swab in every scene
 shot(14,0x33415e,0x2a3550,{keys:[
  [0,[0,1.9,7],[0,1.5,-2],46,.84],[.55,[0,1.85,4.6],[0,1.5,-2.5],46,.84],[1,[0,1.8,2.2],[0,1.5,-3],46,.84]]},(g,B)=>{
  const det=B('det',-1.9,-.2,.6),sus=B('suspect',2.2,-2.6,-.3)
  const panels=[]
  for(let i=0;i<3;i++){const pn=group(g,(i-1)*2.5,0,-2.2-i*1.1)
   box(pn,[0x7ec8f7,0xf2c14e,0xf49ac1][i],0,1.9,-.7,2.2,3.4,.16)
   tape(pn,0,1.05,.25,2.1)
   const hand=ball(pn,0xf2c49b,.55,1.55,.45,.17,.14,.2)
   const sw=swab(pn,.55,1.75,.5,.62,.7)
   panels.push({pn,sw,hand})}
  panel(g,-4.4,2.4,2.4,4.4,'blocks',0x33415e,1);panel(g,4.4,2.4,2.4,4.4,'blocks',0x3a4663,2)
  patch(g,-3.2,1.4,3.4,2.8,'blocks',0x2a3550,1);patch(g,3.2,1.2,3,2.4,'blocks',0x33415e,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x33415e);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x33415e)
  crate(g,-3.8,-2.8);crate(g,3.6,-2.8,.9);barrel(g,4.4,-1.6)
  const h15=bulb(g,0,4,-3.6)
  const dust15=motes(g,8,-4,4,.4,3.2,-2.6,0xbfd9ff)
  return(p,f,t)=>{
   pose(det,{...lane(det,-2.6,-.4,pi/2,.7*step(.05,.3,p),.7,step(.05,.12,p)*(1-step(.27,.37,p))),r:2.5,aim:1,look:.5,shock:.5})
   pose(sus,{...lane(sus,2.8,-2.6,-pi/2,.6*step(.05,.3,p),.6,step(.05,.12,p)*(1-step(.27,.37,p))),l:.9,r:.9,look:-.4})
   panels.forEach(({pn,sw},i)=>{pn.position.z=-2.2-i*1.1+1.5*p;sw.rotation.z=.7+.25*sin(t*4+i*2)})
   h15.rotation.z=.05*sin(t*1.5);dust15.forEach((m,i)=>{m.position.y=.4+(i%4)*.6+.1*sin(t*1.3+i)})}
 })
 // L16 — the swab, centre stage, orbit
 shot(15,0x141c33,0x10182a,{orbit:[0,1.8,-1],keys:[
  [0,-.8,4.2,2,42,.84],[.5,0,3.8,2.15,42,.84],[1,.8,3.4,2.3,42,.84]]},(g,B)=>{
  const det=B('det',-1.9,-.4,.55)
  const hero=swab(g,0,1.85,-1,1.55,.5)
  glow(g,0xfff2c2,0,2.1,-.7,4.6,.5)
  cyl(g,0x334155,0,.14,-1,1.15,.28)
  for(let i=0;i<18;i++)ball(g,lit(0xfff2c2,1.2),-3+(i*1.71)%6,.6+(i*.97)%3.4,-3.4+(i%3)*.6,.04)
  panel(g,-4,2.4,2.4,4.4,'slate',0x141c33,1);panel(g,4,2.4,2.4,4.4,'slate',0x1a243e,2)
  patch(g,-3.2,1.4,3.4,2.8,'slate',0x10182a,1);patch(g,3.2,1.2,3,2.4,'slate',0x141d30,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x141c33);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x141c33)
  const spots=[]
  for(let i=0;i<2;i++){const s=group(g,-2.2+i*4.4,0,-3.2);cyl(s,0x334155,0,1.1,0,.06,2.2);ball(s,lit(0xfff2c2,2.2),0,2.25,0,.13);spots.push(s)}
  crate(g,-4.2,-2.8,.9);barrel(g,4.2,-2.8)
  const dust16=motes(g,9,-3.6,3.6,.4,3.4,-2.4,0xfff2c2)
  const h16=bulb(g,0,4,-3.6)
  return(p,f,t)=>{
   hero.rotation.y=t*.9;hero.position.y=1.85+.12*sin(t*2.2)
   pose(det,{...lane(det,-2.6,-.4,pi/2,.7*step(.05,.3,p),.7,step(.05,.12,p)*(1-step(.27,.37,p))),
    pitch:-.32,look:.45,shock:.65,l:.8,r:1.6,aim:1})
   spots.forEach((s,i)=>{s.rotation.z=.04*sin(t*1.4+i*1.1)})
   dust16.forEach((m,i)=>{m.position.y=.4+(i%5)*.6+.1*sin(t*1.5+i)});h16.rotation.z=.05*sin(t*1.6)}
 })
 // L17 — germs flee the sterilising steam; worker crosses behind
 shot(16,0xbfe8e2,0x7fb5ad,{keys:[
  [0,[0,1.9,6],[0,1.7,-1],42,.84],[.55,[-.4,1.95,4.6],[.2,1.8,-1.2],42,.84],[1,[.8,2,3.2],[.8,1.9,-1],42,.84]]},(g,B)=>{
  const hero=swab(g,.2,1.8,-1,1.35,1.15)
  const germs=[]
  for(let i=0;i<9;i++){const gm=group(g,-.6+(i%3)*.7,1.2+Math.floor(i/3)*.65,-.5)
   ball(gm,i%2?0x7ed957:0xb388ff,0,0,0,.21,.18,.18)
   for(let k=0;k<7;k++){const a=k*tau/7;rod(gm,i%2?0x4c9a3f:0x7c5cff,[0,0,0],[.3*sin(a),.3*cos(a),.08*sin(a*2)],.028)}
   ball(gm,WHITE,-.07,.05,.16,.05);ball(gm,WHITE,.07,.05,.16,.05)
   germs.push(gm)}
  const steam=[]
  for(let i=0;i<14;i++){const s=ball(g,0xffffff,-1.6+(i*1.13)%3.4,.5,-.6+(i%3)*.4,.2);steam.push(s)}
  const worker=B('worker',-3.6,-3.4,pi/2)
  panel(g,-4,2.4,2.4,4.4,'paint',0xcfe8e2,1);panel(g,4,2.4,2.4,4.4,'paint',0xbfe8e2,2)
  patch(g,-3,1.2,3.4,2.8,'blocks',0x7fb5ad,1);patch(g,3,1.2,3,2.4,'blocks',0x8fc4bc,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x7fb5ad);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x7fb5ad)
  for(let i=0;i<3;i++){const tk=cyl(g,0x9fd8ef,-3.2+i*3.2,1,-3.4,.4,2);ball(tk,0xbfd9ff,0,2.1,0,.28)}
  const h17=bulb(g,0,4,-3.4)
  const motes17=motes(g,8,-3.4,3.4,.4,3.2,-2.6,0xffffff)
  return(p,f,t)=>{
   hero.rotation.y=.4*sin(t*1.6)
   germs.forEach((gm,i)=>{const q=ease(step(.15,.85,p)),dir=i%2?1:-1
    gm.position.x=(-.6+(i%3)*.7)+dir*q*3.4;gm.position.y=1.2+Math.floor(i/3)*.65+q*1.1+.15*sin(t*6+i)
    gm.rotation.z=dir*q*5;gm.scale.setScalar(1-.45*q)})
   steam.forEach((s,i)=>{const q=(t*.55+i/14)%1;s.position.y=.45+q*2.6;s.scale.setScalar(.16+q*.34)})
   pose(worker,{...lane(worker,-3.6,-3.4,pi/2,2.8*step(.05,.6,p),2.8,step(.05,.12,p)*(1-step(.55,.65,p))),l:1.2,r:1.2,happy:.3})
   h17.rotation.z=.05*sin(t*1.5);motes17.forEach((m,i)=>{m.position.y=.4+(i%4)*.6+.1*sin(t*1.6+i)})}
 })
 // L18 — DNA still clinging to the cotton, waving; detective crosses behind
 shot(17,0x1b2a4a,0x16223c,{orbit:[0,1.85,-1],keys:[
  [0,-.7,3,2,40,.84],[.5,0,2.65,1.95,40,.84],[1,.7,2.3,1.9,40,.84]]},(g,B)=>{
  const cotton=group(g,-.55,1.8,-1)
  for(let i=0;i<22;i++){const a=i*2.39;ball(cotton,WHITE,.55*sin(a)*(0.4+(i%5)*.16),.6*cos(a*1.3),.4*cos(a),.3)}
  rod(cotton,WHITE,[.3,-.2,0],[2.1,-1.15,-.3],.09)
  const helix=dna(g,.75,2,-.55,.62)
  const arm=rod(helix,lit(0x38e1ff,1.5),[.2,.75,0],[.72,1.15,0],.05)
  glow(g,0xbfd9ff,-.3,1.9,-.6,3.6,.4)
  const det=B('det',-4.2,-3.6,pi/2)
  panel(g,-3.8,2.4,2.4,4.4,'slate',0x1b2a4a,1);panel(g,3.8,2.4,2.4,4.4,'slate',0x22365a,2)
  patch(g,-3,1.2,3.2,2.8,'slate',0x16223c,1);patch(g,3,1.2,3,2.4,'slate',0x1a2a4a,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x1b2a4a);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x1b2a4a)
  cyl(g,0x334155,0,.14,-1,1.2,.28)
  const vials18=[]
  for(let i=0;i<4;i++){const v=group(g,-2.4+i*1.2,.8,-3.4);cyl(v,0x9fd8ef,0,.35,0,.13,.7);ball(v,lit(0x38e1ff,1.2),0,.15,0,.09);vials18.push(v)}
  const frags18=motes(g,10,-3.4,3.4,.4,3.4,-2.8,0x8fd8ff)
  const h18=bulb(g,-3.4,3.6,-3.6)
  return(p,f,t)=>{
   helix.rotation.y=t*1.5;helix.position.y=2+.12*sin(t*3)
   arm.rotation.z=.5*sin(t*7);cotton.rotation.y=.25*sin(t*1.8)
   pose(det,{...lane(det,-4.2,-3.6,pi/2,3*step(.05,.65,p),3,step(.05,.12,p)*(1-step(.6,.7,p))),l:1.2,r:1.2})
   vials18.forEach((v,i)=>{v.position.y=.8+.05*sin(t*2+i*1.3)})
   frags18.forEach((m,i)=>{m.position.y=.4+(i%5)*.6+.12*sin(t*1.5+i)})
   h18.rotation.z=.06*sin(t*1.5)}
 })
 // L19 — production line track to the worker; question mark falls
 shot(18,0xa8dcff,0x8a93a3,{keys:[
  [0,[-3,2,6],[-2.2,1.3,-1.4],45,.84],[.55,[0,2,5.4],[0,1.45,-1.5],45,.84],[1,[1.4,1.95,4.6],[1.5,1.6,-1.2],45,.84]]},(g,B)=>{
  const worker=B('worker',1.65,-1.35,-.25)
  const belt=group(g,-.4,0,-1.5)
  box(belt,0x334155,0,.82,0,6.4,.16,1.15)
  const rollers=[]
  for(let i=0;i<9;i++){const r=cyl(belt,0x94a3b8,-2.9+i*.72,.74,0,.17,1.05);r.rotation.x=pi/2;rollers.push(r)}
  for(const sx of[-1,1])box(belt,0x475569,sx*3,.4,0,.18,.8,1)
  const packs=[]
  for(let i=0;i<8;i++){const pk=group(belt,-3+i*.85,1.06,0)
   box(pk,0xe0f2fe,0,0,0,.6,.3,.42);swab(pk,0,.02,.24,.3,pi/2);packs.push(pk)}
  const q=qmark(g,1.65,2.85,-1.35)
  panel(g,-4.4,2.4,2.4,4.4,'paint',0xa8dcff,1);panel(g,4.4,2.4,2.4,4.4,'paint',0x9fc8e8,2)
  patch(g,-3.2,1.4,3.6,2.8,'blocks',0x8a93a3,1);patch(g,3.2,1.2,3.2,2.4,'blocks',0x9aa3ad,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x8a93a3);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x8a93a3)
  const shelf=group(g,-3.8,0,-3.6);box(shelf,0x334155,0,1.6,0,2.2,.08,1)
  for(let i=0;i<3;i++)box(shelf,0x9fd8ef,-.7+i*.7,1.8,0,.5,.35,.5)
  crate(g,-4.2,-2.8,.9);barrel(g,4.2,-2.8)
  const h19a=bulb(g,-2.4,4,-3.4),h19b=bulb(g,2.4,4,-3.4)
  const dust19=motes(g,9,-4,4,.4,3.2,-2.4,0xfff2c2)
  return(p,f,t)=>{
   rollers.forEach(r=>r.rotation.y=t*7)
   packs.forEach((pk,i)=>{pk.position.x=-3.2+((i*.85+t*1.15)%6.6)})
   const fall=ease(step(.55,.85,p))
   q.position.y=2.85-fall*2.2;q.position.x=1.65+fall*.9;q.rotation.z=fall*2.4
   pose(worker,{...lane(worker,-1.2,-1.35,pi/2,2.85*step(.05,.5,p),2.85,step(.05,.12,p)*(1-step(.48,.58,p))),
    l:1.2+.5*sin(t*5),r:1.2-.5*sin(t*5),aim:1,happy:.35,pitch:.18})
   reach(worker,1,V(g.position.x+1.65,1.15,-1.5),.6*step(.55,.7,p))
   h19a.rotation.z=.05*sin(t*1.5);h19b.rotation.z=.05*sin(t*1.5+1.1)
   dust19.forEach((m,i)=>{m.position.y=.4+(i%5)*.55+.1*sin(t*1.4+i)})}
 })
 // L20 — she just goes to work: door, bag on hook, innocent smile
 shot(19,0xffe3b3,0x9a6b45,{keys:[
  [0,[0,1.9,6.2],[0,1.6,-1.6],44,.84],[.55,[.2,1.9,5.3],[.1,1.6,-1.5],44,.84],[1,[.4,1.9,4.4],[.3,1.6,-1.4],44,.84]]},(g,B)=>{
  const worker=B('worker',.3,-1.2,.15)
  const fr=group(g,-1.7,0,-3.2);box(fr,0x7a5a38,0,1.65,-.12,1.7,3.4,.2)
  box(fr,lit(0xfff2c2,1.15),0,1.65,.02,1.3,3,.06)
  const door=group(fr,-.65,0,.08);box(door,TEAL,.65,1.6,0,1.3,3.2,.1);ball(door,0xf7b500,1.08,1.55,.1,.06)
  const hook=group(g,2.1,2.35,-2.6);rod(hook,0x8a5a33,[-.5,0,0],[.5,0,0],.04)
  const bag=group(hook,.25,-.1,.15)
  box(bag,PINK,0,-.42,0,.55,.62,.24);curve(bag,0xd14d7e,[[-.18,-.12,0],[-.14,.18,0],[.14,.18,0],[.18,-.12,0]],.035)
  const belt=group(g,2.3,0,-.6);box(belt,0x334155,0,.82,0,2.6,.16,1)
  for(let i=0;i<3;i++){const pk=box(belt,0xe0f2fe,-.8+i*.8,1.05,0,.55,.28,.4)}
  panel(g,-4,2.4,2.4,4.4,'paint',0xffe3b3,1);panel(g,4,2.4,2.4,4.4,'paint',0xffd9a8,2)
  patch(g,-3,1.2,3.4,2.8,'oak',0xa87f57,1);patch(g,3,1.2,3,2.4,'oak',0x9a6b45,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x9a6b45);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x9a6b45)
  const shelf=group(g,-3.8,0,-3.6);box(shelf,0x8a5a33,0,1.9,0,2,.08,.7)
  for(let i=0;i<3;i++)box(shelf,0xdbeafe,-.6+i*.6,2.1,0,.4,.35,.4)
  ball(shelf,0x3f9e4d,0,2.15,.1,.22,.3,.22)
  plant(g,-4.2,-2.4)
  const h20=bulb(g,0,4,-3.4)
  const papers20=scat(g,6,-3,3,.2,1.6,[0xfff7e8,0xf7ead1])
  return(p,f,t)=>{
   door.rotation.y=-1.7*ease(step(.05,.45,p));bag.rotation.z=.28*sin(t*2.4)*step(.3,.6,p)
   h20.rotation.z=.05*sin(t*1.5);papers20.forEach((pp,i)=>{pp.rotation.y=hash(i,5)*3.14+step(.05,.4,p)*.6})
   pose(worker,{...lane(worker,-1.55,-2.85,1.458,3.57*step(.05,.6,p),3.57,step(.05,.12,p)*(1-step(.55,.65,p))),
    happy:.9,l:.65,r:1.7*step(.35,.65,p),look:.3,pitch:-.05})
   reach(worker,1,V(g.position.x+2.35,1.95,-2.45),.8*step(.65,.8,p))}
 })
 // L21 — years: detectives run, cut to tea
 shot(20,0x8fd0f5,0x6aa84f,{keys:[
  [0,[0,1.9,6.4],[0,1.5,-1.4],45,.84],[.55,[-.3,1.9,5.8],[0,1.5,-1.4],45,.84],[1,[0,1.9,5.2],[0,1.5,-1.4],45,.84]]},(g,B)=>{
  const runG=group(g),teaG=group(g)
  const d1=B('det',-1.1,-1,.25),d2=B('det',1.05,-1.5,-.2)
  const stripes=[]
  for(let i=0;i<8;i++){const s=box(runG,i%2?WHITE:TEAL,-4+i*1.15,.04,-.4,.55,.05,3.4);stripes.push(s)}
  const worker=B('worker',.9,-1.35,-.3)
  desk(teaG,-.7,-.8,2.6)
  const cup=group(teaG,-.55,1.02,-.7);cyl(cup,WHITE,0,0,0,.17,.24);ring(cup,WHITE,.2,0,0,.1,.03)
  cyl(cup,0x8a5a33,0,.13,0,.15,.03)
  const steam=[]
  for(let i=0;i<5;i++)steam.push(ball(teaG,0xffffff,-.55,1.3,-.7,.07))
  const clock=group(teaG,-2.2,2.8,-3.4);cyl(clock,WHITE,0,0,0,.6,.09).rotation.x=pi/2
  const hand=group(clock,0,0,.08);rod(hand,RED,[0,0,0],[0,.48,0],.035)
  patch(runG,-3,1.2,3.4,2.8,'shore',0x7fb069,1);patch(runG,3,1.2,3,2.4,'shore',0x8ac06a,2)
  banner(runG,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x6aa84f);banner(runG,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x6aa84f)
  for(let i=0;i<4;i++)tuft(runG,-4+i*2.2,.8+(i%2)*.5,1.1)
  lampPost(runG,-3.8,-3.4);lampPost(runG,3.8,-3.4)
  const shelf21=group(teaG,-2.4,0,-3.4);box(shelf21,0x8a5a33,0,1.9,0,2,.08,.7)
  for(let i=0;i<3;i++)box(shelf21,0xdbeafe,-.6+i*.6,2.1,0,.4,.35,.4)
  plant(teaG,-3.6,-3.0)
  const h21=bulb(teaG,0,4,-3.4)
  return(p,f,t)=>{
   const tea=p>=.52
   runG.visible=!tea;teaG.visible=tea
   d1.a.visible=d2.a.visible=!tea;worker.a.visible=tea
   if(!tea){
    stripes.forEach((s,i)=>s.position.x=-4.6+((i*1.15+t*4.4)%9.2))
    pose(d1,{...lane(d1,-3.4,-1.1,pi/2,6.8*step(0,.52,p),6.8,1,true),l:1.5+1.1*sin(t*10),r:1.5-1.1*sin(t*10),pitch:.28,shock:.4})
    pose(d2,{...lane(d2,-3.0,-2.2,pi/2,5.6*step(.08,.52,p),5.6,1,true),l:1.5-1.1*sin(t*10+1),r:1.5+1.1*sin(t*10+1),pitch:.28,shock:.4})}
   else{
    hand.rotation.z=-t*2.2
    steam.forEach((s,i)=>{const q=(t*.6+i/5)%1;s.position.y=1.28+q*.75;s.position.x=-.55+.12*sin(t*3+i);s.scale.setScalar(.05+q*.09)})
    pose(worker,{happy:.85,r:1.55,aim:1,look:-.45,pitch:.12})
    reach(worker,1,V(g.position.x-.55,1.12,-.7),.85)
    h21.rotation.z=.05*sin(t*1.5)}}
 })
 // L22 — open a fresh swab, dive into cotton, loop to L1 framing
 shot(21,0x7ec8f7,0x5b8c5a,{keys:[
  [0,[0,1.9,6.8],[0,1.6,-1.1],44,.84],[.55,[-.2,1.95,5.2],[0,1.75,-1.1],44,.84],[1,[.25,2,3.1],[0,1.9,-1.1],44,.84]]},(g,B)=>{
  const ghost=B('ghost',0,-1.25),det=B('det',-1.75,.75,.5)
  for(let i=0;i<4;i++)tape(g,0,1.02-i*.06,.55-i*1.05,3.6+i*1.6)
  const pack=group(g,1.15,1.05,.9);pack.rotation.z=-.35
  box(pack,0xe0f2fe,0,0,0,.75,1.7,.16)
  const flap=group(pack,0,.85,.1);box(flap,0xbfe3f7,0,.34,0,.75,.68,.06)
  const hero=swab(pack,0,.15,.22,.78,0)
  const cotton=[]
  for(let i=0;i<16;i++){const a=i*2.39;const c=ball(g,WHITE,1.15+.8*sin(a),1.9+.7*cos(a*1.3),1.6,.24);cotton.push(c)}
  panel(g,-4,2.4,2.4,4.4,'paint',0x9fc8e8,1);panel(g,4.1,2.4,2.4,4.4,'paint',0x8fd0f5,2)
  house(g,-5.6,-3.9,.85,0x7aa8d6,0x4a5a78);house(g,5.6,-4,.8,0x9ecbe8,0x6b4c2e)
  lampPost(g,-3.4,.6);lampPost(g,3.6,.2)
  patch(g,-3.2,.6,3.4,2.6,'shore',0x7fb069,1);patch(g,3.4,.8,3,2.2,'shore',0x8ac06a,2)
  banner(g,-5.2,2.2,-1.2,1.1,4.4,pi/2,0x5b8c5a);banner(g,5.2,2.2,-1.2,1.1,4.4,-pi/2,0x5b8c5a)
  for(let i=0;i<5;i++)tuft(g,-4.4+i*2.2,.4+(i%2)*.5,1.1)
  const lv=leaves(g,6,-3.4,3.4,1.7)
  fg(g,-4.6,3.1,1.1,2.4,.15,0x3f7d4e);fg(g,4.6,3.1,1.1,2.4,-.15,0x3f7d4e)
  return(p,f,t)=>{
   const open=ease(step(.12,.45,p)),dive=ease(step(.55,.92,p))
   flap.rotation.x=-2.2*open;hero.position.y=.15+open*.85;hero.rotation.z=.3*open
   cotton.forEach((c,i)=>{c.visible=dive>0;c.scale.setScalar(.1+dive*(.5+(i%4)*.22))
    c.position.z=1.6-dive*1.15})
   pose(ghost,{...lane(ghost,0,-1.5,0,.25*step(.05,.3,p),.25,step(.05,.12,p)*(1-step(.27,.37,p))),l:.5,r:.5,tilt:.08*sin(t*1.6)});ghost.q.rotation.y=.5*sin(t*1.8)
   pose(det,{...lane(det,-2.3,.75,pi/2,.55*step(.05,.3,p),.55,step(.05,.12,p)*(1-step(.27,.37,p))),look:.55,shock:.8,r:2.5,aim:1})
   lv.forEach((lf,i)=>{lf.position.y=.5+hash(i,10)*.6+.15*sin(t*2+i*1.2);lf.position.x=-3.4+hash(i,9)*6.8+.12*sin(t*1.2+i)})}
 })

 return (f,t)=>{
  let i=R.findIndex(([a,b])=>f>=a&&f<b);if(i<0)i=f<0?0:21
  const [a,b]=R[i],p=cl((f-a)/(b-a)),sh=shots[i]
  shots.forEach((s,j)=>{s.g.visible=j===i;s.figs.forEach(fig=>fig.a.visible=j===i)})
  sh.update(p,f,t)
  light(sh.x,0,1)
  practical.position.set(sh.x,3.2,3.4)
  practical.intensity=i===11?14*(0.6+0.4*sin(t*14)):i===15?16:7
  practical.color.set(i===11?0xff3344:0xffc98a)
  const c=sh.camSpec
  const v=camFromSpec(c,p)
  let eye=v.eye,aim=v.aim
  const push=FT.includes(b)?step(b-9,b,f)*.55:0
  if(push>0)eye=eye.map((x,k)=>mix(x,aim[k],push))
  cam([eye[0]+sh.x,eye[1],eye[2]],[aim[0]+sh.x,aim[1],aim[2]],v.fov,.012*sin(t*1.7),v.ap)
 }
}
