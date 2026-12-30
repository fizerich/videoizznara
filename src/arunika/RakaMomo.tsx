import '@fontsource/bangers/latin-400.css';
import '@fontsource/inter/latin-700.css';
import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame} from 'remotion';
import {CAMERA, DUR_A, FPS_A, PANELS, PH, PW} from './timeline';

const INK = '#1b1210';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const camera = (t: number) => {
  let i = CAMERA.findIndex((k) => k.t > t) - 1;
  if (i < 0) i = CAMERA.length - 2;
  const a = CAMERA[i];
  const b = CAMERA[i + 1];
  const e = Easing.inOut(b.t - a.t < 1 ? Easing.cubic : Easing.sin)(Math.min(1, (t - a.t) / (b.t - a.t)));
  const m = (u: number, v: number) => u + (v - u) * e;
  return {
    x: m(PANELS[a.p].x + a.x, PANELS[b.p].x + b.x),
    y: m(PANELS[a.p].y + a.y, PANELS[b.p].y + b.y),
    w: m(a.w, b.w),
  };
};

const show = (t: number, a: number, b: number) =>
  t < a || t > b ? null : {
    pop: spring({frame: (t - a) * FPS_A, fps: FPS_A, config: {damping: 11, stiffness: 190, mass: 0.6}}),
    op: interpolate(t, [a, a + 0.08, b - 0.15, b], [0, 1, 1, 0], clamp),
  };

const Narration: React.FC<{t: number; a: number; b: number; text: string; at: number[]}> = ({t, a, b, text, at}) => {
  const s = show(t, a, b);
  if (!s) return null;
  const words = text.split(' ');
  return (
    <div style={{position: 'absolute', bottom: 64, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: s.op}}>
      <div style={{maxWidth: 1240, background: '#fff3d6', border: `6px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, padding: '20px 40px', fontFamily: 'Inter', fontWeight: 700, fontSize: 44, lineHeight: 1.3, color: INK, textAlign: 'center'}}>
        {words.map((w, i) => <span key={i} style={{opacity: t >= at[i] ? 1 : 0.22}}>{w} </span>)}
      </div>
    </div>
  );
};

const Bubble: React.FC<{t: number; a: number; b: number; x: number; y: number; w: number; h: number; tail: [number, number]; spiky?: boolean; lines: string[]}> = ({t, a, b, x, y, w, h, tail, spiky, lines}) => {
  const s = show(t, a, b);
  if (!s) return null;
  const n = spiky ? 36 : 72;
  const pts = Array.from({length: n}, (_, i) => {
    const th = (i / n) * Math.PI * 2;
    const r = spiky && i % 2 ? 1.17 : 1;
    return `${Math.cos(th) * (w / 2) * r},${Math.sin(th) * (h / 2) * r}`;
  }).join(' ');
  const len = Math.hypot(tail[0], tail[1]);
  const nx = (-tail[1] / len) * 34;
  const ny = (tail[0] / len) * 34;
  const tri = `${nx},${ny} ${tail[0]},${tail[1]} ${-nx},${-ny}`;
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: s.op}}>
      <g transform={`translate(${x} ${y}) scale(${s.pop})`} strokeLinejoin="round">
        <polygon points={tri} fill={INK} stroke={INK} strokeWidth={14} />
        <polygon points={pts} fill="#fff" stroke={INK} strokeWidth={7} />
        <polygon points={tri} fill="#fff" />
        {lines.map((l, i) => (
          <text key={i} y={(i - (lines.length - 1) / 2) * 82 + 27} textAnchor="middle" fontFamily="Bangers" fontSize={80} letterSpacing={2} fill={INK}>{l}</text>
        ))}
      </g>
    </svg>
  );
};

const Sfx: React.FC<{t: number; a: number; d?: number; x: number; y: number; rot?: number; size?: number; color?: string; children: string}> = ({t, a, d = 0.9, x, y, rot = -8, size = 110, color = '#ffd23f', children}) => {
  const s = show(t, a, a + d);
  if (!s) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, whiteSpace: 'nowrap', transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s.pop})`, opacity: s.op, fontFamily: 'Bangers', fontSize: size, letterSpacing: 4, color, WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill'}}>
      {children}
    </div>
  );
};

/** Habuk halus dalam cahaya matahari. */
const Dust: React.FC<{t: number}> = ({t}) => (
  <>
    {Array.from({length: 26}, (_, i) => {
      const r = (k: string) => random(`${k}${i}`);
      const y = (((r('y') * 1100 - t * (10 + r('v') * 22)) % 1100) + 1100) % 1100;
      const d = 4 + r('s') * 8;
      return <div key={i} style={{position: 'absolute', left: r('x') * 1920 + Math.sin(t * 0.7 + i) * 30, top: y, width: d, height: d, borderRadius: '50%', background: '#ffe9b0', filter: 'blur(2px)', opacity: 0.25 + 0.25 * Math.sin(t * 1.6 + i * 2)}} />;
    })}
  </>
);

export const RakaMomo: React.FC = () => {
  const t = useCurrentFrame() / FPS_A;
  const c = camera(t);
  const k = 1920 / c.w;
  const shake = t >= 12.12 && t < 12.7 ? (12.7 - t) * 34 : t >= 18.5 && t < 19.6 ? 4 : 0;
  const sx = Math.sin(t * 95) * shake;
  const sy = Math.cos(t * 81) * shake;
  const flash = interpolate(t, [12.1, 12.16, 12.4], [0, 0.75, 0], clamp);
  const shock = interpolate(t, [12.15, 12.3, 14.3, 14.8], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{background: INK, overflow: 'hidden'}}>
      <Audio src={staticFile('arunika/mix.wav')} />
      {PANELS.map((p, i) => {
        const left = 960 + (p.x - c.x) * k + sx;
        const top = 540 + (p.y - c.y) * k + sy;
        return (
          <Img key={i} src={staticFile(`arunika/p${i + 1}.jpg`)} style={{position: 'absolute', left: 0, top: 0, width: 3320, height: (3320 * PH) / PW, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(${left}px,${top}px) scale(${(PW * k) / 3320})`}} />
        );
      })}
      <Dust t={t} />
      {shock > 0 ? (
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: shock * 0.8}}>
          {Array.from({length: 64}, (_, i) => {
            const th = (i / 64) * Math.PI * 2 + random(`l${i}${Math.floor(t * 10)}`) * 0.06;
            const r = 820 + random(`r${i}${Math.floor(t * 10)}`) * 230;
            const q = (rr: number, d: number) => `${960 + Math.cos(th + d) * rr},${540 + Math.sin(th + d) * rr * 0.72}`;
            return <polygon key={i} points={`${q(r, 0)} ${q(1700, 0.016)} ${q(1700, -0.016)}`} fill="#fff" />;
          })}
        </svg>
      ) : null}
      <AbsoluteFill style={{boxShadow: 'inset 0 0 220px rgba(20,8,0,.45)'}} />

      <Narration t={t} a={0.1} b={4.1} text="Pagi itu sepatutnya menjadi hari paling penting dalam hidup Raka." at={[0.19, 0.43, 0.79, 1.43, 1.67, 1.99, 2.27, 2.97, 3.17, 3.47]} />
      <Bubble t={t} a={4.05} b={5.95} x={400} y={290} w={600} h={300} tail={[330, 190]} spiky lines={['RAKA!', 'KAU DAH LAMBAT!']} />
      <Narration t={t} a={6.4} b={12.05} text="Tetapi dia tidak menyangka, seekor pencuri kecil bakal mengubah segalanya." at={[6.55, 6.99, 7.41, 7.57, 8.83, 9.29, 9.67, 10.15, 10.73, 11.31]} />
      <Sfx t={t} a={6.45} x={1560} y={300} rot={8}>NYAM</Sfx>
      <Sfx t={t} a={7.5} x={330} y={240}>NYAM</Sfx>
      <Sfx t={t} a={9.2} x={1600} y={260} rot={10}>NYAM NYAM</Sfx>
      <Bubble t={t} a={12.5} b={15.6} x={1400} y={250} w={620} h={300} tail={[-390, 275]} spiky lines={['EH!', 'ITU UBI AKU!']} />
      <Sfx t={t} a={18.5} d={1.2} x={1660} y={150} rot={6} size={140} color="#ff5a3c">GRRR!</Sfx>
      <Sfx t={t} a={20.8} d={1.1} x={330} y={330}>NYAM...</Sfx>
      <Sfx t={t} a={22.92} d={1.3} x={1580} y={200} rot={8} size={120} color="#8fe3ff">GULP!</Sfx>

      <AbsoluteFill style={{background: '#fff', opacity: flash}} />
      <AbsoluteFill style={{background: '#000', opacity: interpolate(t, [0, 0.25, DUR_A - 0.45, DUR_A - 0.05], [1, 0, 0, 1], clamp)}} />
    </AbsoluteFill>
  );
};
