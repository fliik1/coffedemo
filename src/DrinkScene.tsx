import { Suspense, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { animate, useMotionValue, useReducedMotion, useSpring, type MotionValue } from 'motion/react';
import * as THREE from 'three';
import { MotionPaused, MotionPreview } from './motion-context';
type Drink = 'cappuccino' | 'latte' | 'matcha';
function Particles({kind, active, reduced, progress}: {kind: Drink; active: boolean; reduced: boolean; progress?: MotionValue<number>}) {
 const points = useRef<THREE.Points>(null!);
 const positions = useMemo(() => { const data = new Float32Array(54 * 3); for (let i=0;i<54;i++) { const angle=i*2.399; const radius=.12+(i%9)*.075; data[i*3]=Math.cos(angle)*radius; data[i*3+1]=.72+(i%13)*.045; data[i*3+2]=Math.sin(angle)*radius; } return data; }, []);
 useFrame(({clock}) => {
  if (!points.current || reduced) return;
  const t=clock.elapsedTime;
  const attribute=points.current.geometry.attributes.position as THREE.BufferAttribute;
  const amount=active ? 1 : kind==='matcha' ? .65 : progress ? .25+Math.min(1,progress.get()*5) : 0;
  points.current.visible=amount>.02;
  for(let i=0;i<54;i++){
   const angle=i*2.399; const phase=(t*.24+i*.071)%1;
   const matcha=kind==='matcha';
   const radius=matcha ? (active ? .2+phase*.75 : (.1+(i%9)*.06)*(1-phase)) : .12+(i%9)*.075+phase*.16;
   const y=matcha ? (active ? .71+Math.sin(phase*Math.PI)*.65 : .69+(1-phase)*.75) : .72+phase*1.55;
   attribute.setXYZ(i,Math.cos(angle+t*.25)*radius,y,Math.sin(angle+t*.25)*radius);
  }
  attribute.needsUpdate=true; (points.current.material as THREE.PointsMaterial).opacity=amount*.48;
 });
 return <points ref={points} visible={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial color={kind==='matcha'?'#d3e2be':'#fff3df'} size={kind==='matcha'?.055:.085} transparent depthWrite={false} opacity={.4}/></points>;
}
function Cup({kind='cappuccino', active=false, reduced=false, mobile=false, progress}: {kind?:Drink; active?:boolean; reduced?:boolean; mobile?:boolean; progress?:MotionValue<number>}) {
 const stream=useRef<THREE.Mesh>(null!); const group=useRef<THREE.Group>(null!); const foam=useRef<THREE.Mesh>(null!); const material=useRef<THREE.ShaderMaterial>(null!);
 const pitcher = useRef<THREE.Group>(null!);
 const surface = useRef<THREE.Group>(null!);
 const splash = useRef<THREE.Group>(null!);
 const pour = useMotionValue(0);
 const canvas = useThree(state => state.gl.domElement);
 useEffect(() => {
   if (!progress || reduced) return;
   pour.set(0);
   let playback: { stop(): void } | undefined;
   const observer = new IntersectionObserver(([entry]) => {
     if (!entry.isIntersecting) return;
     observer.disconnect();
     playback = animate(pour, 1, { duration: 4.2, ease: 'linear' });
   }, { threshold: .2 });
   observer.observe(canvas);
   return () => { observer.disconnect(); playback?.stop(); };
 }, [canvas, progress, reduced, pour]);
 const engagement=useSpring(0,{stiffness:110,damping:24});
 const liquidResponse=useSpring(0,{stiffness:70,damping:18});
 useEffect(()=>{engagement.set(active && !reduced?1:0);liquidResponse.set(active && !reduced?1:0);},[active,reduced,engagement,liquidResponse]);
 const ceramic=kind==='matcha'?'#adc19b':kind==='latte'?'#d9b795':'#eee0ca';
 const liquid=kind==='matcha'?'#6f8d54':kind==='latte'?'#a56f48':'#8c5636';
 const profile=useMemo(()=>[
  new THREE.Vector2(.03,-.74),new THREE.Vector2(.55,-.74),new THREE.Vector2(.66,-.68),
  new THREE.Vector2(.78,-.47),new THREE.Vector2(.94,.05),new THREE.Vector2(1.02,.58),
  new THREE.Vector2(1.025,.73),new THREE.Vector2(.99,.77),new THREE.Vector2(.94,.74),
  new THREE.Vector2(.93,.57),new THREE.Vector2(.85,.08),new THREE.Vector2(.65,-.53),
  new THREE.Vector2(.52,-.61),new THREE.Vector2(.03,-.61)
 ],[]);
 const uniforms=useMemo(()=>({uTime:{value:0},uColor:{value:new THREE.Color(kind==='matcha'?'#78965f':kind==='latte'?'#d1a878':'#bd8a5e')},uMotion:{value:reduced?0:1}}),[kind,reduced]);
 useFrame((state,delta)=>{
  if(!group.current || reduced)return;
  const t=state.clock.elapsedTime, lift=engagement.get(), fluid=liquidResponse.get();
  if (progress && pitcher.current && stream.current && surface.current) {
    const p = pour.get();
    const smooth = THREE.MathUtils.smoothstep;
    const fill = smooth(p, .16, .74);
    const flow = smooth(p, .11, .23) * (1 - smooth(p, .67, .78));
    const level = -.29 * (1 - fill);
    surface.current.position.y = level;
    surface.current.rotation.z = .012 * Math.sin(p * 64) * (flow + (1-smooth(p,.78,1))*smooth(p,.74,.78));
    pitcher.current.rotation.z = -.1 - .9 * smooth(p,0,.18) + .9 * smooth(p,.75,1);
    const length = 1.48 - (.69 + level);
    stream.current.visible = flow > .001;
    stream.current.scale.set(flow, length, flow);
    stream.current.position.set(.13, 1.48-length/2, 0);
    if (splash.current) {
      splash.current.visible = flow > .02;
      splash.current.children.forEach((drop, index) => {
        const phase = (p * 7 + index * .31) % 1;
        const radius = phase * .19;
        drop.position.set(.13+Math.cos(index*2.4)*radius,.69+level+4*phase*(1-phase)*.11,Math.sin(index*2.4)*radius);
        drop.scale.setScalar(flow * Math.sin(phase*Math.PI));
      });
    }
  }
  // Motion springs the interaction value; R3F applies it without React renders.
  // Keep the cup completely settled at rest, and only lean toward the pointer while engaged.
  group.current.position.y=lift*(mobile?.035:.12);
  group.current.scale.setScalar(1+lift*.018);
  const pointerYaw = !mobile && lift > .01 ? state.pointer.x * .11 : 0;
  const pointerPitch = !mobile && lift > .01 ? -state.pointer.y * .045 : 0;
  group.current.rotation.y=THREE.MathUtils.damp(group.current.rotation.y,-.2+pointerYaw+lift*.045,5.5,delta);
  group.current.rotation.x=THREE.MathUtils.damp(group.current.rotation.x,.12+pointerPitch-lift*.025,5.5,delta);
  if(foam.current){foam.current.position.y=.69+Math.sin(t*2)*.006*fluid;foam.current.rotation.x=-Math.PI/2+Math.sin(t*1.8)*.018*fluid;foam.current.rotation.z=Math.sin(t*1.3)*.025*fluid;}
  if(material.current){material.current.uniforms.uTime.value=t;material.current.uniforms.uMotion.value=.15+fluid*.85;}
 });
 return <group ref={group} rotation={[.16,-.35,0]}>
  {progress && !reduced && <>
    <group ref={pitcher} position={[.13,1.48,0]}>
      <mesh position={[-.26,-.25,0]}><cylinderGeometry args={[.27,.20,.5,24,1,true]}/><meshStandardMaterial color="#bda997" roughness={.3} metalness={.32} side={THREE.DoubleSide}/></mesh>
      <mesh position={[-.26,-.04,0]}><cylinderGeometry args={[.25,.25,.015,24]}/><meshStandardMaterial color="#fff1d9"/></mesh>
      <mesh position={[-.52,-.23,0]} scale={[1,1.28,1]}><torusGeometry args={[.13,.027,8,24]}/><meshStandardMaterial color="#bda997"/></mesh>
    </group>
    <mesh ref={stream} visible={false}><cylinderGeometry args={[.032,.021,1,10]}/><meshStandardMaterial color="#fff2dc" roughness={.31}/></mesh>
    {!mobile && <group ref={splash}>{[0,1,2,3].map(i=><mesh key={i}><sphereGeometry args={[.023,8,6]}/><meshStandardMaterial color="#fff1db"/></mesh>)}</group>}
  </>}
  <mesh position={[0,-.83,0]} scale={[1,.085,1]} castShadow receiveShadow><sphereGeometry args={[1.48,mobile?32:64,16]}/><meshPhysicalMaterial color={ceramic} roughness={.19} metalness={.02} clearcoat={.72} clearcoatRoughness={.16}/></mesh>
  <mesh position={[0,-.75,0]} rotation={[-Math.PI/2,0,0]} castShadow><torusGeometry args={[1.32,.035,12,64]}/><meshPhysicalMaterial color={ceramic} roughness={.2} clearcoat={.68} clearcoatRoughness={.18}/></mesh>
  <mesh castShadow receiveShadow><latheGeometry args={[profile,mobile?32:80]}/><meshPhysicalMaterial color={ceramic} roughness={.19} metalness={.02} clearcoat={.78} clearcoatRoughness={.15} side={THREE.DoubleSide}/></mesh>
  <group ref={surface} key={String(reduced)}>
  <mesh position={[0,.635,0]} receiveShadow><cylinderGeometry args={[.86,.86,.06,mobile?32:64]}/><meshStandardMaterial color={liquid} roughness={.24} metalness={.02}/></mesh>
  <mesh position={[0,.687,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.91,.026,10,64]}/><meshPhysicalMaterial color={ceramic} roughness={.2} clearcoat={.7} clearcoatRoughness={.18}/></mesh>
  <mesh ref={foam} position={[0,.69,0]} rotation={[-Math.PI/2,0,0]}>
    <circleGeometry args={[.82,mobile?32:64]}/>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={`varying vec2 vUv; uniform float uTime; uniform float uMotion; void main(){vUv=uv; vec3 p=position; float r=length(position.xy); p.z += (sin(r*25.0-uTime*1.7)*.006+sin(position.x*11.0+uTime)*.003)*uMotion; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`} fragmentShader={`varying vec2 vUv; uniform float uTime; uniform vec3 uColor; uniform float uMotion; void main(){vec2 p=vUv-.5; float r=length(p); float wave=(sin(r*78.0-uTime*2.0)+sin(p.x*34.0+p.y*27.0-uTime*1.2))*.008*uMotion; float grain=sin(p.x*190.0+sin(p.y*130.0))*sin(p.y*170.0)*.012; float highlight=pow(max(0.0,1.0-r*2.1),5.0)*.12; float tone=wave+grain+highlight; float art=0.0; ${kind==='latte' ? 'vec2 h=p*2.65; float q=h.x*h.x+h.y*h.y-0.30; float heart=q*q*q-h.x*h.x*h.y*h.y*h.y; float crema=1.0-smoothstep(-0.004,0.004,heart); float swirl=1.0-smoothstep(.018,.035,abs(length(p-vec2(0.0,-.08))-.16)); art=max(crema*.88,swirl*.38); art*=.92+.08*sin(uTime*1.4)*uMotion;' : kind==='cappuccino' ? 'float crema=1.0-smoothstep(.12,.22,abs(sin(p.x*22.0+p.y*9.0))); art=crema*.28;' : 'tone+=sin(p.x*38.0+p.y*17.0)*.018+sin(p.y*61.0-p.x*23.0)*.012;' } float edge=smoothstep(.49,.455,r); vec3 coffee=uColor+vec3(tone*.8,tone*.62,tone*.4); vec3 milk=vec3(.98,.91,.79); vec3 col=mix(coffee,milk,art); gl_FragColor=vec4(col,edge);}`}/>
  </mesh>
  <mesh position={[0,.698,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.73,.78,48]}/><meshStandardMaterial color="#f6e8d4"/></mesh>
  {kind==='cappuccino' && [0,1,2].map((n)=><mesh key={n} position={[0,.704,.3-n*.23]} rotation={[-Math.PI/2,0,0]} scale={[1,.65,1]}><circleGeometry args={[.23-n*.035,24]}/><meshStandardMaterial color="#f5e6d1"/></mesh>)}
  </group>
  <mesh position={[1.02,.02,0]} rotation={[0,0,-Math.PI/2]} scale={[1,.85,1]} castShadow><torusGeometry args={[.46,.105,mobile?12:24,48,Math.PI]}/><meshPhysicalMaterial color={ceramic} roughness={.19} metalness={.02} clearcoat={.74} clearcoatRoughness={.16}/></mesh>
  {!mobile && !reduced && <Particles kind={kind} active={active} reduced={reduced} progress={progress}/>}
 </group>
}
 export default function Scene({kind='cappuccino', active=false, hero=false, progress}: {kind?:Drink;active?:boolean;hero?:boolean;progress?:MotionValue<number>}) { const systemReduced=useReducedMotion(); const paused=useContext(MotionPaused); const preview=useContext(MotionPreview); const reduced=(!!systemReduced && !preview) || paused; const [settling,setSettling]=useState(false); useEffect(()=>{setSettling(true); const timer=setTimeout(()=>setSettling(false),1000); return ()=>clearTimeout(timer);},[active]); const [mobile,setMobile]=useState(false); useEffect(()=>{const q=window.matchMedia('(max-width: 800px)'); const update=()=>setMobile(q.matches); update(); q.addEventListener('change',update); return ()=>q.removeEventListener('change',update);},[]); return <Canvas shadows dpr={[1,mobile?1:1.5]} frameloop={reduced || (!hero && !active && !settling)?'demand':'always'} camera={{position:[0,3.8,6.6],fov:35}} gl={{alpha:true,antialias:!mobile}} aria-hidden="true"><ambientLight intensity={1.25}/><directionalLight castShadow position={[3,7,5]} intensity={3.2} color="#fff1dc" shadow-mapSize={[1024,1024]}/><pointLight position={[-3,2,2]} intensity={1.4} distance={8} color={kind==='matcha'?'#c9e5a8':'#ffd5a1'}/><pointLight position={[2,1,-2]} intensity={.8} distance={7} color="#fff8ed"/><Suspense fallback={null}><Cup kind={kind} active={active} reduced={reduced} mobile={mobile} progress={progress}/></Suspense>{!mobile && <ContactShadows position={[0,-1.02,0]} opacity={.32} scale={3.4} blur={2.8} far={2.2} color="#281810"/>}{hero && <ambientLight intensity={.4}/>}</Canvas> }
