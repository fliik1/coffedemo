import { useContext, useEffect, useRef } from 'react';
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { MotionPaused } from './motion-context';
import './latte-art.css';

const heart = 'M150 199 C138 188 92 161 92 133 C92 104 129 99 150 126 C171 99 208 104 208 133 C208 161 162 188 150 199 Z';
const swirls = [
  'M150 180 C108 168 103 146 117 137 C130 130 145 142 150 150 C155 142 170 130 183 137 C197 146 192 168 150 180',
  'M150 168 C123 160 119 146 128 142 C138 139 147 148 150 153 C153 148 162 139 172 142 C181 146 177 160 150 168',
  'M150 158 C139 151 140 146 150 153 C160 146 161 151 150 158',
];

export default function LatteArt() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: .55 });
  const reduced = useReducedMotion();
  const paused = useContext(MotionPaused);
  const still = !!reduced || paused;
  const progress = useMotionValue(0);
  const coffee = useTransform(progress, [0, .12], [0, 1]);
  const stream = useTransform(progress, [0, .14, .2, .66, .74, 1], [0, 0, 1, 1, 0, 0]);
  const draw = useTransform(progress, [.22, .58], [0, 1]);
  const swirlOpacity = useTransform(progress, [0, .2, .3, .6, .78, 1], [0, 0, 1, 1, .2, .2]);
  const heartOpacity = useTransform(progress, [.46, .74], [0, 1]);
  const heartScale = useTransform(progress, [.4, .72, .82, .9, 1], [.64, 1, 1.015, .995, 1]);
  const settle = useTransform(progress, [.72, .8, .88, .94, 1], [0, 1.2, -.8, .3, 0]);

  useEffect(() => {
    if (still) { progress.set(1); return; }
    if (!inView) return;
    progress.set(0);
    const playback = animate(progress, 1, { duration: 6, ease: 'linear' });
    return () => playback.stop();
  }, [inView, still, progress]);

  return <div ref={ref} className="latte-art" role="img" aria-label="Молоко вливается в кофе и образует сердечко">
    <div className="latte-art-saucer" aria-hidden="true"/>
    <div className="latte-art-handle" aria-hidden="true"/>
    <div className="latte-art-cup" aria-hidden="true">
      <motion.div className="latte-art-coffee" style={{ opacity: still ? 1 : coffee }}>
        <svg viewBox="0 0 300 300" focusable="false">
          <motion.g style={{ rotate: still ? 0 : settle, scale: still ? 1 : heartScale, transformOrigin: '50% 50%' }}>
            <motion.path d={heart} fill="#fbefdb" style={{ opacity: still ? 1 : heartOpacity }}/>
            {swirls.map((path, index) => <motion.path key={path} d={path} fill="none"
              stroke={index === 0 ? '#e2b282' : '#f7e6cb'} strokeWidth={7-index*2}
              strokeLinecap="round" strokeLinejoin="round"
              pathLength={still ? 1 : undefined}
              style={{ pathLength: still ? undefined : draw, opacity: still ? .2 : swirlOpacity }}/>)}
          </motion.g>
        </svg>
      </motion.div>
    </div>
    {!still && <svg className="latte-art-pour" viewBox="0 0 360 360" aria-hidden="true" focusable="false">
      <motion.path d="M183 4 C181 53 179 100 180 170" fill="none" stroke="#fff4e2"
        strokeWidth="5" strokeLinecap="round" style={{pathLength:stream,opacity:stream}}/>
      <motion.ellipse cx="180" cy="170" rx="8" ry="5" fill="#fff4e2" style={{opacity:stream,scale:stream}}/>
    </svg>}
  </div>;
}
