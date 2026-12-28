import React from 'react';
import {
  MessageSquareText,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import StarBorder from '../reactbits/StarBorder.jsx';

export default function ControlCluster({
  isPlaying,
  shuffle,
  repeat,
  accentColor = '#3f5eff',
  showLyricsPill = true,
  lyricsActive = false,
  onTogglePlay,
  onPrev,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLyrics,
}) {
  const isRepeatActive = repeat === 'list' || repeat === 'track';

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onToggleShuffle}
          title="随机播放"
          className={`glass-pill flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${
            shuffle ? 'text-white ring-1 ring-white/35' : 'text-white/65 hover:text-white'
          }`}
        >
          <Shuffle className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onPrev}
          title="上一首"
          className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-all duration-200 hover:text-white active:scale-95"
        >
          <SkipBack className="h-4 w-4 fill-current" />
        </button>

        <StarBorder
          color={accentColor}
          speed={isPlaying ? 3.8 : 9}
          active={isPlaying}
          radiusClass="rounded-full"
          className="shadow-[0_0_24px_rgba(63,94,255,0.28)]"
          innerClassName="bg-white/10 backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? '暂停 (Space)' : '播放 (Space)'}
            className="flex h-12 w-16 items-center justify-center rounded-full bg-gradient-to-b from-white/25 to-white/10 text-white transition-all duration-200 hover:from-white/32 hover:to-white/15 active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 translate-x-[1px] fill-current" />
            )}
          </button>
        </StarBorder>

        <button
          type="button"
          onClick={onNext}
          title="下一首"
          className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-all duration-200 hover:text-white active:scale-95"
        >
          <SkipForward className="h-4 w-4 fill-current" />
        </button>

        <button
          type="button"
          onClick={onCycleRepeat}
          title={repeat === 'track' ? '单曲循环' : repeat === 'list' ? '列表循环' : '不循环'}
          className={`glass-pill flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${
            isRepeatActive ? 'text-white ring-1 ring-white/35' : 'text-white/65 hover:text-white'
          }`}
        >
          {repeat === 'track' ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
        </button>
      </div>

      {showLyricsPill && (
        <button
          type="button"
          onClick={onToggleLyrics}
          className={`glass-pill flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-all duration-200 active:scale-95 ${
            lyricsActive ? 'text-white ring-1 ring-white/35 bg-white/15' : 'text-white/75 hover:text-white'
          }`}
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          <span>Lyrics</span>
        </button>
      )}
    </div>
  );
}
