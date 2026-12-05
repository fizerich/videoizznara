import React from 'react';
import {AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Babak, BABAK, Beat, CAWANGAN, FONT, K} from './timeline';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------- Latar ----------
export const BlushBg: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle at 50% 35%, #fffafb 0%, ${K.blush} 55%, ${K.blush2} 100%)`,
    }}
  >
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(${K.pink} 2.2px, transparent 2.6px)`,
        backgroundSize: '38px 38px',
        opacity: 0.55,
      }}
    />
  </AbsoluteFill>
);

const Logo: React.FC<{white?: boolean; width: number}> = ({white, width}) => (
  <Img src={staticFile(white ? 'izznara-logo-white.png' : 'izznara-logo.png')} style={{width, display: 'block'}} />
);

// Jalur berus (banner bertepi kasar) seperti tajuk komik asal
const Brush: React.FC<{bg: string; children: React.ReactNode; style?: React.CSSProperties}> = ({bg, children, style}) => (
  <div
    style={{
      background: bg,
      padding: '6px 40px 10px 34px',
      clipPath:
        'polygon(1% 8%, 6% 0, 40% 5%, 70% 0, 97% 4%, 100% 30%, 98% 55%, 100% 82%, 95% 100%, 60% 95%, 25% 100%, 3% 96%, 0 70%, 2% 40%)',
      display: 'inline-block',
      ...style,
    }}
  >
    {children}
  </div>
);

// ---------- INTRO / THUMBNAIL ----------
export const Intro: React.FC<{freeze?: boolean}> = ({freeze}) => {
  const cf = useCurrentFrame();
  const f = freeze ? 200 : cf;
  const {fps} = useVideoConfig();
  const s1 = spring({frame: f - 2, fps, config: {damping: 11, mass: 0.6}});
  const s2 = spring({frame: f - 12, fps, config: {damping: 8, mass: 0.7}});
  const card = spring({frame: f - 22, fps, config: {damping: 14}});
  const sub = spring({frame: f - 36, fps, config: {damping: 16}});
  const badge = spring({frame: f - 48, fps, config: {damping: 9}});
  const shake = f > 12 && f < 24 && !freeze ? Math.sin(f * 2.6) * (24 - f) * 0.9 : 0;
  const out = freeze ? 0 : interpolate(cf, [80, 90], [0, 1], clamp);

  return (
    <AbsoluteFill style={{background: `linear-gradient(170deg, ${K.maroon} 0%, ${K.maroonDark} 100%)`, overflow: 'hidden'}}>
      {/* corak titik halus */}
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 2.4px, transparent 2.8px)',
          backgroundSize: '40px 40px',
        }}
      />
      {/* sinar */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(circle at 50% 70%, rgba(242,207,107,0.28) 0%, transparent 55%)',
        }}
      />

      <div style={{position: 'absolute', top: 210, width: '100%', display: 'flex', justifyContent: 'center', opacity: s1}}>
        <Logo white width={400} />
      </div>

      <div style={{position: 'absolute', top: 380, left: 70, right: 70, transform: `translateX(${shake}px)`}}>
        <div style={{transform: `translateX(${(1 - s1) * -700}px) rotate(-3deg)`, transformOrigin: 'left'}}>
          <Brush bg={K.cream}>
            <span style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 104, color: K.maroon, letterSpacing: 1}}>
              DAH BERUS,
            </span>
          </Brush>
        </div>
        <div
          style={{
            marginTop: 8,
            marginLeft: 30,
            transform: `scale(${0.4 + s2 * 0.6}) rotate(-3deg)`,
            opacity: Math.min(1, s2 * 3),
            transformOrigin: 'left center',
          }}
        >
          <Brush bg={K.gold}>
            <span
              style={{
                fontFamily: FONT.head,
                fontWeight: 700,
                fontStyle: 'italic',
                fontSize: 150,
                color: K.maroonDark,
                lineHeight: 1.05,
                whiteSpace: 'nowrap',
              }}
            >
              MASIH ADA?
            </span>
          </Brush>
        </div>
      </div>

      {/* Kad panel 01 */}
      <div
        style={{
          position: 'absolute',
          left: 90,
          top: 890,
          width: 880,
          transform: `translateY(${(1 - card) * 1100}px) rotate(${2.5 - card * 0.5}deg)`,
        }}
      >
        <div
          style={{
            background: K.cream,
            padding: 12,
            borderRadius: 22,
            boxShadow: '0 30px 70px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{borderRadius: 12, overflow: 'hidden', border: `5px solid ${K.maroonDark}`, height: 480}}>
            <Img
              src={staticFile('scaling/p01.png')}
              style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 50%', transform: `scale(${1.02 + (freeze ? 0 : f * 0.0008)})`}}
            />
          </div>
        </div>
        {/* lencana */}
        <div
          style={{
            position: 'absolute',
            right: -20,
            top: -70,
            transform: `scale(${badge}) rotate(8deg)`,
            background: K.cream,
            color: K.maroon,
            fontFamily: FONT.hand,
            fontWeight: 700,
            fontSize: 62,
            padding: '6px 26px 10px',
            borderRadius: 18,
            border: `4px solid ${K.maroon}`,
            boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
          }}
        >
          Scaling sakit ke?
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1505,
          width: '100%',
          textAlign: 'center',
          opacity: sub,
          transform: `translateY(${(1 - sub) * 30}px)`,
          fontFamily: FONT.body,
          fontWeight: 600,
          fontSize: 42,
          color: 'rgba(255,250,242,0.92)',
          letterSpacing: 1,
        }}
      >
        Komik 4 babak · tentang <b style={{color: K.gold}}>scaling gigi</b>
      </div>

      {/* tirai keluar */}
      <AbsoluteFill style={{background: K.blush, transform: `translateY(${(1 - out) * 100}%)`}} />
    </AbsoluteFill>
  );
};

// ---------- Tajuk babak ----------
const Header: React.FC<{i: number; b: Babak}> = ({i, b}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pill = spring({frame: f, fps, config: {damping: 12}});
  const words = b.title.split(' ');
  return (
    <div style={{position: 'absolute', top: 200, left: 70, right: 140}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, opacity: pill, transform: `translateY(${(1 - pill) * -20}px)`}}>
        <Logo width={230} />
        <div style={{flex: 1}} />
        {/* bar kemajuan 4 bahagian */}
        <div style={{display: 'flex', gap: 8}}>
          {BABAK.map((_, j) => (
            <div
              key={j}
              style={{
                width: 46,
                height: 10,
                borderRadius: 5,
                background: j <= i ? K.maroon : K.pink,
              }}
            />
          ))}
        </div>
        <div
          style={{
            fontFamily: FONT.body,
            fontWeight: 800,
            fontSize: 26,
            color: K.maroon,
            background: K.pink,
            padding: '6px 16px',
            borderRadius: 30,
          }}
        >
          {i + 1} / {BABAK.length}
        </div>
      </div>
      <div style={{marginTop: 26, display: 'flex', flexWrap: 'wrap', columnGap: 22}}>
        {words.map((w, j) => {
          const s = spring({frame: f - 4 - j * 4, fps, config: {damping: 10, mass: 0.6}});
          return (
            <span
              key={j}
              style={{
                fontFamily: FONT.head,
                fontWeight: 700,
                fontSize: 84,
                lineHeight: 1.08,
                whiteSpace: 'nowrap',
                color: K.maroon,
                display: 'inline-block',
                opacity: Math.min(1, s * 2),
                transform: `translateY(${(1 - s) * 60}px) scale(${0.7 + 0.3 * s})`,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ---------- Panel komik ----------
const Panel: React.FC<{beat: Beat; idx: number}> = ({beat, idx}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tall = beat.h > beat.w;
  const W = tall ? Math.round((820 * beat.w) / beat.h) : 900;
  const H = tall ? 820 : Math.round((900 * beat.h) / beat.w);
  const enter = spring({frame: f, fps, config: {damping: 15, mass: 0.8}});
  const exit = interpolate(f, [beat.dur - 7, beat.dur], [0, 1], clamp);
  const dir = idx % 2 === 0 ? 1 : -1;
  const tilt = dir * 1.6;
  const kb = interpolate(f, [0, beat.dur], [1.0, 1.07]);
  const centerY = tall ? 960 : 900;
  const left = (1080 - 40 - W) / 2; // sedikit ke kiri: elak ikon kanan TikTok

  const nota = spring({frame: f - 22, fps, config: {damping: 9, mass: 0.6}});

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left,
          top: centerY - H / 2,
          width: W,
          height: H,
          transform: `translateX(${(1 - enter) * dir * 1150 - exit * dir * 1150}px) rotate(${tilt * (2 - enter)}deg) scale(${tall ? 0.85 + 0.15 * enter : 1})`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: -12,
            background: K.cream,
            borderRadius: 22,
            boxShadow: '0 26px 60px rgba(63,5,19,0.28)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 12,
            overflow: 'hidden',
            border: `5px solid ${K.maroonDark}`,
          }}
        >
          <Img
            src={staticFile(`scaling/${beat.img}.png`)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${kb})`,
              transformOrigin: tall ? '50% 35%' : '50% 50%',
            }}
          />
        </div>
      </div>
      {beat.nota ? (
        <div
          style={{
            position: 'absolute',
            left: 70,
            right: 140,
            top: centerY + H / 2 + 40,
            display: 'flex',
            justifyContent: 'center',
            opacity: Math.min(1, nota * 2) * (1 - exit),
          }}
        >
          <div
            style={{
              transform: `scale(${nota}) rotate(${-dir * 2}deg)`,
              background: K.gold,
              color: K.maroonDark,
              fontFamily: FONT.hand,
              fontWeight: 700,
              fontSize: 64,
              lineHeight: 1.1,
              padding: '8px 34px 14px',
              borderRadius: 14,
              boxShadow: '0 10px 24px rgba(63,5,19,0.25)',
              textAlign: 'center',
            }}
          >
            {beat.nota}
          </div>
        </div>
      ) : null}
    </>
  );
};

export const BabakScene: React.FC<{i: number}> = ({i}) => {
  const b = BABAK[i];
  return (
    <AbsoluteFill>
      <BlushBg />
      <Header i={i} b={b} />
      {b.beats.map((beat, j) => (
        <Sequence key={j} from={b.beats.slice(0, j).reduce((a, x) => a + x.dur, 0)} durationInFrames={beat.dur} layout="none">
          <Panel beat={beat} idx={i * 3 + j} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

// ---------- OUTRO ----------
const WaIcon: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="12" fill={K.maroon} />
    <path
      d="M12 5.2a6.7 6.7 0 0 0-5.8 10.1l-.9 3.4 3.5-.9A6.7 6.7 0 1 0 12 5.2zm3.9 9.4c-.2.5-1 .9-1.4 1-.4 0-.8.2-2.6-.6-2.2-.9-3.6-3.2-3.7-3.3-.1-.2-.9-1.2-.9-2.3s.6-1.6.8-1.9c.2-.2.4-.3.6-.3h.4c.1 0 .3 0 .5.4l.7 1.6c.1.1.1.3 0 .4l-.3.5-.4.4c-.1.1-.2.3-.1.5.2.3.7 1.1 1.4 1.7.9.8 1.7 1.1 2 1.2.2.1.4.1.5-.1l.6-.8c.2-.2.3-.2.5-.1l1.5.7c.2.1.4.2.4.3.1.1.1.6-.1 1.1z"
      fill="#fff"
    />
  </svg>
);

const Pin: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill={K.maroon} />
  </svg>
);

export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = spring({frame: f, fps, config: {damping: 14}});
  const t = spring({frame: f - 8, fps, config: {damping: 12}});
  const btn = spring({frame: f - 22, fps, config: {damping: 9, mass: 0.7}});
  const pulse = f > 50 ? 1 + 0.03 * Math.sin((f - 50) / 4.5) : 1;

  return (
    <AbsoluteFill>
      <BlushBg />
      <div style={{position: 'absolute', top: 230, left: 70, right: 140, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div style={{opacity: a, transform: `translateY(${(1 - a) * -40}px)`}}>
          <Logo width={560} />
        </div>
        <div
          style={{
            marginTop: 70,
            textAlign: 'center',
            opacity: t,
            transform: `translateY(${(1 - t) * 50}px)`,
          }}
        >
          <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 104, color: K.maroon, lineHeight: 1.05}}>
            Nak semak slot
            <br />
            scaling?
          </div>
          <div style={{marginTop: 24, fontFamily: FONT.body, fontWeight: 600, fontSize: 40, color: K.ink}}>
            WhatsApp kami untuk semakan slot
          </div>
        </div>

        <div style={{marginTop: 56, display: 'flex', flexDirection: 'column', gap: 26, width: '100%'}}>
          {CAWANGAN.map((c, j) => {
            const s = spring({frame: f - 30 - j * 8, fps, config: {damping: 13}});
            return (
              <div
                key={c.nama}
                style={{
                  opacity: s,
                  transform: `translateX(${(1 - s) * (j ? 400 : -400)}px)`,
                  background: K.cream,
                  borderRadius: 30,
                  padding: '26px 34px',
                  boxShadow: '0 16px 40px rgba(63,5,19,0.14)',
                  border: `3px solid ${K.pink}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 26,
                }}
              >
                <WaIcon size={84} />
                <div>
                  <div style={{display: 'flex', alignItems: 'center', gap: 8, fontFamily: FONT.body, fontWeight: 600, fontSize: 34, color: K.ink}}>
                    <Pin size={34} />
                    {c.nama}
                  </div>
                  <div style={{fontFamily: FONT.body, fontWeight: 800, fontSize: 66, color: K.maroon, letterSpacing: 1}}>{c.tel}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 50,
            transform: `scale(${btn * pulse})`,
            background: K.maroon,
            color: K.cream,
            fontFamily: FONT.body,
            fontWeight: 800,
            fontSize: 44,
            padding: '24px 60px',
            borderRadius: 60,
            boxShadow: '0 18px 40px rgba(102,9,32,0.35)',
          }}
        >
          WhatsApp kami sekarang
        </div>
        <div style={{marginTop: 34, fontFamily: FONT.body, fontSize: 26, color: '#7a646a', textAlign: 'center', opacity: btn}}>
          Kandungan pendidikan. Rasa & keperluan rawatan berbeza bagi setiap individu.
        </div>
      </div>
    </AbsoluteFill>
  );
};
