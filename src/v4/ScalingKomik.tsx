import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, Sequence, staticFile} from 'remotion';
import '@fontsource/oswald/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/800.css';
import '@fontsource/caveat/700.css';
import {BabakScene, Intro, Outro} from './scenes';
import {BABAK, babakDur, babakStart, INTRO4, OUTRO4, OUTRO_START} from './timeline';

const FONTS = ['700 40px Oswald', '600 40px Inter', '800 40px Inter', '700 40px Caveat'];

const useFonts = () => {
  const [h] = useState(() => delayRender('Memuatkan font'));
  useEffect(() => {
    Promise.all(FONTS.map((f) => document.fonts.load(f))).then(() => continueRender(h));
  }, [h]);
};

export const ScalingKomik: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{background: '#f7eef0'}}>
      <Audio src={staticFile('audio/v4-music.wav')} />
      {BABAK.map((b, i) => (
        <Sequence key={i} from={babakStart(i)} durationInFrames={babakDur(b)} name={`Babak ${i + 1}`}>
          <BabakScene i={i} />
        </Sequence>
      ))}
      <Sequence from={OUTRO_START} durationInFrames={OUTRO4} name="Outro">
        <Outro />
      </Sequence>
      <Sequence from={0} durationInFrames={INTRO4} name="Intro">
        <Intro />
      </Sequence>
    </AbsoluteFill>
  );
};

export const ScalingThumb: React.FC = () => {
  useFonts();
  return <Intro freeze />;
};
