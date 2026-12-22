// Fast non-render validation: runs the episode performance against stubbed
// stage primitives for every frame so runtime errors fail in seconds,
// before the GitHub render starts. Generates no frames or images.
import {frames,words,notes,hits,shutter,build} from './episode.mjs'

if(!Number.isInteger(frames)||frames<2||frames>5400)throw Error('Bad frame count '+frames)
let end=0
for(const [a,b,text] of words){
 if(!(Number.isInteger(a)&&Number.isInteger(b)&&a>=end&&a<b&&b<=frames&&text.trim()))
  throw Error('Bad caption span '+JSON.stringify([a,b,text]))
 end=b
}
for(const [f,name] of hits){
 if(!(Number.isInteger(f)&&f>=0&&f<frames&&['click','peep','step','wash'].includes(name)))
  throw Error('Bad hit '+JSON.stringify([f,name]))
}
if(notes.length)throw Error('Expected no music notes for this episode')

const vec=()=>({x:0,y:0,z:0,set(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;return this},
 setScalar(s){this.x=this.y=this.z=s;return this}})
function node(){
 const n={position:vec(),rotation:{x:0,y:0,z:0,set(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}},
  scale:vec(),visible:true,userData:{},material:{opacity:1,color:{set(){}}},
  children:[],add(c){n.children.push(c);return c}}
 n.scale.setScalar(1)
 return n
}
const cl=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t
const S=x=>cl(x)**2*(3-2*cl(x)),step=(a,b,x)=>S((x-a)/(b-a))
const api={
 root:node(),scene:node(),props:{},
 cam(){},follow(){},glide:()=>[0,0,0,0,0,0,40,0,1],light(){},
 hemi:node(),rim:node(),
 sunLight:{...node(),color:{set(){}}},
 practical:{...node(),intensity:0,color:{set(){}}},
 keeper(){const a=node();return{a,head:node(),body:node(),hat:node(),arms:[node(),node()],
  feet:[node(),node()],pose(){},beam:node(),finish(){},targets:[]}},
 turtle(){return{a:node(),pose(){}}},
 reach(){},shoreline(){},wake(){},ocean(){},land(){},village(){},lamps(){},dim(){},
 pier(){},boat(){},tower(){},tracks(){},
 group:()=>node(),add:(p,o)=>o,ball:()=>node(),box:()=>node(),cyl:()=>node(),
 ring:()=>node(),rod:()=>node(),curve:()=>node(),bubble:()=>node(),glow:()=>node(),
 shadow:()=>node(),mesh:()=>node(),mat:c=>c,lit:c=>c,surface:c=>c,
 step,cl,mix,pi:Math.PI,tau:2*Math.PI,sin:Math.sin,cos:Math.cos,
 ease:x=>1-(1-cl(x))**3,spring:x=>1-Math.exp(-7*cl(x))*Math.cos(11*cl(x)),
 T:{Vector3:class{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}},
 V:(x=0,y=0,z=0)=>({x,y,z}),
}
const update=build(api)
if(typeof update!=='function')throw Error('build() did not return an update function')
for(let f=0;f<frames;f++){
 const s=shutter(f)
 if(!(s>=0&&s<=.3))throw Error('Bad shutter at frame '+f+': '+s)
 update(f,f/30,f/(frames-1))
 // fractional samples used by motion blur at shot boundaries
 if(s>0)update(f-s,(f-s)/30,(f-s)/(frames-1))
}
console.log('Preflight OK:',frames,'frames,',words.length,'captions,',hits.length,'hits, no render performed')
