import {reliefNoise} from './relief-noise.js?v=206'

// Shared by the city shells and the instanced architectural details.
const daylight={value:1},snow={value:0}

export function cityDaylight(value,coverage){
 daylight.value=value
 snow.value=coverage
}

export function architectureMaterial(material){
 material.onBeforeCompile=shader=>{
  shader.uniforms.cityDaylight=daylight
  shader.uniforms.citySnow=snow
  shader.uniforms.cityGrain={value:reliefNoise()}
  shader.vertexShader='varying vec3 cityPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 cityPoint=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    cityPoint=instanceMatrix*cityPoint;
   #endif
   cityPosition=(modelMatrix*cityPoint).xyz;
  `)
  shader.fragmentShader=`varying vec3 cityPosition;
   uniform float cityDaylight,citySnow;
   uniform sampler2D cityGrain;
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 cityView=normalize(vViewPosition);
    vec3 cityNormal=normal*mat3(viewMatrix);
    float proximity=1.-smoothstep(65.,410.,length(vViewPosition));
    // Project onto the dominant face to keep plaster grain off the edges.
    vec2 surfaceUV=abs(cityNormal.y)>.6?cityPosition.xz:
     vec2(abs(cityNormal.z)>abs(cityNormal.x)?cityPosition.x:cityPosition.z,cityPosition.y);
    float grain=texture2D(cityGrain,surfaceUV*.26).r-.5;
    float weather=texture2D(cityGrain,surfaceUV*.046).r-.5;
    float glazing=smoothstep(.012,.095,diffuseColor.b-diffuseColor.r)
     *(1.-smoothstep(.18,.36,diffuseColor.g))*(1.-smoothstep(.32,.7,abs(cityNormal.y)));
    outgoingLight*=1.+(1.-glazing)*(.16*weather+.28*grain*proximity);
    #ifndef USE_INSTANCING
     // Raised seams on the pitched surfaces follow the fall of each roof.
     float pitch=length(cityNormal.xz);
     if(cityNormal.y>.45&&pitch>.06){
      vec2 tangent=vec2(-cityNormal.z,cityNormal.x)/pitch;
      float seam=dot(cityPosition.xz,tangent)/.62;
      float ridge=1.-smoothstep(.02,.1,abs(fract(seam)-.5));
      float detail=1.-smoothstep(.08,.38,fwidth(seam));
      outgoingLight*=1.+.16*ridge*detail;
     }
     float drift=smoothstep(.46,.92,cityNormal.y)*citySnow;
     outgoingLight=mix(outgoingLight,outgoingLight*.36+vec3(.68,.74,.82)*(.15+.85*cityDaylight),drift);
    #endif
    // A restrained reflection of the sky above the horizon, darker below it.
    vec3 reflected=reflect(-cityView,normal)*mat3(viewMatrix);
    float sky=smoothstep(-.29,.4,reflected.y);
    float grazing=pow(1.-clamp(dot(normal,cityView),0.,1.),3.);
    vec3 glassTint=mix(vec3(.055,.077,.082),vec3(.28,.43,.59),sky);
    outgoingLight+=glassTint*glazing*cityDaylight*(.13+.34*grazing)*(.55+.45*proximity);
    #include <opaque_fragment>
   `)
 }
 return material
}
