import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  FolderOpen,
  Play,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatTime } from '../../utils/formatTime.js';

const CLIP_SCENES = [
  { id: 'immersive', label: '沉浸式歌词', badge: '推荐' },
  { id: 'minimal', label: '极简封面', badge: null },
  { id: 'mirrored', label: '展开氛围', badge: null },
];

const MAX_CLIP_MS = 60_000;

export default function LyricsDrawer({
  open,
  lyrics,
  track,
  settings,
  updateSetting,
  offsetMs,
  onChangeOffset,
  onSeek,
  isPlaying = false,
  onTogglePlay,
  clipFormatLabel = 'MP4 High',
  isExporting = false,
  onStartClipExport,
  onOpenExportsFolder,
  onClose,
}) {
  const activeRef = useRef(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [clipMode, setClipMode] = useState(false);
  const [exportParamsOpen, setExportParamsOpen] = useState(false);
  const [clipStartIdx, setClipStartIdx] = useState(null);
  const [clipEndIdx, setClipEndIdx] = useState(null);
  const [clipViewMode, setClipViewMode] = useState('immersive');
  const [includeAudio, setIncludeAudio] = useState(true);
  const [clipHint, setClipHint] = useState('');
  const [lrcInput, setLrcInput] = useState('');
  const [pasteError, setPasteError] = useState('');

  const clipCodec = settings?.clipCodec || 'mp4';
  const clipFps = settings?.clipFps || 60;
  const clipBitrateMbps = settings?.clipBitrateMbps || 24;
  const clipFadeInSec = settings?.clipFadeInSec ?? 0.8;
  const clipFadeOutSec = settings?.clipFadeOutSec ?? 1.2;
  const clipPadStartSec = settings?.clipPadStartSec ?? 0.4;
  const clipPadEndSec = settings?.clipPadEndSec ?? 0.8;
  const clipNormalizeAudio = settings?.clipNormalizeAudio !== false;
  const autoSeek = settings?.clipAutoSeekOnSelect !== false;

  useEffect(() => {
    setClipStartIdx(null);
    setClipEndIdx(null);
    setClipHint('');
  }, [track?.key]);

  useEffect(() => {
    if (open && !clipMode && activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [open, clipMode, lyrics.activeIndex]);

  const handleSavePaste = async () => {
    setPasteError('');
    try {
      await lyrics.applyCustomLrc(lrcInput, track.source !== 'demo');
      setPasteMode(false);
      setLrcInput('');
    } catch (err) {
      setPasteError(err.message || '歌词格式无效');
    }
  };

  const selectedBounds = useMemo(() => {
    if (clipStartIdx === null || clipEndIdx === null || !lyrics.synced || lyrics.lines.length === 0) {
      return null;
    }
    const lo = Math.max(0, Math.min(clipStartIdx, clipEndIdx));
    const hi = Math.min(lyrics.lines.length - 1, Math.max(clipStartIdx, clipEndIdx));
    const startLine = lyrics.lines[lo];
    const endLine = lyrics.lines[hi];
    const afterEnd = hi + 1 < lyrics.lines.length ? lyrics.lines[hi + 1] : null;
    const startMs = Math.max(0, startLine.timeMs);
    const endMs = Math.max(startMs + 2500, afterEnd ? afterEnd.timeMs : endLine.timeMs + 3800);
    return {
      lo,
      hi,
      count: hi - lo + 1,
      startMs,
      endMs,
      durationSec: (endMs - startMs) / 1000 + clipPadStartSec + clipPadEndSec,
    };
  }, [clipStartIdx, clipEndIdx, lyrics.synced, lyrics.lines, clipPadStartSec, clipPadEndSec]);

  const handleSelectLyricRow = (idx) => {
    setClipHint('');
    if (!lyrics.synced) return;

    // Immediately sync playback right to the tapped lyric second so user can hear it live!
    if (autoSeek && lyrics.lines[idx]) {
      onSeek(Math.max(0, lyrics.lines[idx].timeMs));
      if (!isPlaying && onTogglePlay) {
        onTogglePlay();
      }
    }

    if (clipStartIdx === null || clipEndIdx === null) {
      setClipStartIdx(idx);
      setClipEndIdx(idx);
      return;
    }
    const lo = Math.min(clipStartIdx, clipEndIdx);
    const hi = Math.max(clipStartIdx, clipEndIdx);

    if (idx === lo && lo === hi) {
      setClipStartIdx(null);
      setClipEndIdx(null);
      return;
    }
    if (idx >= lo && idx <= hi && lo !== hi) {
      setClipStartIdx(idx);
      setClipEndIdx(idx);
      return;
    }

    const nextLo = Math.min(lo, idx);
    const nextHi = Math.max(hi, idx);
    const startMs = lyrics.lines[nextLo].timeMs;
    const afterEnd = nextHi + 1 < lyrics.lines.length ? lyrics.lines[nextHi + 1] : null;
    const endMs = afterEnd ? afterEnd.timeMs : lyrics.lines[nextHi].timeMs + 3800;

    if (endMs - startMs > MAX_CLIP_MS) {
      setClipHint('单段短片最长 60 秒，请缩窄起止句范围');
      return;
    }
    setClipStartIdx(nextLo);
    setClipEndIdx(nextHi);
  };

  const handleAuditionSelection = () => {
    if (!selectedBounds) return;
    onSeek(Math.max(0, selectedBounds.startMs - clipPadStartSec * 1000));
    if (!isPlaying && onTogglePlay) {
      onTogglePlay();
    }
  };

  const handleExportClick = async () => {
    if (!selectedBounds || !onStartClipExport) return;
    await onStartClipExport({
      startMs: selectedBounds.startMs,
      endMs: selectedBounds.endMs,
      viewMode: clipViewMode,
      includeAudio,
      trackTitle: track.title || 'Lumn',
      codec: clipCodec,
      fps: clipFps,
      bitrateMbps: clipBitrateMbps,
      fadeInSec: clipFadeInSec,
      fadeOutSec: clipFadeOutSec,
      padStartSec: clipPadStartSec,
      padEndSec: clipPadEndSec,
      normalizeAudio: clipNormalizeAudio,
    });
  };

  const canClip = Boolean(lyrics.synced && lyrics.lines.length > 0);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="glass-panel fixed bottom-4 right-4 top-4 z-50 flex w-[min(440px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-white">同步歌词</h2>
                <p className="truncate text-[11px] text-white/50">
                  {track.title} ·{' '}
                  {lyrics.source === 'local-lrc'
                    ? '本地 .lrc'
                    : lyrics.source === 'kugou'
                      ? '酷狗在线库'
                      : lyrics.source === 'netease'
                        ? '网易云在线库'
                        : lyrics.source === 'lrclib'
                          ? 'LRCLIB 在线库'
                          : lyrics.source === 'embedded'
                            ? '示例内置'
                            : lyrics.source === 'custom'
                              ? '自定义导入'
                              : '待匹配'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {canClip && !pasteMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setClipMode((v) => {
                        const next = !v;
                        if (next && clipStartIdx === null && lyrics.activeIndex >= 0) {
                          setClipStartIdx(lyrics.activeIndex);
                          setClipEndIdx(Math.min(lyrics.lines.length - 1, lyrics.activeIndex + 2));
                        }
                        return next;
                      });
                    }}
                    title="像苹果笔记一样选定歌词并录制导出同款短片"
                    className={`flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition ${
                      clipMode
                        ? 'border-amber-300/70 bg-amber-500/25 text-amber-100'
                        : 'border-white/15 bg-white/[0.06] text-white/80 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <Clapperboard className="h-3.5 w-3.5" />
                    <span>{clipMode ? '退出选词' : '导出短片'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenExportsFolder?.()}
                  title="打开 exports 文件夹定位导出的 MP4 短片"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClipMode(false);
                    setPasteMode((v) => !v);
                  }}
                  title="导入 / 粘贴 .lrc 歌词"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
                >
                  <Upload className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={lyrics.refreshLyrics}
                  title="重新联网抓取歌词"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${lyrics.loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Secondary Bar: Clip Guide + Auto-Seek toggle OR Timing Offset */}
            {clipMode && !pasteMode ? (
              <div className="flex items-center justify-between gap-2 border-b border-amber-300/15 bg-amber-500/[0.07] px-5 py-2 text-[11px] text-amber-100/90">
                <span className="truncate">{clipHint || '点选首尾两句歌词（自动跳到该秒试听）'}</span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSetting?.('clipAutoSeekOnSelect', !autoSeek)}
                    title="开启后，点选歌词会立刻跳到那一秒同步试听"
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                      autoSeek ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/10 text-white/55'
                    }`}
                  >
                    {autoSeek ? '同步试听' : '仅选词'}
                  </button>
                  {selectedBounds && (
                    <button
                      type="button"
                      onClick={() => {
                        setClipStartIdx(null);
                        setClipEndIdx(null);
                        setClipHint('');
                      }}
                      className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/80 hover:bg-white/20"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      <span>重选</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.02] px-5 py-2 text-[11px] text-white/60">
                <span>歌词时间微调：{offsetMs > 0 ? `+${(offsetMs / 1000).toFixed(1)}s` : `${(offsetMs / 1000).toFixed(1)}s`}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeOffset(offsetMs - 500)}
                    className="rounded-md bg-white/10 px-2 py-0.5 text-white/80 hover:bg-white/20"
                  >
                    -0.5s
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeOffset(0)}
                    className="rounded-md bg-white/10 px-2 py-0.5 text-white/80 hover:bg-white/20"
                  >
                    归零
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeOffset(offsetMs + 500)}
                    className="rounded-md bg-white/10 px-2 py-0.5 text-white/80 hover:bg-white/20"
                  >
                    +0.5s
                  </button>
                </div>
              </div>
            )}

            {/* Body */}
            {pasteMode ? (
              <div className="flex flex-1 flex-col gap-3 p-5">
                <p className="text-xs text-white/60">
                  粘贴带时间戳的 LRC 文本（如 <code className="text-white/90">[00:12.50] 某一句歌词</code>），保存后会自动绑定当前歌曲并同步到沉浸式模式。
                </p>
                <textarea
                  value={lrcInput}
                  onChange={(e) => setLrcInput(e.target.value)}
                  placeholder="[00:00.00] 第一句歌词&#10;[00:04.20] 第二句歌词"
                  className="luma-scroll flex-1 resize-none rounded-2xl border border-white/15 bg-black/40 p-3 text-xs leading-relaxed text-white placeholder-white/30 outline-none focus:border-indigo-400/60"
                />
                {pasteError && <p className="text-xs text-rose-400">{pasteError}</p>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPasteMode(false)}
                    className="rounded-full bg-white/10 px-4 py-1.5 text-xs text-white/80 hover:bg-white/20"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePaste}
                    className="rounded-full bg-indigo-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400"
                  >
                    应用歌词
                  </button>
                </div>
              </div>
            ) : (
              <div className={`luma-scroll flex-1 overflow-y-auto px-5 ${clipMode ? 'space-y-0 py-5' : 'space-y-3 py-10'}`}>
                {lyrics.loading ? (
                  <p className="py-16 text-center text-sm text-white/50">正在自动匹配同步歌词…</p>
                ) : lyrics.lines.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <p className="text-sm font-medium text-white/65">暂未找到这首歌的歌词</p>
                    <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-white/40">
                      你可以点右上角上传按钮粘贴 .lrc 歌词，或者将同名 .lrc 放进 assets/local-music/ 文件夹。
                    </p>
                  </div>
                ) : clipMode ? (
                  lyrics.lines.map((line, idx) => {
                    const isSelected = Boolean(selectedBounds && idx >= selectedBounds.lo && idx <= selectedBounds.hi);
                    const isStart = Boolean(selectedBounds && idx === selectedBounds.lo);
                    const isEnd = Boolean(selectedBounds && idx === selectedBounds.hi);
                    const isOnly = isStart && isEnd;
                    const isPlayingHere = lyrics.activeIndex === idx;

                    const roundedCls = !isSelected
                      ? 'rounded-xl'
                      : isOnly
                        ? 'rounded-2xl'
                        : isStart
                          ? 'rounded-t-2xl'
                          : isEnd
                            ? 'rounded-b-2xl'
                            : 'rounded-none';

                    return (
                      <button
                        key={`clip-${idx}-${line.timeMs}`}
                        type="button"
                        onClick={() => handleSelectLyricRow(idx)}
                        className={`relative flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-all duration-200 ${roundedCls} ${
                          isSelected
                            ? 'bg-gradient-to-r from-white/[0.19] via-indigo-300/[0.14] to-white/[0.13] text-white shadow-[inset_3px_0_0_rgba(251,191,36,0.92)] backdrop-blur-md'
                            : 'my-0.5 text-white/36 hover:bg-white/[0.06] hover:text-white/75'
                        }`}
                      >
                        <span
                          className={`flex items-center gap-1.5 leading-snug ${
                            isSelected ? 'text-[17px] font-bold tracking-[-0.015em]' : 'text-[15px] font-medium'
                          }`}
                        >
                          {isPlayingHere && (
                            <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d]" />
                          )}
                          <span>{line.text}</span>
                        </span>
                        <span
                          className={`shrink-0 font-mono text-[10px] tabular-nums ${
                            isStart || isEnd ? 'rounded-full bg-black/35 px-1.5 py-0.5 text-amber-200/95' : 'text-white/25'
                          }`}
                        >
                          {formatTime(line.timeMs)}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  lyrics.lines.map((line, idx) => {
                    const isActive = lyrics.synced && idx === lyrics.activeIndex;
                    const isPast = lyrics.synced && lyrics.activeIndex >= 0 && idx < lyrics.activeIndex;
                    return (
                      <button
                        key={`${idx}-${line.timeMs}`}
                        ref={isActive ? activeRef : null}
                        type="button"
                        onClick={() => lyrics.synced && onSeek(line.timeMs)}
                        className={`block w-full text-left transition-all duration-300 ${
                          isActive
                            ? 'scale-[1.02] text-xl font-bold leading-snug text-white drop-shadow-[0_0_18px_rgba(255,255,255,0.35)]'
                            : isPast
                              ? 'text-base font-medium text-white/35 hover:text-white/65'
                              : 'text-base font-medium text-white/52 hover:text-white/85'
                        }`}
                      >
                        {line.text}
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* Apple-Notes-style Bottom Clip Export Bar */}
            {clipMode && !pasteMode && (
              <div className="space-y-2.5 border-t border-white/12 bg-black/50 px-4 py-3 backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  {selectedBounds ? (
                    <span className="truncate font-medium text-white/90">
                      已选 <strong className="text-amber-200">{selectedBounds.count}</strong> 句 ·{' '}
                      <span className="tabular-nums text-white/75">{selectedBounds.durationSec.toFixed(1)} 秒</span>
                      <span className="ml-1 font-mono text-[10px] text-white/45">
                        {formatTime(selectedBounds.startMs)}→{formatTime(selectedBounds.endMs)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-white/50">请点击上方歌词选择起止段落</span>
                  )}
                  <span className="shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/75">
                    {clipFormatLabel} · {clipFps}fps
                  </span>
                </div>

                {/* Expandable Export Parameters (Fade in/out, pad, codec, fps, bitrate) */}
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setExportParamsOpen((v) => !v)}
                    className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/75 transition hover:bg-white/10 hover:text-white"
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>
                      导出参数（淡入 {clipFadeInSec.toFixed(1)}s / 淡出 {clipFadeOutSec.toFixed(1)}s）
                    </span>
                    {exportParamsOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenExportsFolder?.()}
                    className="flex shrink-0 items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 font-medium text-white/75 transition hover:bg-white/15 hover:text-white"
                  >
                    <FolderOpen className="h-3 w-3" />
                    <span>定位文件</span>
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {exportParamsOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-[10px]">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="mb-1 flex justify-between text-white/60">
                              <span>开场淡入</span>
                              <span className="tabular-nums text-white/90">{clipFadeInSec.toFixed(1)}s</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="3.0"
                              step="0.2"
                              value={clipFadeInSec}
                              onChange={(e) => updateSetting?.('clipFadeInSec', Number(e.target.value))}
                              className="luma-range w-full"
                            />
                          </div>
                          <div>
                            <div className="mb-1 flex justify-between text-white/60">
                              <span>结尾淡出</span>
                              <span className="tabular-nums text-white/90">{clipFadeOutSec.toFixed(1)}s</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="3.5"
                              step="0.2"
                              value={clipFadeOutSec}
                              onChange={(e) => updateSetting?.('clipFadeOutSec', Number(e.target.value))}
                              className="luma-range w-full"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="mb-1 flex justify-between text-white/60">
                              <span>开头缓冲</span>
                              <span className="tabular-nums text-white/90">{clipPadStartSec.toFixed(1)}s</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="2.0"
                              step="0.2"
                              value={clipPadStartSec}
                              onChange={(e) => updateSetting?.('clipPadStartSec', Number(e.target.value))}
                              className="luma-range w-full"
                            />
                          </div>
                          <div>
                            <div className="mb-1 flex justify-between text-white/60">
                              <span>结尾留白</span>
                              <span className="tabular-nums text-white/90">{clipPadEndSec.toFixed(1)}s</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="3.0"
                              step="0.2"
                              value={clipPadEndSec}
                              onChange={(e) => updateSetting?.('clipPadEndSec', Number(e.target.value))}
                              className="luma-range w-full"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5 pt-0.5">
                          <div className="grid grid-cols-3 gap-1">
                            {[
                              { id: 'mp4', label: 'MP4 通用' },
                              { id: 'mov', label: 'MOV 母带' },
                              { id: 'webm', label: 'WebM VP9' },
                            ].map((fmt) => (
                              <button
                                key={fmt.id}
                                type="button"
                                onClick={() => updateSetting?.('clipCodec', fmt.id)}
                                className={`rounded-lg border py-1 font-medium transition ${
                                  clipCodec === fmt.id
                                    ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                                    : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                                }`}
                              >
                                {fmt.label}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            {[30, 60].map((f) => (
                              <button
                                key={f}
                                type="button"
                                onClick={() => updateSetting?.('clipFps', f)}
                                className={`rounded-lg border py-1 font-medium transition ${
                                  clipFps === f
                                    ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                                    : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                                }`}
                              >
                                {f}fps
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1">
                          {[16, 24, 32].map((mb) => (
                            <button
                              key={mb}
                              type="button"
                              onClick={() => updateSetting?.('clipBitrateMbps', mb)}
                              className={`rounded-lg border py-1 font-medium transition ${
                                clipBitrateMbps === mb
                                  ? 'border-amber-300/70 bg-amber-500/20 text-white'
                                  : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                              }`}
                            >
                              采集 {mb}M
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-2.5 py-1.5">
                          <div>
                            <div className="font-medium text-white/85">响度补足与低频保真</div>
                            <div className="text-[9px] text-white/45">线性提亮至饱满音量（不改低音曲线、防破音）</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateSetting?.('clipNormalizeAudio', !clipNormalizeAudio)}
                            className={`flex h-4 w-8 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
                              clipNormalizeAudio
                                ? 'border-emerald-400/70 bg-emerald-500/75'
                                : 'border-white/15 bg-white/10'
                            }`}
                          >
                            <span
                              className={`h-3 w-3 rounded-full bg-white shadow transition-transform ${
                                clipNormalizeAudio ? 'translate-x-3.5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="text-[9px] leading-relaxed text-white/45">
                          默认绕过浏览器降噪与低切：本地歌直切原文件；Spotify/浏览器走 Windows WASAPI 32-bit 浮点直录，经 FFmpeg 封装为全平台兼容 MP4（H.264 + AAC 320k）或无损 MOV（PCM 24-bit）
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Scene Picker (3 Views, defaults to 沉浸式歌词) */}
                <div className="grid grid-cols-3 gap-1.5">
                  {CLIP_SCENES.map((scene) => {
                    const active = clipViewMode === scene.id;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => setClipViewMode(scene.id)}
                        className={`relative rounded-xl border py-1.5 text-[11px] font-medium transition ${
                          active
                            ? 'border-amber-300/75 bg-amber-500/20 text-white'
                            : 'border-white/10 bg-white/[0.04] text-white/60 hover:bg-white/10 hover:text-white/85'
                        }`}
                      >
                        <span>{scene.label}</span>
                        {scene.badge && (
                          <span className="ml-1 rounded bg-amber-400/25 px-1 text-[9px] text-amber-200">
                            {scene.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Audio toggle + Audition + Export CTA */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIncludeAudio((v) => !v)}
                    title={includeAudio ? '导出短片包含 48kHz 立体声歌曲声音' : '导出静音纯净画面'}
                    className={`flex h-10 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition ${
                      includeAudio
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/15 bg-white/[0.05] text-white/55 hover:text-white/85'
                    }`}
                  >
                    {includeAudio ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    <span>{includeAudio ? '原声' : '静音'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!selectedBounds}
                    onClick={handleAuditionSelection}
                    title="从所选开头句立即跳过去试听"
                    className="flex h-10 shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/[0.07] px-3 text-[11px] font-medium text-white/85 transition hover:bg-white/15 disabled:opacity-40"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>试听</span>
                  </button>

                  <button
                    type="button"
                    disabled={!selectedBounds || isExporting}
                    onClick={handleExportClick}
                    className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-indigo-500 text-xs font-semibold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Clapperboard className="h-3.5 w-3.5" />
                    <span>{isExporting ? '录制/封装中…' : '录制并导出'}</span>
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
