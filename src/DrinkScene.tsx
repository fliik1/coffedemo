import { Suspense, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { animate, useMotionValue, useReducedMotion, useSpring, type MotionValue } from 'motion/react';
import * as THREE from 'three';
import { liquidFragment, liquidVertex } from './drink-shaders';
import { MotionPaused, MotionPreview } from './motion-context';
type Drink = 'cappuccino' | 'latte' | 'matcha';
const gesture = {
 cappuccino: { lift: .13, yaw: .025, steam: 4.2 },
 latte: { lift: .045, yaw: .14, steam: 7.5 },
 matcha: { lift: .025, yaw: .018, steam: 4 }
};
function Cup({kind='cappuccino', active=false, reduced=false, mobile=false, progress}: {kind?:Drink; active?:boolean; reduced?:boolean; mobile?:boolean; progress?:MotionValue<number>}) {
 const stream=useRef<THREE.Mesh>(null!); const group=useRef<THREE.Group>(null!); const foam=useRef<THREE.Mesh>(null!); const material=useRef<THREE.ShaderMaterial>(null!);
 const pitcher = useRef<THREE.Group>(null!);
 const surface = useRef<THREE.Group>(null!);
 const splash = useRef<THREE.Group>(null!);
 const steam = useRef<THREE.Group>(null!);
 const hasPour = !!progress || kind === 'latte';
 const pour = useMotionValue(reduced ? 1 : 0);
 const canvas = useThree(state => state.gl.domElement);
 const invalidate = useThree(state => state.invalidate);
 const idleMotion = useMotionValue(0);
 const steamMotion = useMotionValue(0);
 const response = gesture[kind];
 const replay = useRef<() => void>(() => {});

 useEffect(() => {
  if (reduced || (!progress && !active)) return;
  let playback: ReturnType<typeof animate>[] = [];
  let unsubscribe: (()=>void)[] = [];
  const stop = () => {
   playback.forEach(animation => animation.stop()); playback=[];
   unsubscribe.forEach(remove => remove()); unsubscribe=[];
  };
  const observer = new IntersectionObserver(([entry]) => {
   if (entry.isIntersecting && playback.length === 0) {
    idleMotion.set(0); steamMotion.set(0);
    unsubscribe=[idleMotion.on('change',()=>invalidate()),steamMotion.on('change',()=>invalidate())];
    playback=[
     animate(idleMotion,1,{duration:10,ease:'linear'}),
     animate(steamMotion,1,{duration:response.steam,ease:'linear'})
    ];
   } else if (!entry.isIntersecting) stop();
  },{threshold:.12});
  observer.observe(canvas);
  return () => { observer.disconnect(); stop(); };
 },[canvas,reduced,active,progress,response,idleMotion,steamMotion,invalidate]);
 useEffect(() => {
   if (!hasPour || reduced) { pour.set(1); invalidate(); return; }
   // Restart the pour on an intentional card interaction so the current
   // liquid sequence is visible instead of leaving the card in its settled state.
   // The hero scene remains a one-shot sequence because it has no active state.
   pour.set(0);
   const remove= pour.on('change',()=>invalidate());
   let playback: ReturnType<typeof animate> | undefined;
   replay.current = () => {
     playback?.stop();
     pour.set(0);
     playback = animate(pour, 1, { duration: 5.2, ease: 'linear' });
   };
   const observer = new IntersectionObserver(([entry]) => {
     if (!entry.isIntersecting) { playback?.pause(); return; }
     if(playback) playback.play();
     else playback = animate(pour, 1, { duration: 6.8, ease: 'linear' });
   }, { threshold: .2 });
   observer.observe(canvas);
   return () => { replay.current = () => {}; observer.disconnect(); playback?.stop(); remove(); };
 }, [canvas, hasPour, reduced, pour, invalidate]);
 useEffect(() => {
   if (active && !reduced && kind === 'latte') replay.current();
 }, [active, reduced, kind]);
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
 const uniforms=useMemo(()=>({uTime:{value:0},uPour:{value:reduced || !hasPour ? 1 : 0},uSequence:{value:hasPour ? 1 : 0},uColor:{value:new THREE.Color(kind==='matcha'?'#78965f':kind==='latte'?'#d1a878':'#bd8a5e')},uMotion:{value:reduced?0:1},uDetail:{value:mobile?.72:1}}),[kind,reduced,hasPour,mobile]);
 useFrame((state,delta)=>{
  if(!group.current)return;
  const t=reduced?0:state.clock.elapsedTime;
  const lift=reduced?0:engagement.get(), fluid=reduced?0:liquidResponse.get();
  if (hasPour && !reduced && pitcher.current && stream.current && surface.current) {
    const p = pour.get();
    const smooth = THREE.MathUtils.smoothstep;
    const fill = smooth(p, .16, .74);
    const flow = smooth(p, .11, .23) * (1 - smooth(p, .67, .78));
    const level = -.09 * (1 - fill);
    surface.current.position.y = level;
    surface.current.rotation.z = .012 * Math.sin(p * 64) * (flow + (1-smooth(p,.78,1))*smooth(p,.74,.78));
    pitcher.current.visible=p>.025 && p<.98;
    pitcher.current.scale.setScalar(smooth(p,0,.1)*(1-smooth(p,.86,.98)));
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
  group.current.position.y=lift*response.lift;
  group.current.scale.setScalar(1+lift*.018);
  const pointerYaw = !mobile && lift > .01 ? state.pointer.x * response.yaw : 0;
  const pointerPitch = !mobile && lift > .01 ? -state.pointer.y * .045 : 0;
  group.current.rotation.y=THREE.MathUtils.damp(group.current.rotation.y,-.2+pointerYaw+lift*.045,5.5,delta);
  group.current.rotation.x=THREE.MathUtils.damp(group.current.rotation.x,.12+pointerPitch-lift*.025,5.5,delta);
  if(foam.current){foam.current.position.y=.69+Math.sin(t*2)*.006*fluid;foam.current.rotation.x=-Math.PI/2+Math.sin(t*1.8)*.018*fluid;foam.current.rotation.z=Math.sin(t*1.3)*.025*fluid;}
  if(material.current){material.current.uniforms.uTime.value=t;material.current.uniforms.uMotion.value=fluid;material.current.uniforms.uPour.value=reduced?1:pour.get();}
  if(reduced && surface.current){surface.current.position.y=0;surface.current.rotation.z=0;}
  if(steam.current && !reduced){
   const phase=steamMotion.get();
   steam.current.children.forEach((wisp,index)=>{
    const mesh=wisp as THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;
    mesh.quaternion.copy(group.current.quaternion).invert().multiply(state.camera.quaternion);
    mesh.material.uniforms.uPhase.value=phase*2+index*.31;
    mesh.material.uniforms.uOpacity.value=Math.sin(phase*Math.PI)*.32*(progress ? 1 : lift);
   });
  }
 });
 return <group ref={group} rotation={[.16,-.35,0]}>
  {hasPour && !reduced && <>
    <group ref={pitcher} position={[.13,1.48,0]} visible={false}>
      <mesh position={[-.065,-.015,0]} rotation={[0,0,-Math.PI/2]}><coneGeometry args={[.065,.16,16]}/><meshStandardMaterial color="#bda997" roughness={.3} metalness={.32}/></mesh>
      <mesh position={[-.26,-.25,0]}><cylinderGeometry args={[.27,.20,.5,24,1,true]}/><meshStandardMaterial color="#bda997" roughness={.3} metalness={.32} side={THREE.DoubleSide}/></mesh>
      <mesh position={[-.26,-.04,0]}><cylinderGeometry args={[.25,.25,.015,24]}/><meshStandardMaterial color="#fff1d9"/></mesh>
      <mesh position={[-.52,-.23,0]} scale={[1,1.28,1]}><torusGeometry args={[.13,.027,8,24]}/><meshStandardMaterial color="#bda997"/></mesh>
    </group>
    <mesh ref={stream} visible={false}><cylinderGeometry args={[.032,.021,1,10]}/><meshStandardMaterial color="#fff2dc" roughness={.31}/></mesh>
    {!mobile && <group ref={splash}>{[0,1,2,3].map(i=><mesh key={i}><sphereGeometry args={[.023,8,6]}/><meshStandardMaterial color="#fff1db"/></mesh>)}</group>}
  </>}
  <mesh position={[0,-.83,0]} scale={[1,.085,1]} castShadow receiveShadow><sphereGeometry args={[1.48,mobile?48:64,16]}/><meshPhysicalMaterial color={ceramic} roughness={.34} metalness={0} clearcoat={.24} clearcoatRoughness={.32}/></mesh>
  <mesh position={[0,-.75,0]} rotation={[-Math.PI/2,0,0]} castShadow><torusGeometry args={[1.32,.035,12,64]}/><meshPhysicalMaterial color={ceramic} roughness={.2} clearcoat={.68} clearcoatRoughness={.18}/></mesh>
  <mesh castShadow receiveShadow><latheGeometry args={[profile,mobile?64:96]}/><meshPhysicalMaterial color={ceramic} roughness={.32} metalness={0} clearcoat={.28} clearcoatRoughness={.3} side={THREE.DoubleSide}/></mesh>
  <group ref={surface} key={String(reduced)}>
  <mesh position={[0,.635,0]} receiveShadow><cylinderGeometry args={[.86,.86,.06,mobile?48:64]}/><meshStandardMaterial color={liquid} roughness={.3} metalness={0}/></mesh>
  <mesh position={[0,.687,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.91,.026,10,64]}/><meshPhysicalMaterial color={ceramic} roughness={.2} clearcoat={.7} clearcoatRoughness={.18}/></mesh>
  <mesh ref={foam} position={[0,.69,0]} rotation={[-Math.PI/2,0,0]}>
    <circleGeometry args={[.82,mobile?48:64]}/>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={liquidVertex} fragmentShader={liquidFragment(kind)}/>
  </mesh>


  </group>
  <mesh position={[1.02,.02,0]} rotation={[0,0,-Math.PI/2]} scale={[1,.85,1]} castShadow><torusGeometry args={[.46,.105,mobile?12:24,48,Math.PI]}/><meshPhysicalMaterial color={ceramic} roughness={.27} metalness={0} clearcoat={.38} clearcoatRoughness={.24}/></mesh>
  {!reduced && kind !== 'matcha' && <group ref={steam}>
   {Array.from({length:mobile?2:3},(_,index)=><mesh key={index} position={[(index-1)*.22,1.18,.08]}>
    <planeGeometry args={[.55,1.05]}/>
    <shaderMaterial transparent depthWrite={false} uniforms={{uPhase:{value:0},uOpacity:{value:0}}}
     vertexShader={liquidVertex}
     fragmentShader={`varying vec2 vUv; uniform float uPhase; uniform float uOpacity;
      void main(){float y=vUv.y; float center=.5+sin(y*7.0-uPhase*4.0)*(.035+y*.12);
      float width=.045+y*.12; float plume=exp(-pow((vUv.x-center)/width,2.0)*2.0);
      float veil=.65+.35*sin(y*13.0-uPhase*6.0);
      float fade=smoothstep(0.0,.13,y)*(1.0-smoothstep(.35,1.0,y));
      gl_FragColor=vec4(.96,.91,.83,plume*veil*fade*uOpacity);}`}/>
   </mesh>)}
  </group>}

 </group>
}
export default function Scene({kind='cappuccino', active=false, hero=false, progress}: {kind?:Drink;active?:boolean;hero?:boolean;progress?:MotionValue<number>}) {
 const systemReduced=useReducedMotion(); const paused=useContext(MotionPaused); const preview=useContext(MotionPreview);
 const reduced=(!!systemReduced && !preview) || paused;
 const [settling,setSettling]=useState(false);
 useEffect(()=>{setSettling(true); const timer=setTimeout(()=>setSettling(false),1000); return ()=>clearTimeout(timer);},[active]);
 const [mobile,setMobile]=useState(false);
 useEffect(()=>{const q=window.matchMedia('(max-width: 800px)'); const update=()=>setMobile(q.matches); update(); q.addEventListener('change',update); return ()=>q.removeEventListener('change',update);},[]);
 return <Canvas shadows="soft" dpr={mobile?[1.35,1.8]:[1,1.6]}
  frameloop={reduced || (!active && !settling)?'demand':'always'}
  camera={{position:[0,3.8,6.6],fov:35}} gl={{alpha:true,antialias:true}} aria-hidden="true">
  <ambientLight intensity={.55}/>
  <hemisphereLight args={['#fff4e5','#695143',.6]}/>
  <directionalLight castShadow position={[3,7,5]} intensity={2.25} color="#fff1dc"
   shadow-mapSize={[mobile?512:1024,mobile?512:1024]} shadow-bias={-.0002} shadow-normalBias={.02}/>
  <pointLight position={[-3,2,2]} intensity={.75} distance={8} color={kind==='matcha'?'#c9e5a8':'#ffd5a1'}/>
  <pointLight position={[2,1,-2]} intensity={.5} distance={7} color="#fff8ed"/>
  <Suspense fallback={null}><Cup kind={kind} active={active} reduced={reduced} mobile={mobile} progress={progress}/></Suspense>
  {mobile ? <mesh position={[0,-1.015,0]} rotation={[-Math.PI/2,0,0]}>
    <circleGeometry args={[1.42,48]}/>
    <shaderMaterial transparent depthWrite={false} vertexShader={liquidVertex}
     fragmentShader={`varying vec2 vUv; void main(){vec2 p=(vUv-.5)*2.0; float a=(1.0-smoothstep(.35,1.0,length(p)))*.23; gl_FragColor=vec4(.11,.055,.03,a);}`}/>
   </mesh> : <ContactShadows position={[0,-1.02,0]} opacity={.32} scale={3.4} blur={2.8} far={2.2} color="#281810"/>}
  {hero && <ambientLight intensity={.2}/>}
 </Canvas>;
}
