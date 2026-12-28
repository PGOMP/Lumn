import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Maximize2, RefreshCw } from 'lucide-react';
import ControlCluster from '../player/ControlCluster.jsx';
import ProgressScrubber from '../player/ProgressScrubber.jsx';
import VisualizerCanvas from '../player/VisualizerCanvas.jsx';
import ShinyText from '../reactbits/ShinyText.jsx';
import RippleDistortion from '../reactbits/RippleDistortion.jsx';
import { formatAppLabel } from '../../utils/formatTime.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

/**
 * View 1: Minimal Floating Player (modeled faithfully after Reference Image 1).
 */
export default function MinimalPlayerView({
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
  effectiveSource,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLyrics,
  onExpandArtwork,
  onResync,
  isResyncing = false,
}) {
  const { lang, tr } = useI18n();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 10, ry: x * 10 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const haloScale = 1 + (isPlaying ? audioEnergy * 0.16 : 0);
  const rippleActive =
    settings.rippleEnabled !== false &&
    (settings.rippleScope === 'all' || settings.rippleScope === 'cover' || !settings.rippleScope);
  const sourceLabel =
    effectiveSource === 'smtc'
      ? tr(
          `正在同步 · ${formatAppLabel(track.appId, lang)}`,
          `正在同步 · ${formatAppLabel(track.appId, lang)}`,
          `Syncing · ${formatAppLabel(track.appId, lang)}`
        )
      : effectiveSource === 'local'
        ? tr('模式 C · 本機播放', '模式 C · 本地播放', 'Local Playback')
        : tr('範例預覽', '示例预览', 'Demo Preview');

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-6 pb-20 pt-10">
      {/* Subtle live source pill + one-click troubleshooting resync button right on main screen */}
      <div className="fixed top-6 z-20 flex items-center gap-2">
        <div className="pointer-events-none flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-[11px] font-medium tracking-wide text-white/65 backdrop-blur-md">
          <span
            className={`h-1.5 w-1.5 rounded-full ${isPlaying ? 'animate-pulse' : ''}`}
            style={{ backgroundColor: isPlaying ? palette.primary : 'rgba(255,255,255,0.35)' }}
          />
          <span>{sourceLabel}</span>
        </div>
        <button
          type="button"
          onClick={onResync}
          disabled={isResyncing}
          title={tr(
            '卡歌/鎖歌時點此強制重新同步（重新啟動偵測、解鎖工作階段、重新整理封面與歌詞 · 快捷鍵 R）',
            '卡歌/锁歌时点此强制重新同步（重启探测、解锁会话、刷新封面与歌词 · 快捷键 R）',
            'Force resync if track is stuck (restarts detector, refreshes artwork & lyrics · R)'
          )}
          className="glass-pill flex h-[26px] items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-white/75 transition hover:text-white active:scale-95 disabled:opacity-55"
        >
          <RefreshCw className={`h-3 w-3 ${isResyncing ? 'animate-spin' : ''}`} />
          <span>{isResyncing ? tr('同步中', '同步中', 'Syncing') : tr('重新同步', '重新同步', 'Resync')}</span>
        </button>
      </div>

      {/* Centered floating album card with luminous halo matching Image 1 */}
      <div className="relative flex flex-col items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-12 rounded-full transition-all duration-700"
          style={{
            transform: `scale(${haloScale})`,
            background: `radial-gradient(circle, ${palette.primary}70 0%, ${palette.secondary}3a 42%, transparent 72%)`,
            opacity: settings.coverHaloIntensity,
            filter: 'blur(38px)',
          }}
        />

        <motion.button
          type="button"
          onClick={onExpandArtwork}
          onMouseMove={handleCardMove}
          onMouseLeave={resetTilt}
          title={tr('點擊專輯封面展開背景模式', '点击专辑封面展开全屏氛围界面', 'Click cover to expand backdrop')}
          animate={{
            rotateX: tilt.rx,
            rotateY: tilt.ry,
            scale: isPlaying ? 1.015 + audioEnergy * 0.02 : 0.99,
          }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          style={{ perspective: 900 }}
          className="group relative z-10 h-[clamp(220px,30vw,310px)] w-[clamp(220px,30vw,310px)] cursor-pointer rounded-[22px] border border-white/25 bg-black/50 p-1.5 shadow-[0_28px_80px_rgba(0,0,0,0.8)] backdrop-blur-md transition-colors hover:border-white/45 focus:outline-none"
        >
          <div className="relative h-full w-full overflow-hidden rounded-[17px]">
            {rippleActive ? (
              <div className="pointer-events-none h-full w-full">
                <RippleDistortion
                  src={track.artwork}
                  brushSize={Math.round((settings.rippleBrushSize ?? 150) * 0.55)}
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
                />
              </div>
            ) : (
              <img
                key={track.artwork}
                src={track.artwork}
                alt={track.title}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-white/15" />
            <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full border border-white/20 bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white/90 opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100">
              <Maximize2 className="h-3 w-3" />
              <span>{tr('展開畫面', '展开界面', 'Expand')}</span>
            </div>
          </div>
        </motion.button>

        {/* Track meta */}
        <div className="relative z-10 mt-6 flex flex-col items-center text-center">
          <h1 className="max-w-[82vw] truncate text-2xl font-bold tracking-tight sm:text-[28px]">
            <ShinyText text={track.title} disabled={!settings.shinyTitles} speed={4.8} />
          </h1>
          <p className="mt-1 max-w-[75vw] truncate text-sm font-medium text-white/60">
            {track.artist}
          </p>
        </div>

        {/* Single-line subtle lyric preview when lyrics are available & drawer closed */}
        {!lyricsOpen && lyrics.currentLine && (
          <motion.p
            key={lyrics.currentLine.text}
            initial={{ opacity: 0, y: 6, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.35 }}
            className="relative z-10 mt-2 max-w-[78vw] truncate text-center text-xs font-medium"
            style={{ color: lyricColor, opacity: 0.62 }}
          >
            {lyrics.currentLine.text}
          </motion.p>
        )}

        {/* Scrubber */}
        <ProgressScrubber
          positionMs={positionMs}
          durationMs={durationMs}
          accentColor={palette.primary}
          onSeek={onSeek}
          className="relative z-10 mt-3"
        />

        {/* Control cluster matching Image 1 */}
        <div className="relative z-10 mt-3">
          <ControlCluster
            isPlaying={isPlaying}
            shuffle={shuffle}
            repeat={repeat}
            accentColor={palette.primary}
            showLyricsPill
            lyricsActive={lyricsOpen}
            onTogglePlay={onTogglePlay}
            onPrev={onPrev}
            onNext={onNext}
            onToggleShuffle={onToggleShuffle}
            onCycleRepeat={onCycleRepeat}
            onToggleLyrics={onToggleLyrics}
          />
        </div>

        {/* Compact audio-reactive visualizer (click to toggle live system audio in browser) */}
        {settings.visualizerEnabled && (
          <button
            type="button"
            onClick={onToggleLiveAudio}
            title={
              activeAnalyser
                ? tr('正在即時跟隨歌曲頻譜跳動', '正在实时跟随歌曲真实频谱跳动', 'Live audio spectrum active')
                : tr('目前為模擬律動 · 點擊開啟系統音訊捕捉', '当前为模拟律动 · 点击开启系统音频捕捉以跟随真歌', 'Simulated · Click to capture system audio')
            }
            className="relative z-10 mt-4 cursor-pointer opacity-85 transition hover:opacity-100 focus:outline-none"
          >
            <VisualizerCanvas
              analyser={activeAnalyser}
              isPlaying={isPlaying}
              accentColor={palette.primary}
              bars={34}
              className="h-6 w-52"
            />
          </button>
        )}
      </div>
    </div>
  );
}
