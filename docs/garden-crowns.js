import * as T from './three.module.min.js'
import {reliefNoise} from './relief-noise.js?v=206'

// Hand-placed clumps already have trunks and branches. Keep their centres
// and radii, but break up the outline and shade the leaves within each clump.
export function gardenCrown(detail=2){
 const geometry=new T.IcosahedronGeometry(.48,detail)
 const p=geometry.attributes.position
 const colors=new Float32Array(3*p.count)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const ripple=Math.sin(18*x+5*z)*Math.cos(13*y-9*z)
  const radius=1+.18*ripple+.085*Math.sin(24*z+14*y)+.085*Math.sin(12*x+7*y)*Math.cos(13*z-4*y)
  p.setXYZ(i,x*radius,y*radius,z*radius)
  const shade=.88+.47*y+.24*ripple
  colors.fill(shade,3*i,3*i+3)
 }
 geometry.setAttribute('color',new T.BufferAttribute(colors,3))
 // Smooth the largest facets, keeping some directional shading on the tips.
 const normals=geometry.attributes.normal
 const direction=new T.Vector3()
 for(let i=0;i<p.count;i++){
  direction.fromBufferAttribute(p,i).normalize()
  normals.setXYZ(i,direction.x,direction.y,direction.z)
 }
 return geometry
}

export function gardenMaterial(){
 const material=new T.MeshLambertMaterial({vertexColors:true})
 material.onBeforeCompile=shader=>{
  shader.uniforms.gardenNoise={value:reliefNoise()}
  shader.vertexShader='varying vec3 leafPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   leafPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
  `)
  shader.fragmentShader='varying vec3 leafPoint; uniform sampler2D gardenNoise;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uv=leafPoint.xz+leafPoint.y*vec2(.57,-.74);
   float bunch=texture2D(gardenNoise,uv*.85).r;
   float leaf=texture2D(gardenNoise,uv*4.2).r;
   float detail=1.-smoothstep(24.,85.,length(vViewPosition));
   float edge=1.-abs(dot(normal,normalize(vViewPosition)));
   if(leaf<detail*(.21+.24*edge))discard;
   float tips=texture2D(gardenNoise,uv*1.62).r;
   float depth=texture2D(gardenNoise,uv*.35).r;
   outgoingLight*=clamp(.97+1.48*(bunch-.5)+1.33*(leaf-.5)+.65*(tips-.5)*detail+.62*(depth-.5),.36,1.75);
   #include <opaque_fragment>
  `)
 }
 return material
}
