import * as T from './three.module.min.js'
import {reliefNoise} from './relief-noise.js?v=206'

const {PI,sin,cos,sqrt}=Math
const size=128,inside=.5/size

// A shared twig with alternating leaves, visible veins and a translucent
// outline. Use a small linear RGBA atlas so the same texture works for the
// solid interior and for the cut-out sprays at the edge of the tree.
let atlas
function twigTexture(){
 if(atlas)return atlas
 const n=size,data=new Uint8Array(n*n*4)
 const stem=x=>.5+.055*sin(x*6.4)
 const blades=Array.from({length:12},(_,i)=>{
  const x=.072+i*.067,angle=(i%2?1:-1)*(.76+.37*sin(i*2.3))
  return {x,y:stem(x),c:cos(angle),s:sin(angle),length:.23+.08*sin(i*1.68),
   width:.064+.014*cos(i*1.44),tone:.85+.12*sin(i*3.37)}
 })
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)/n,y=(j+.5)/n,k=(j*n+i)*4
  const along=Math.abs(y-stem(x))
  let value=along<.012-.006*x?.49:0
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
 // Constant UVs on the opaque core sample this white texel. The ordinary
 // alpha-tested material also carries the cutout into the shadow pass.
 data.fill(255,0,4)
 atlas=new T.DataTexture(data,n,n)
 atlas.generateMipmaps=true
 atlas.magFilter=T.LinearFilter
 atlas.minFilter=T.LinearMipmapLinearFilter
 atlas.needsUpdate=true
 return atlas
}

// Hand-placed clumps already have trunks and branches. Reserve part of the
// original triangle budget for the sprays, keeping the radius of each clump.
export function gardenCrown(detail=2){
 const shell=new T.IcosahedronGeometry(.42,Math.max(0,detail-1))
 const p=shell.attributes.position
 const sprays=detail<=1?30:50
 const count=p.count+sprays*6
 const position=new Float32Array(3*count),normal=new Float32Array(3*count)
 const color=new Float32Array(3*count),uv=new Float32Array(2*count)
 uv.fill(inside,0,2*p.count)
 const direction=new T.Vector3()
 function radius({x,y,z}){
  return .42+.044*sin(8*x+2*z)*cos(6*y-4*z)+.024*sin(11*z+6*y)
 }
 for(let i=0;i<p.count;i++){
  direction.fromBufferAttribute(p,i).normalize()
  const r=radius(direction)
  direction.toArray(normal,3*i)
  const shade=.72+.21*direction.y+.9*(r-.42)
  color.fill(shade,3*i,3*i+3)
  direction.multiplyScalar(r).toArray(position,3*i)
 }
 // A golden-angle distribution avoids concentric bands. Each shoot starts
 // inside the clump, curves outwards, and turns up towards the light.
 const tangent=new T.Vector3(),axis=new T.Vector3(),base=new T.Vector3()
 const tip=new T.Vector3(),side=new T.Vector3()
 const edge=new T.Vector3()
 let at=p.count
 for(let i=0;i<sprays;i++){
  const y=1-(2*i+1)/sprays,a=i*2.4,span=sqrt(1-y*y)
  direction.set(span*cos(a),y,span*sin(a))
  tangent.set(-sin(a),0,cos(a))
  axis.crossVectors(direction,tangent)
  const turn=sin(i*1.7)*1.4
  tangent.multiplyScalar(cos(turn)).addScaledVector(axis,sin(turn))
  side.crossVectors(direction,tangent).multiplyScalar(.16+.035*cos(i))
  const r=radius(direction)
  base.copy(direction).multiplyScalar(r-.11).addScaledVector(tangent,-.125)
  tip.copy(direction).multiplyScalar(r+.065).addScaledVector(tangent,.16)
  tip.y+=.035*cos(i*2.6)
  const shade=1.02+.2*y+.12*sin(i*1.8)
  for(const [u,v] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
   edge.copy(u?tip:base).addScaledVector(side,2*v-1)
   if(u===v)edge.addScaledVector(direction,.04)
   edge.toArray(position,3*at)
   direction.toArray(normal,3*at)
   color.fill(shade,3*at,3*at+3)
   uv[2*at]=.015+.97*u
   uv[2*at+1]=.015+.97*v
   at++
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
  shader.vertexShader='varying vec3 leafPoint,localPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   localPoint=position;
   leafPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
  `)
  shader.fragmentShader=`varying vec3 leafPoint,localPoint;
   uniform sampler2D gardenNoise;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uv=leafPoint.xz+leafPoint.y*vec2(.57,-.74);
   float bunch=texture2D(gardenNoise,uv*.85).r;
   float leaf=texture2D(gardenNoise,uv*4.2).r;
   float detail=1.-smoothstep(22.,82.,length(vViewPosition));
   float edge=1.-abs(dot(normal,normalize(vViewPosition)));
   float shade=.85+1.1*(bunch-.5)+.45*(leaf-.5);
   if(max(vMapUv.x,vMapUv.y)<.005){
    // Project the leaf pattern onto the dominant side of the inner clump.
    // The outer sprays carry the silhouette, including when seen from below.
    vec3 axis=abs(localPoint);
    vec2 projection=axis.y>max(axis.x,axis.z)?localPoint.xz:
     vec2(axis.x>axis.z?localPoint.z:localPoint.x,localPoint.y);
    vec4 inner=texture2D(map,fract(projection*3.4+vec2(bunch,leaf)*.12));
    if(leaf<detail*(.21+.24*edge))discard;
    shade*=mix(1.,.76+.46*inner.r,detail);
   }else shade*=1.28;
   outgoingLight*=clamp(shade,.32,1.65);
   #include <opaque_fragment>
  `)
 }
 return material
}
