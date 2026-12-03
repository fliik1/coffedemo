export const liquidVertex = `
varying vec2 vUv;
void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;

// Surface detail stays in the drink's local UV space, inside the ceramic rim.
export const liquidFragment = (kind: 'cappuccino' | 'latte' | 'matcha') => `
varying vec2 vUv;
uniform float uTime;
uniform float uMotion;
uniform float uPour;
uniform float uSequence;
uniform float uDetail;
uniform vec3 uColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec2 p=vUv-.5; float r=length(p);
 float flow=smoothstep(.11,.23,uPour)*(1.0-smoothstep(.67,.78,uPour))*uSequence;
 float settle=(1.0-smoothstep(.75,1.0,uPour))*smoothstep(.2,.6,uPour)*uSequence;
 vec2 impact=p-vec2(.13/1.64,0.0);
 float distanceToStream=length(impact);
 float ripple=sin(distanceToStream*65.0-uPour*95.0)*.004*(flow+settle*.35)*(1.0-smoothstep(.28,.48,r));
 ripple+=sin(r*42.0-uTime*2.0)*.002*uMotion*(1.0-smoothstep(.25,.49,r));
 p+=vec2(ripple,-ripple);
 float grain=noise(p*(48.0*uDetail))*.014;
 float marbling=noise(p*9.0+noise(p*18.0*uDetail))-.5;
 vec3 color=uColor*(.91+marbling*.13+grain);
 float milk=smoothstep(.18,.8,uPour);
 color=mix(color,mix(vec3(.095,.035,.014),color,milk),uSequence);
 float cream=0.0;
 ${kind === 'latte' ? `
 vec2 h=p*3.1; h.y+=.08;
 float q=dot(h,h)-.27;
 float heart=q*q*q-h.x*h.x*h.y*h.y*h.y;
 cream=1.0-smoothstep(-fwidth(heart)*1.25,fwidth(heart)*1.25,heart);
 cream*=.9+.08*noise(p*25.0*uDetail);
 ` : kind === 'cappuccino' ? `
 float foam=1.0-smoothstep(.29,.44,r+marbling*.035);
 cream=foam*.8;
 vec2 cell=fract(p*(46.0*uDetail))-.5;
 float bubble=smoothstep(.15,.23,length(cell))*(1.0-smoothstep(.23,.32,length(cell)));
 cream-=bubble*.035*foam;
 color+=vec3(.09,.047,.016)*foam*uMotion*(.5+.5*sin(p.y*18.0-uTime*2.2));
 ` : `
 float wave=sin(r*50.0-uTime*2.8);
 vec2 powderCell=p*36.0;
 float seed=hash(floor(powderCell));
 float speck=1.0-smoothstep(.04,.18,length(fract(powderCell)-.5));
 float dissolve=.5+.5*sin(seed*6.28+uTime*1.3);
 color+=vec3(.01,.025,.005)*marbling;
 color*=1.0-speck*step(.74,seed)*.28*(1.0-uMotion*dissolve);
 color+=vec3(.016,.03,.009)*wave*uMotion*(1.0-smoothstep(.32,.49,r));
 `}
 // Advected-looking milk ribbons spread from the same UV point as the 3D stream.
 float angle=atan(impact.y,impact.x);
 float ribbons=.5+.5*sin(angle*3.0+distanceToStream*34.0-uPour*14.0+marbling*3.0);
 float spread=1.0-smoothstep(.04+milk*.32,.12+milk*.42,distanceToStream);
 float mixing=smoothstep(.15,.3,uPour)*(1.0-smoothstep(.58,.88,uPour));
 float swirls=smoothstep(.38,.85,ribbons)*spread*mixing*.65;
 vec2 finalH=p*3.1; finalH.y+=.08;
 float finalQ=dot(finalH,finalH)-.27;
 float heartField=finalQ*finalQ*finalQ-finalH.x*finalH.x*finalH.y*finalH.y*finalH.y;
 float finalHeart=1.0-smoothstep(-fwidth(heartField)*1.25,fwidth(heartField)*1.25,heartField);
 float finish=smoothstep(.57,.91,uPour);
 cream=mix(cream,max(swirls,finalHeart*finish*.94),uSequence);
 color=mix(color,vec3(.93,.84,.69),cream);
 float meniscus=smoothstep(.43,.5,r);
 color*=1.0-meniscus*.13;
 float reflection=exp(-pow((p.x+.22+ripple)*10.0,2.0)-pow((p.y-.19)*24.0,2.0));
 color+=vec3(1.0,.92,.78)*reflection*(.12-cream*.075);
 gl_FragColor=vec4(color,1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
