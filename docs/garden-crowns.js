import * as T from './three.module.min.js'
import {reliefNoise} from './relief-noise.js?v=206'

const {PI,sin,cos,sqrt}=Math
const size=128,inside=.5/size

// Each spray covers a short branch with three staggered shoots. The leaf
// size is a fraction of the whole spray, independent of the clump radius.
let atlas
function twigTexture(){
 if(atlas)return atlas
 const n=size,data=new Uint8Array(n*n*4)
 const shoots=[-.27,0,.25]
 const stem=(x,k)=>.5+k*Math.min(1,x*2.2)+.04*sin(x*(6+k*9))
 const blades=[]
 for(const k of shoots)for(let i=0;i<12;i++){
  const x=.09+i*.069,angle=(i%2?1:-1)*(.94+.32*sin(i*2.3+k*12))
  const y=stem(x,k)
  blades.push({x,y,c:cos(angle),s:sin(angle),length:.116+.032*sin(i*1.68+k*8),
   width:.039+.009*cos(i*1.44+k*18),tone:.85+.12*sin(i*3.37+k*11)})
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)/n,y=(j+.5)/n,k=(j*n+i)*4
  let value=shoots.some(s=>Math.abs(y-stem(x,s))<.009-.004*x)?.49:0
  for(const leaf of blades){
   const dx=x-leaf.x,dy=y-leaf.y
   const t=(dx*leaf.c+dy*leaf.s)/leaf.length
   if(t<=0||t>=1)continue
   const side=dy*leaf.c-dx*leaf.s
   const width=leaf.width*sin(PI*t)**.68
   if(Math.abs(side)>width)continue
   const vein=Math.abs(side)<.004?.21:0
   value=leaf.tone+.11*t+.12*side/leaf.width+vein
  }
  data[k]=data[k+1]=data[k+2]=Math.min(255,Math.round(value*255))
  data[k+3]=value?255:0
 }
 // The opaque texel is reserved for the slender wooden supports. Leaf
 // alpha remains available to the same material during the shadow pass.
 data.fill(255,0,4)
 atlas=new T.DataTexture(data,n,n)
 atlas.generateMipmaps=true
 atlas.magFilter=T.LinearFilter
 atlas.minFilter=T.LinearMipmapLinearFilter
 atlas.needsUpdate=true
 return atlas
}

// The street modules place a clump at each branch tip. Build the clump
// around a small forked skeleton, leaving gaps all the way to its centre.
export function gardenCrown(detail=2){
 const groups=detail<=1?5:9,sprays=detail<=1?6:8
 const count=groups*(2+sprays)*6
 const position=new Float32Array(3*count),normal=new Float32Array(3*count)
 const color=new Float32Array(3*count),uv=new Float32Array(2*count)
 const direction=new T.Vector3(),tangent=new T.Vector3(),axis=new T.Vector3()
 const base=new T.Vector3(),tip=new T.Vector3(),side=new T.Vector3()
 const edge=new T.Vector3(),along=new T.Vector3(),out=new T.Vector3()
 const origin=new T.Vector3(0,-.17,0),fork=new T.Vector3()
 let at=0
 function strip(start,end,across,light,wood=false){
  for(const [u,v] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
   edge.copy(u?end:start).addScaledVector(across,(2*v-1)*(wood&&u?.56:1))
   if(!wood&&u===v)edge.addScaledVector(direction,.035)
   edge.toArray(position,3*at)
   direction.toArray(normal,3*at)
   color.fill(light,3*at,3*at+3)
   uv[2*at]=wood?inside:.015+.97*u
   uv[2*at+1]=wood?inside:.015+.97*v
   at++
  }
 }
 for(let i=0;i<groups;i++){
  const y=1-(2*i+.7)/groups,a=i*2.4,span=sqrt(1-y*y)
  direction.set(span*cos(a),y,span*sin(a))
  tangent.set(-sin(a),0,cos(a))
  axis.crossVectors(direction,tangent)
  const reach=.31+.05*sin(i*2.31)
  fork.copy(direction).multiplyScalar(reach).addScaledVector(tangent,.035)
  strip(origin,fork,side.copy(tangent).multiplyScalar(.018),1,true)
  strip(origin,fork,side.copy(axis).multiplyScalar(.016),1,true)
  for(let j=0;j<sprays;j++){
   // Inner sprays overlap at the fork. Outer ones fan out in different
   // planes and extend beyond the old clump, breaking its outline.
   const angle=j*2.4+i*.9
   along.copy(tangent).multiplyScalar(cos(angle)).addScaledVector(axis,sin(angle))
   const outer=j%2===0
   const spread=outer?.14:.23
   base.lerpVectors(origin,fork,outer?.78:.52)
   tip.copy(fork).multiplyScalar(outer?1.44:1.17).addScaledVector(along,spread)
   tip.y+=.055*sin(i*1.9+j*2.7)
   out.subVectors(tip,base).normalize()
   side.crossVectors(out,along).normalize().multiplyScalar(.17+.035*cos(angle))
   side.addScaledVector(along,.11*sin(angle*1.7))
   const shade=.84+.18*y+.12*sin(i*1.8+j)+(outer?.16:0)
   strip(base,tip,side,shade)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(position,3))
 geometry.setAttribute('normal',new T.BufferAttribute(normal,3))
 geometry.setAttribute('color',new T.BufferAttribute(color,3))
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
 return geometry
}

export function gardenMaterial(){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:twigTexture(),alphaTest:.25})
 material.onBeforeCompile=shader=>{
  shader.uniforms.gardenNoise={value:reliefNoise()}
  shader.vertexShader='varying vec3 leafPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   leafPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
  `)
  shader.fragmentShader='varying vec3 leafPoint; uniform sampler2D gardenNoise;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   // Keep the woody fork brown when the instance colour changes with the season.
   if(max(vMapUv.x,vMapUv.y)<.005)diffuseColor.rgb=vec3(.12,.075,.046);
  `).replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   // Both sides of each spray share the outward-facing crown normal.
   normal*=faceDirection;
  `).replace('#include <opaque_fragment>',`
   vec2 uv=leafPoint.xz+leafPoint.y*vec2(.57,-.74);
   float bunch=texture2D(gardenNoise,uv*.85).r;
   float leaf=texture2D(gardenNoise,uv*4.2).r;
   float shade=.92+.92*(bunch-.5)+.48*(leaf-.5);
   outgoingLight*=clamp(shade*1.32,.5,1.65);
   #include <opaque_fragment>
  `)
 }
 return material
}
