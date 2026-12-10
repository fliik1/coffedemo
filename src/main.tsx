import { Suspense, lazy, useContext, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import { AnimatePresence, motion, MotionConfig, useReducedMotion, useScroll } from 'motion/react';
import { ArrowDown, ArrowLeft, ArrowUpRight, Menu, X } from 'lucide-react';

import './style.css';
import LatteArt from './LatteArt';
import { motionTheme } from './motion-theme';

import { MotionPaused, MotionPreview } from './motion-context';
const Scene = lazy(()=>import('./DrinkScene'));

function MotionRoot(){const [paused,setPaused]=useState(false); const [preview,setPreview]=useState(false); return <MotionPaused.Provider value={paused}><MotionPreview.Provider value={preview}><MotionConfig reducedMotion={paused?'always':preview?'never':'user'}><a className="skip-link" href="#top">К содержимому</a><Suspense fallback={<div className="loading-scene">Готовим кофе…</div>}><App/></Suspense><button className="motion-toggle" aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?'Включить движение':'Остановить движение'}</button><button className="motion-preview" aria-pressed={preview} onClick={()=>setPreview(!preview)}>{preview?'Предпросмотр включён':'Показать анимацию'}</button></MotionConfig></MotionPreview.Provider></MotionPaused.Provider>;}

type Drink = 'cappuccino' | 'latte' | 'matcha';
function PerWordCrossfade({text, className=''}:{text:string;className?:string}) {
 const systemReduced=useReducedMotion(); const paused=useContext(MotionPaused); const preview=useContext(MotionPreview); const reduced=(!!systemReduced && !preview) || paused; const [mounted,setMounted]=useState(false);
 useEffect(()=>setMounted(true),[]);
 if(!mounted || reduced) return <span className={`pw-stage ${className}`}><span className="pw-static">{text}</span></span>;
 return <span className={`pw-stage ${className}`}><span className="pw-fallback">{text}</span><motion.span key={text} aria-hidden="true" initial="hidden" whileInView="visible" viewport={{once:true,amount:.4}} variants={{visible:{transition:{staggerChildren:Math.min(motionTheme.wordStagger,.4/Math.max(1,text.split(' ').length-1))}}}}>{text.split(' ').map((word,i)=><motion.span className="pw-word" key={i} variants={{hidden:{opacity:0,y:18,filter:'blur(6px)'},visible:{opacity:1,y:0,filter:'blur(0px)',transition:{type:'spring',bounce:0,duration:motionTheme.slow}}}}>{word}{' '}</motion.span>)}</motion.span></span>;
}
function SwipeButton({firstText,secondText,href,className=''}:{firstText:string;secondText:string;href:string;className?:string}){const systemReduced=useReducedMotion(); const paused=useContext(MotionPaused); const preview=useContext(MotionPreview); const reduced=(!!systemReduced && !preview) || paused;return <motion.a initial="rest" whileHover="hover" whileFocus="hover" whileTap={{scale:reduced?1:.97}} href={href} aria-label={firstText} className={`swipe ${className}`}><motion.span className="swipe-first" variants={{rest:{y:'0%'},hover:{y:reduced?'0%':'-100%',opacity:reduced?0:1}}} transition={motionTheme.swipeSpring}>{firstText}</motion.span><motion.span className="swipe-second" aria-hidden="true" variants={{rest:{y:reduced?'0%':'100%',opacity:reduced?0:1},hover:{y:'0%',opacity:1}}} transition={motionTheme.swipeSpring}>{secondText}</motion.span></motion.a>}
function useStill() {
  const preference = useReducedMotion();
  const paused = useContext(MotionPaused);
  const preview = useContext(MotionPreview);
  return paused || (!!preference && !preview);
}

function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const still = useStill();
  if (still) return <div className={className}>{children}</div>;
  return <motion.div className={className} initial="hidden" whileInView="visible"
    viewport={{ once: true, amount: .12 }} variants={{ hidden: motionTheme.reveal.hidden,
      visible: { opacity: 1, transform: 'translateY(0px)', transition: { ...motionTheme.reveal.visible.transition, delay } } }}>
    {children}
  </motion.div>;
}
const drinks:{id:Drink;name:string;desc:string;num:string}[]=[{id:'cappuccino',name:'Капучино',desc:'Эспрессо, молоко и нежная пенка',num:'01'},{id:'latte',name:'Латте',desc:'Мягкий кофе с молочным характером',num:'02'},{id:'matcha',name:'Матча латте',desc:'Зелёный чай и молоко на выбор',num:'03'}];
function DrinkCard({drink, index}: {drink: typeof drinks[number]; index: number}) {
  const preference = useReducedMotion();
  const paused = useContext(MotionPaused);
  const preview = useContext(MotionPreview);
  const still = (!!preference && !preview) || paused;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const engaged = hovered || focused;
  const active = !still && engaged;
  const transition = { type: 'spring' as const, stiffness: 230, damping: 28 };
  return <Reveal delay={index * .055}>
    <motion.article className={'drink drink-' + drink.id} initial={false}
      animate={{ y: active ? -5 : 0, scale: active ? 1.012 : 1,
        boxShadow: active ? (drink.id === 'matcha'
          ? '0 0 0 1px rgba(232,190,126,.38), 0 0 26px rgba(198,139,89,.3), 0 16px 34px rgba(20,12,8,.28), inset 0 0 24px rgba(255,230,195,.12)'
          : '0 0 0 1px rgba(255,220,180,.34), 0 0 28px rgba(198,139,89,.38), 0 16px 34px rgba(20,12,8,.3), inset 0 0 26px rgba(255,226,190,.13)')
          : '0 0 0 0 rgba(198,139,89,0), 0 0 0 rgba(198,139,89,0), 0 0 0 rgba(20,12,8,0), inset 0 0 0 rgba(255,226,190,0)' }}
      transition={{...transition, boxShadow: { duration: still ? 0 : .38, ease: motionTheme.ease }}}
      onHoverStart={()=>setHovered(true)} onHoverEnd={()=>setHovered(false)}
      onFocus={e=>setFocused(e.target.matches(':focus-visible'))}
      onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);}}>
      <motion.div className="drink-light" aria-hidden="true"
        initial={false} animate={{ opacity: active ? 1 : 0, scale: active ? 1 : .96 }}
        transition={{ duration: still ? 0 : .38, ease: motionTheme.ease }}/>
      <div className="drink-top"><span>{drink.num} / НАПИТКИ</span>
        <motion.a className="drink-order" href="#visit" aria-label={'За ' + drink.name + ' в кофейню'}
          animate={{backgroundColor: engaged ? '#e8d8c3' : '#00000000', color: engaged ? '#2e211a' : '#f7f1e8'}}
          whileTap={{scale: still ? 1 : .96, transition:{duration:still?0:.12}}}
          transition={{duration: still ? 0 : .18}}>В кофейню <ArrowUpRight size={16}/></motion.a>
      </div>
      <div className="drink-scene">
        <Suspense fallback={<span className="loading-scene">Готовим напиток…</span>}><Scene kind={drink.id} active={active}/></Suspense>
      </div>
      <div className="drink-info"><motion.h3 animate={{y:active?-2:0}} transition={transition}>{drink.name}</motion.h3><p>{drink.desc}</p></div>
    </motion.article>
  </Reveal>;
}

function App(){const still=useStill();const [menu,setMenu]=useState(false);const {scrollYProgress}=useScroll(); return <><motion.div className="progress" style={{scaleX:scrollYProgress}}/><header className="header"><a className="logo" href="#top" aria-label="Тихий — на главную">тихий<span>●</span></a><nav className="nav desktop-nav" aria-label="Основная навигация"><a href="#menu">Меню</a><a href="#about">О нас</a><a href="#visit">Где мы</a></nav><AnimatePresence initial={false}>{menu&&<motion.nav className="nav open" aria-label="Основная навигация" initial={{opacity:0,transform:'translateY(-8px)'}} animate={{opacity:1,transform:'translateY(0px)'}} exit={{opacity:0,transform:'translateY(-8px)'}} transition={{duration:still?0:.18,ease:[.23,1,.32,1]}}><a href="#menu" onClick={()=>setMenu(false)}>Меню</a><a href="#about" onClick={()=>setMenu(false)}>О нас</a><a href="#visit" onClick={()=>setMenu(false)}>Где мы</a></motion.nav>}</AnimatePresence><a href="#visit" className="header-link">Заглянуть в гости <ArrowUpRight size={16}/></a><button className="menu-toggle" onClick={()=>setMenu(!menu)} aria-label={menu?'Закрыть меню':'Открыть меню'} aria-expanded={menu}>{menu?<X/>:<Menu/>}</button></header>
<main id="top"><section className="hero"><a className="portfolio-return" href="http://portfolio.nekitlqu.beget.tech/"><ArrowLeft size={17}/><span>Вернуться в портфолио</span></a><div className="hero-copy"><div className="eyebrow"><span className="small-dot"/> КОФЕЙНЯ ДЛЯ СВОИХ</div><h1><PerWordCrossfade text="Кофе в своём"/><br/><span className="accent"><PerWordCrossfade text="темпе."/></span></h1><p>Место, где можно выдохнуть, замедлиться и просто побыть. А хороший кофе мы уже готовим.</p><div className="hero-actions"><SwipeButton href="#menu" firstText="Посмотреть меню" secondText="Выбрать напиток"/><a className="text-link" href="#about">Узнать о нас <ArrowUpRight size={17}/></a></div></div><Reveal className="hero-visual"><div className="hero-disc"/><div className="hero-ring ring-one"/><div className="hero-ring ring-two"/><motion.div className="scene hero-scene" initial={still?{opacity:1,y:0,scale:1}:{opacity:0,y:16,scale:.985}} animate={{opacity:1,y:0,scale:1}} transition={{duration:still?0:.85,delay:still?0:.12,ease:motionTheme.ease}}><Suspense fallback={<span className="loading-scene">Готовим кофе…</span>}><Scene hero progress={scrollYProgress}/></Suspense></motion.div><div className="visual-note"><span>ПАУЗА СО ВКУСОМ</span><strong>здесь и сейчас</strong></div><div className="side-label">ТИХИЙ / COFFEE & COMPANY</div></Reveal><div className="hero-bottom"><span>ХОРОШИЙ ДЕНЬ НАЧИНАЕТСЯ ЗДЕСЬ</span><a href="#menu" aria-label="Перейти к меню"><ArrowDown size={18}/></a><span>ЛИСТАЙТЕ НИЖЕ</span></div></section>
<section className="menu-section" id="menu"><div className="section-head"><div><div className="eyebrow light">НАШЕ МЕНЮ</div><h2><PerWordCrossfade text="Любимое в чашке."/></h2></div><p>Знакомые вкусы, к которым хочется возвращаться. Выбирайте то, что подходит вашему настроению.</p></div><div className="drinks">{drinks.map((drink,index)=><DrinkCard key={drink.id} drink={drink} index={index}/>)}</div><div className="menu-foot"><span>КОФЕ, МАТЧА И НЕМНОГО ТИШИНЫ</span><a href="#visit">ВСТРЕТИМСЯ В КОФЕЙНЕ <ArrowUpRight size={15}/></a></div></section>
<section className="about" id="about"><Reveal className="about-visual"><div className="about-sun">тихий<span>●</span></div><LatteArt/><div className="about-stamp">КОФЕ • ЛЮДИ • МОМЕНТЫ</div></Reveal><Reveal className="about-copy"><div className="eyebrow">НЕМНОГО О НАС</div><h2><PerWordCrossfade text="У каждого дня есть свой ритм."/></h2><p>Мы любим кофе за то, что он собирает людей вместе. За разговоры без спешки, короткие встречи и длинные паузы.</p><p>Тихий — место, в котором можно найти время для себя и тех, кто рядом.</p><SwipeButton href="#visit" firstText="Найти нас" secondText="До встречи" className="dark-button"/></Reveal></section>
<section className="visit" id="visit"><div><div className="eyebrow light">ЗАХОДИТЕ В ГОСТИ</div><h2><PerWordCrossfade text="Увидимся за кофе."/></h2><p>Приходите за любимым напитком и оставайтесь ещё на минутку.</p><a className="visit-mail" href="mailto:hello@tihiy.example">hello@tihiy.example <ArrowUpRight size={21}/></a></div><div className="visit-mark">т<span>●</span></div></section></main><footer><a className="logo" href="#top">тихий<span>●</span></a><span>КОФЕ В СВОЁМ ТЕМПЕ</span><span>КОНЦЕПТ КОФЕЙНИ · 2026</span><a href="#top">НАВЕРХ ↑</a></footer></>}

createRoot(document.getElementById('root')!).render(<MotionRoot/>);


