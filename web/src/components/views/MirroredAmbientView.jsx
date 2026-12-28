import React from 'react';
import { motion } from 'framer-motion';
import { Activity, Disc3, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import ControlCluster from '../player/ControlCluster.jsx';
import ProgressScrubber from '../player/ProgressScrubber.jsx';
import VisualizerCanvas from '../player/VisualizerCanvas.jsx';
import ShinyText from '../reactbits/ShinyText.jsx';
import RippleDistortion from '../reactbits/RippleDistortion.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

/**
 * View 2: Expanded Full-Bleed Ambient View (refined to match Reference Image 4).
 * Uses progressive 4-edge feathered fade-to-black so ANY album artwork (portrait,
 * bright, dark, or landscape) dissolves seamlessly into obsidian darkness with ZERO
 * boxy hard seams or awkward duplicate edges.
 */
export default function MirroredAmbientView({
  track,
  isPlaying,
  positionMs,
  durationMs,
  shuffle,
  repeat,
  palette,
  lyricColor = '#eef3fc',
  settings,
  audioEnergy,
  activeAnalyser,
  liveAudioActive = false,
  onToggleLiveAudio,
  lyrics,
  lyricsOpen,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLyrics,
  onToggleVisualizer,
  onToggleBgStyle,
  onOpenQuickPanel,
  onChangeView,
}) {
  const { tr } = useI18n();
  const breatheScale = isPlaying ? 1.02 + audioEnergy * 0.03 : 1.0;
  const bgStyle = settings.expandedBgStyle || 'ambient';
  const isObsidian = settings.backgroundEffect === 'obsidian';
  const rippleActive =
    !isObsidian &&
    settings.rippleEnabled !== false &&
    (settings.rippleScope === 'all' || settings.rippleScope === 'cover' || !settings.rippleScope);

  return (
    <div className={`relative flex h-full w-full flex-col items-center justify-end overflow-hidden pb-24 ${isObsidian ? 'bg-black' : 'bg-[#020205]'}`}>
      {/* Clickable full-bleed backdrop shrinks back to minimal card view */}
      <div
        role="button"
        tabIndex={-1}
        onClick={() => onChangeView('minimal')}
        title={tr('點擊背景縮回極簡封面卡片', '点击背景缩回极简封面卡片', 'Click backdrop to return to cover view')}
        className={`absolute inset-0 cursor-pointer overflow-hidden ${isObsidian ? 'opacity-0 pointer-events-auto' : 'opacity-100'} transition-opacity duration-500`}
      >
        <div
          className="relative h-full w-full"
          style={{
            animation: isPlaying ? 'ambientWaveDrift 24s ease-in-out infinite' : 'none',
            transform: `scale(${breatheScale})`,
            transition: 'transform 360ms ease-out',
          }}
        >
          {bgStyle === 'mirrored' ? (
            <div
              className="relative grid h-full w-full grid-cols-[1fr_minmax(340px,96vh)_1fr]"
              style={{
                WebkitMaskImage:
                  'radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0,0,0,1) 36%, rgba(0,0,0,0.45) 72%, rgba(0,0,0,0) 98%)',
                maskImage:
                  'radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0,0,0,1) 36%, rgba(0,0,0,0.45) 72%, rgba(0,0,0,0) 98%)',
              }}
            >
              <img
                src={track.artwork}
                alt=""
                draggable={false}
                className="h-full w-full -scale-x-100 object-cover opacity-85"
                style={{ filter: 'blur(2px) brightness(0.86)' }}
              />
              <img
                src={track.artwork}
                alt={track.title}
                draggable={false}
                className="h-full w-full object-cover"
              />
              <img
                src={track.artwork}
                alt=""
                draggable={false}
                className="h-full w-full -scale-x-100 object-cover opacity-85"
                style={{ filter: 'blur(2px) brightness(0.86)' }}
              />
            </div>
          ) : (
            <div className="relative flex h-full w-full items-center justify-center">
              {/* Layer 1: Soft deeply blurred color wash filling the far room */}
              <img
                src={track.artwork}
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-48"
                style={{
                  filter: 'blur(82px) saturate(1.35) brightness(0.42)',
                }}
              />

              {/* Layer 2: Softly blurred mid-halo transitioning seamlessly into darkness */}
              <img
                src={track.artwork}
                alt=""
                draggable={false}
                className="pointer-events-none absolute h-[min(108vh,108vw)] w-[min(108vh,108vw)] object-cover opacity-65"
                style={{
                  filter: 'blur(22px) brightness(0.72)',
                  WebkitMaskImage:
                    'radial-gradient(circle at 50% 46%, rgba(0,0,0,0.95) 28%, rgba(0,0,0,0.42) 52%, transparent 76%)',
                  maskImage:
                    'radial-gradient(circle at 50% 46%, rgba(0,0,0,0.95) 28%, rgba(0,0,0,0.42) 52%, transparent 76%)',
                }}
              />

              {/* Layer 3: Crisp HD hero cover with progressive feathered mask strictly INSIDE bounds */}
              {rippleActive ? (
                <div
                  className="pointer-events-none relative h-[min(94vh,86vw)] w-[min(94vh,86vw)] max-w-[1040px] transition-opacity duration-500"
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(ellipse 46% 44% at 50% 46%, rgba(0,0,0,1) 42%, rgba(0,0,0,0.72) 62%, rgba(0,0,0,0.22) 82%, transparent 98%)',
                    maskImage:
                      'radial-gradient(ellipse 46% 44% at 50% 46%, rgba(0,0,0,1) 42%, rgba(0,0,0,0.72) 62%, rgba(0,0,0,0.22) 82%, transparent 98%)',
                    filter: 'saturate(1.06) brightness(0.95)',
                  }}
                >
                  <RippleDistortion
                    src={track.artwork}
                    brushSize={settings.rippleBrushSize ?? 150}
                    strength={settings.rippleStrength ?? 0.16}
                    swirl={settings.rippleSwirl ?? 0.85}
                    rings={settings.rippleRings ?? 4}
                    dispersion={settings.rippleDispersion ?? 0.25}
                    glint={settings.rippleGlint ?? 0.35}
                    tint={palette.primary}
                    tintAmount={0.14}
                    grayscale={Boolean(settings.rippleGrayscale)}
                    trigger={settings.rippleTrigger || 'both'}
                    quality={settings.rippleQuality || 'medium'}
                    enabled
                    className="h-full w-full"
                    style={{ background: 'transparent' }}
                  />
                </div>
              ) : (
                <img
                  key={track.artwork}
                  src={track.artwork}
                  alt={track.title}
                  draggable={false}
                  className="pointer-events-none relative h-[min(94vh,86vw)] w-[min(94vh,86vw)] max-w-[1040px] object-cover transition-opacity duration-500"
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(ellipse 46% 44% at 50% 46%, rgba(0,0,0,1) 42%, rgba(0,0,0,0.72) 62%, rgba(0,0,0,0.22) 82%, transparent 98%)',
                    maskImage:
                      'radial-gradient(ellipse 46% 44% at 50% 46%, rgba(0,0,0,1) 42%, rgba(0,0,0,0.72) 62%, rgba(0,0,0,0.22) 82%, transparent 98%)',
                    filter: 'saturate(1.06) brightness(0.95)',
                  }}
                />
              )}
            </div>
          )}
        </div>

        {/* Progressive 4-edge fade into pure obsidian black (zero hard rectangle borders) */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(2,2,5,0.82) 0%, rgba(2,2,5,0.18) 18%, rgba(2,2,5,0.02) 45%, rgba(2,2,5,0.48) 72%, rgba(2,2,5,0.97) 96%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(2,2,5,0.94) 0%, rgba(2,2,5,0.28) 20%, rgba(2,2,5,0) 40%, rgba(2,2,5,0) 60%, rgba(2,2,5,0.28) 80%, rgba(2,2,5,0.94) 100%)',
          }}
        />
      </div>

      {/* Bottom-left utility pills */}
      <div className="fixed bottom-6 left-6 z-30 hidden items-center gap-2 sm:flex">
        <button
          type="button"
          onClick={() => onChangeView('minimal')}
          title={tr('縮回極簡封面卡片', '缩回极简封面卡片（图一）', 'Return to minimal cover view')}
          className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-white/75 transition-all hover:text-white active:scale-95"
        >
          <Disc3 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggleBgStyle}
          title={
            bgStyle === 'ambient'
              ? tr('目前：四周漸隱柔光（點擊切為鏡像對稱）', '当前：四周渐隐柔光（点击切为镜像对称）', 'Feathered blur (click for mirrored)')
              : tr('目前：鏡像對稱（點擊切為四周漸隱柔光）', '当前：镜像对称（点击切为四周渐隐柔光）', 'Mirrored (click for feathered blur)')
          }
          className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-white/75 transition-all hover:text-white active:scale-95"
        >
          <LayoutGrid className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggleVisualizer}
          title={tr('開關頻譜律動', '开关频谱律动', 'Toggle Visualizer')}
          className={`glass-pill flex h-10 w-10 items-center justify-center rounded-full transition-all active:scale-95 ${
            settings.visualizerEnabled ? 'bg-white/20 text-white ring-1 ring-white/35' : 'text-white/65 hover:text-white'
          }`}
        >
          <Activity className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onOpenQuickPanel}
          title={tr('外觀快速調整面板', '外观快速调节面板', 'Quick Appearance')}
          className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-white/75 transition-all hover:text-white active:scale-95"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Centered floating lyric line, track title, scrubber & controls */}
      <div className="pointer-events-none relative z-20 flex w-full max-w-2xl flex-col items-center px-6 text-center">
        {lyrics.currentLine && !lyricsOpen && (
          <motion.p
            key={lyrics.currentLine.text}
            initial={{ opacity: 0, y: 10, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            style={{ textWrap: 'balance', color: lyricColor }}
            className="mb-3 max-w-[82vw] text-lg font-medium tracking-[-0.015em] drop-shadow-[0_4px_22px_rgba(0,0,0,0.9)] sm:text-[22px]"
          >
            {lyrics.currentLine.text}
          </motion.p>
        )}

        <h1 className="max-w-[85vw] truncate text-2xl font-semibold tracking-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] sm:text-[28px]">
          <ShinyText text={track.title} disabled={!settings.shinyTitles} speed={5} />
        </h1>
        <p className="mt-1 text-sm font-medium text-white/72 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
          {track.artist}
        </p>

        {settings.visualizerEnabled && (
          <button
            type="button"
            onClick={onToggleLiveAudio}
            title={
              activeAnalyser
                ? tr('正在即時跟隨歌曲頻譜跳動', '正在实时跟随歌曲真实频谱跳动', 'Live audio spectrum active')
                : tr('目前為模擬律動 · 點擊開啟系統音訊捕捉', '当前为模拟律动 · 点击开启系统音频捕捉以跟随真歌', 'Simulated · Click to capture system audio')
            }
            className="pointer-events-auto mt-3 cursor-pointer opacity-90 transition hover:opacity-100 focus:outline-none"
          >
            <VisualizerCanvas
              analyser={activeAnalyser}
              isPlaying={isPlaying}
              accentColor={palette.primary}
              bars={42}
              className="h-6 w-64"
            />
          </button>
        )}

        <div className="pointer-events-auto flex w-full flex-col items-center">
          <ProgressScrubber
            positionMs={positionMs}
            durationMs={durationMs}
            accentColor={palette.primary}
            onSeek={onSeek}
            className="mt-2"
          />

          <div className="mt-3">
            <ControlCluster
              isPlaying={isPlaying}
              shuffle={shuffle}
              repeat={repeat}
              accentColor={palette.primary}
              showLyricsPill={false}
              lyricsActive={lyricsOpen}
              onTogglePlay={onTogglePlay}
              onPrev={onPrev}
              onNext={onNext}
              onToggleShuffle={onToggleShuffle}
              onCycleRepeat={onCycleRepeat}
              onToggleLyrics={onToggleLyrics}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
