import {Composition} from 'remotion';
import {BracesAd} from './BracesAd';
import {BracesAdV2} from './v2/BracesAdV2';
import {FPS, TOTAL} from './theme';
import {TOTAL2} from './v2/kit';
import {RootCanalAd} from './v3/RootCanalAd';
import {TOTAL3} from './v3/timeline';
import {ReviewsVideo, REVIEW_FRAMES} from './reviews/ReviewsVideo';
import {ScalingKomik, ScalingThumb} from './v4/ScalingKomik';
import {TOTAL4} from './v4/timeline';
import {Still} from 'remotion';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="IzznaraBraces"
      component={BracesAd}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="IzznaraBracesV2"
      component={BracesAdV2}
      durationInFrames={TOTAL2}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="IzznaraRootCanal"
      component={RootCanalAd}
      durationInFrames={TOTAL3}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="ReviewStory"
      component={ReviewsVideo}
      durationInFrames={REVIEW_FRAMES}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="ReviewSquare"
      component={ReviewsVideo}
      durationInFrames={REVIEW_FRAMES}
      fps={FPS}
      width={1080}
      height={1080}
    />
    <Composition
      id="ScalingKomik"
      component={ScalingKomik}
      durationInFrames={TOTAL4}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Still id="ScalingThumb" component={ScalingThumb} width={1080} height={1920} />
  </>
);
