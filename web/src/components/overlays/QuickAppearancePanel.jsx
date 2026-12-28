import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MoonStar, Settings2, X } from 'lucide-react';

/**
 * Sleek frosted floating right-side quick appearance strip modeled directly
 * after the user's reference screenshot #2 (Luma floating controls panel).
 */
export default function QuickAppearancePanel({
  open,
  settings,
  palette,
  dynamicLevel = 0.28,
  songSection = 'verse',
  smartFxMul = 1,
  smartShakeMul = 1,
  updateSetting,
  liveAudioActive = false,
  onToggleLiveAudio,
  onOpenFullSettings,
  onEnterImmersive,
  onClose,
}) {
  const overrideAlbumColor = settings.edgeColorMode === 'custom';
  const desktopApi = typeof window !== 'undefined' ? window.pgDesktop : null;
  const [desktopState, setDesktopState] = useState(null);

  useEffect(() => {
    if (!desktopApi) return;
    desktopApi.getWindowState().then((s) => s && setDesktopState(s));
    const unsub = desktopApi.onWindowState((s) => s && setDesktopState(s));
    return () => unsub && unsub();
  }, [desktopApi]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: 24, opacity: 0, scale: 0.97 }}
          animate={{ x: 0, opacity: 1, scale: 1 }}
          exit={{ x: 24, opacity: 0, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="glass-panel fixed bottom-20 right-5 top-5 z-50 flex w-[264px] flex-col overflow-hidden rounded-3xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="text-xs font-semibold tracking-wide text-white/90">Lumn · 外观速调</span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-6 w-6 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="luma-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-xs">
            {/* Desktop Window Mode (shown inside PG Electron App) */}
            {desktopApi && desktopState && (
              <div>
                <div className="mb-1.5 text-[11px] text-white/55">窗口模式（Lumn 桌面端）</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'frameless', label: '无缝' },
                    { id: 'windowed', label: '窗口' },
                    { id: 'fullscreen', label: '全屏' },
                  ].map((wm) => (
                    <button
                      key={wm.id}
                      type="button"
                      onClick={() => desktopApi.setWindowMode(wm.id)}
                      className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
                        desktopState.windowMode === wm.id
                          ? 'border-white/30 bg-white/18 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                      }`}
                    >
                      {wm.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Unified Smart Dynamic Chorus Mode */}
            <div className="space-y-2 rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/[0.1] via-indigo-500/[0.08] to-transparent px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-white">智能动态高潮模式</div>
                  <div className="text-[10px] text-white/55">弱段柔收，高潮自动加强特效与抖动</div>
                </div>
                <button
                  type="button"
                  onClick={() => updateSetting('smartDynamicEnabled', !settings.smartDynamicEnabled)}
                  className={`flex h-5 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
                    settings.smartDynamicEnabled
                      ? 'border-amber-300/80 bg-amber-500'
                      : 'border-white/15 bg-white/10'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                      settings.smartDynamicEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {settings.smartDynamicEnabled && (
                <>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] text-white/65">
                      <span>
                        当前乐段：
                        <span className="font-medium text-amber-200">
                          {songSection === 'chorus' ? '副歌高潮' : songSection === 'build' ? '情绪推进' : '舒缓主歌'}
                        </span>
                      </span>
                      <span className="tabular-nums text-white/85">{Math.round(dynamicLevel * 100)}%</span>
                    </div>
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-sky-300 to-amber-300 transition-[width] duration-300"
                        style={{ width: `${Math.max(4, Math.round(dynamicLevel * 100))}%` }}
                      />
                      <span className="pointer-events-none absolute inset-y-0 left-[34%] w-px bg-white/30" />
                      <span className="pointer-events-none absolute inset-y-0 left-[68%] w-px bg-amber-200/55" />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[9.5px] tabular-nums text-white/50">
                      <span>灯光 {smartFxMul.toFixed(2)}x</span>
                      <span>海浪 {smartShakeMul.toFixed(2)}x</span>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] text-white/60">
                      <span>动态响应幅度</span>
                      <span className="tabular-nums text-white/85">
                        {(settings.smartDynamicSensitivity ?? 1.0).toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="1.8"
                      step="0.1"
                      value={settings.smartDynamicSensitivity ?? 1.0}
                      onChange={(e) => updateSetting('smartDynamicSensitivity', Number(e.target.value))}
                      className="luma-range w-full"
                    />
                  </div>
                </>
              )}
            </div>

            {/* TOP PRIORITY: Music-Reactive Volumetric Light Flash (easy to find right at top!) */}
            <div className="space-y-2.5 rounded-2xl border border-indigo-400/30 bg-indigo-500/[0.08] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-white">音乐随动闪光</div>
                  <div className="text-[10px] text-white/55">随鼓点闪动的边缘光瀑</div>
                </div>
                <button
                  type="button"
                  onClick={() => updateSetting('lightFlashEnabled', settings.lightFlashEnabled === false)}
                  className={`flex h-5 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
                    settings.lightFlashEnabled !== false
                      ? 'border-indigo-400/80 bg-indigo-500'
                      : 'border-white/15 bg-white/10'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                      settings.lightFlashEnabled !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {settings.lightFlashEnabled !== false && (
                <>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'edges', label: '四边光瀑' },
                      { id: 'pulse', label: '氛围光场' },
                      { id: 'club', label: '电音频闪' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSetting('lightFlashStyle', opt.id)}
                        className={`rounded-lg border py-1 text-[10px] font-medium transition ${
                          (settings.lightFlashStyle || 'edges') === opt.id
                            ? 'border-white/35 bg-white/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] text-white/60">
                      <span>闪光强度</span>
                      <span className="tabular-nums text-white/85">{Math.round((settings.lightFlashIntensity ?? 0.85) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1.4"
                      step="0.05"
                      value={settings.lightFlashIntensity ?? 0.85}
                      onChange={(e) => updateSetting('lightFlashIntensity', Number(e.target.value))}
                      className="luma-range w-full"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onToggleLiveAudio}
                    className={`w-full rounded-xl border py-1.5 text-[10px] font-medium transition ${
                      liveAudioActive
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/15 bg-white/[0.05] text-white/80 hover:bg-white/12'
                    }`}
                  >
                    {liveAudioActive
                      ? '● 正在实时同步系统音频（声纹与闪光跟真歌跳动）'
                      : '捕捉系统音频（让声纹与闪光真跟 Spotify 跳动）'}
                  </button>
                </>
              )}
            </div>

            {/* Background expand style */}
            <div>
              <div className="mb-1.5 text-[11px] text-white/55">展开背景风格</div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'ambient', label: '无缝柔光' },
                  { id: 'mirrored', label: '镜像对称' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSetting('expandedBgStyle', opt.id)}
                    className={`rounded-xl border py-1.5 text-[11px] font-medium transition ${
                      (settings.expandedBgStyle || 'ambient') === opt.id
                        ? 'border-white/30 bg-white/18 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Animation / Effect layer */}
            <div>
              <div className="mb-1.5 text-[11px] text-white/55">React Bits 特效层</div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { id: 'aurora', label: '极光' },
                  { id: 'silk', label: '丝绸' },
                  { id: 'obsidian', label: '纯黑' },
                  { id: 'none', label: '纯净' },
                ].map((fx) => (
                  <button
                    key={fx.id}
                    type="button"
                    onClick={() => updateSetting('backgroundEffect', fx.id)}
                    className={`rounded-lg border py-1.5 text-[10.5px] font-medium transition ${
                      settings.backgroundEffect === fx.id
                        ? 'border-white/30 bg-white/18 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                    }`}
                  >
                    {fx.label}
                  </button>
                ))}
              </div>
            </div>

            {/* RippleDistortion quick toggle */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-white/85">水波涟漪特效</div>
                <div className="text-[10px] text-white/45">滑动封面 / 纯净背景</div>
              </div>
              <button
                type="button"
                onClick={() => updateSetting('rippleEnabled', settings.rippleEnabled === false)}
                className={`flex h-5 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
                  settings.rippleEnabled !== false
                    ? 'border-indigo-400/70 bg-indigo-500/80'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <span
                  className={`h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                    settings.rippleEnabled !== false ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Edge Flow Animation Mode */}
            <div>
              <div className="mb-1.5 text-[11px] text-white/55">四边流动光效</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'flow', label: '光团' },
                  { id: 'wave', label: '涌动' },
                  { id: 'breathe', label: '呼吸' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateSetting('edgeGlowStyle', m.id)}
                    className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
                      (settings.edgeGlowStyle || 'flow') === m.id
                        ? 'border-white/30 bg-white/18 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="mt-2">
                <div className="mb-1 flex items-center justify-between text-[10px] text-white/55">
                  <span>流动速度</span>
                  <span className="tabular-nums text-white/80">{(settings.edgeGlowSpeed ?? 1.0).toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="3.0"
                  step="0.1"
                  value={settings.edgeGlowSpeed ?? 1.0}
                  onChange={(e) => updateSetting('edgeGlowSpeed', Number(e.target.value))}
                  className="luma-range w-full"
                />
              </div>
            </div>

            {/* Immersive lyric mode & scale quick adjust */}
            <div>
              <div className="mb-1.5 text-[11px] text-white/55">歌词滚动模式</div>
              <div className="mb-2 grid grid-cols-3 gap-1.5">
                {[
                  { id: 'verci', label: 'Verci' },
                  { id: 'classic', label: '经典' },
                  { id: 'crawl', label: '纵深' },
                ].map((sm) => (
                  <button
                    key={sm.id}
                    type="button"
                    onClick={() => updateSetting('lyricScrollMode', sm.id)}
                    className={`rounded-lg border py-1.5 text-[10px] font-medium transition ${
                      (settings.lyricScrollMode || 'verci') === sm.id
                        ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                    }`}
                  >
                    {sm.label}
                  </button>
                ))}
              </div>
              {(settings.lyricScrollMode || 'verci') === 'verci' && (
                <div className="mb-2">
                  <div className="mb-1 text-[10px] text-white/55">上一句退场走向</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'mist-wave', label: '逐词云雾 · 主打' },
                      { id: 'slide', label: '整句上推' },
                    ].map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => updateSetting('verciTrailStyle', tr.id)}
                        className={`rounded-lg border py-1 text-[10px] font-medium transition ${
                          (settings.verciTrailStyle || 'mist-wave') === tr.id
                            ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                            : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                        }`}
                      >
                        {tr.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="mb-1 text-[11px] text-white/55">字幕断句排版</div>
              <div className="mb-2 grid grid-cols-3 gap-1.5">
                {[
                  { id: 'smart', label: '智能' },
                  { id: 'compact', label: '紧凑' },
                  { id: 'wide', label: '宽屏' },
                ].map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    onClick={() => updateSetting('lyricBreakMode', bm.id)}
                    className={`rounded-lg border py-1 text-[10px] font-medium transition ${
                      (settings.lyricBreakMode || 'smart') === bm.id
                        ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                    }`}
                  >
                    {bm.label}
                  </button>
                ))}
              </div>
              <div className="mb-1.5 text-[11px] text-white/55">歌词图标 & 字号</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'classic', label: '纯净' },
                  { id: 'icon', label: '剪影' },
                  { id: 'emoji', label: 'Emoji' },
                ].map((opt) => {
                  const active =
                    opt.id === 'classic'
                      ? settings.immersiveLyricStyle === 'classic'
                      : (settings.immersiveLyricStyle || 'emoji') === 'emoji' &&
                        (settings.lyricEmojiVariant || 'icon') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        if (opt.id === 'classic') {
                          updateSetting('immersiveLyricStyle', 'classic');
                        } else {
                          updateSetting('immersiveLyricStyle', 'emoji');
                          updateSetting('lyricEmojiVariant', opt.id);
                        }
                      }}
                      className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
                        active
                          ? 'border-white/30 bg-white/18 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2">
                <div className="mb-1 flex items-center justify-between text-[10px] text-white/55">
                  <span>歌词缩放</span>
                  <span className="tabular-nums text-white/80">{Math.round((settings.lyricFontScale || 1.15) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.6"
                  max="2.2"
                  step="0.05"
                  value={settings.lyricFontScale || 1.15}
                  onChange={(e) => updateSetting('lyricFontScale', Number(e.target.value))}
                  className="luma-range w-full"
                />
              </div>
              <div className="mt-2">
                <div className="mb-1 flex items-center justify-between text-[10px] text-white/55">
                  <span>滚动速度</span>
                  <span className="tabular-nums text-white/80">{(settings.verciScrollSpeed ?? 1.0).toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="3.0"
                  step="0.1"
                  value={settings.verciScrollSpeed ?? 1.0}
                  onChange={(e) => updateSetting('verciScrollSpeed', Number(e.target.value))}
                  className="luma-range w-full"
                />
              </div>
              <div className="mt-2">
                <div className="mb-1 text-[10px] text-white/55">抖动样式（海浪为主打）</div>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'wave', label: '海浪' },
                    { id: 'float', label: '微抖' },
                    { id: 'beat', label: '震颤' },
                    { id: 'glitch', label: '故障' },
                  ].map((sk) => (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => {
                        updateSetting('lyricShakeEnabled', true);
                        updateSetting('lyricShakeMode', sk.id);
                      }}
                      className={`rounded-lg border py-1 text-[10px] font-medium transition ${
                        (settings.lyricShakeMode || 'wave') === sk.id
                          ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                      }`}
                    >
                      {sk.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] text-white/55">
                    <span>抖动强度</span>
                    <span className="tabular-nums text-white/80">{Math.round((settings.lyricShakeIntensity ?? 0.65) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="2.0"
                    step="0.05"
                    value={settings.lyricShakeIntensity ?? 0.65}
                    onChange={(e) => updateSetting('lyricShakeIntensity', Number(e.target.value))}
                    className="luma-range w-full"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] text-white/55">
                    <span>抖动速度</span>
                    <span className="tabular-nums text-white/80">{(settings.lyricShakeSpeed ?? 1.0).toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="3.0"
                    step="0.1"
                    value={settings.lyricShakeSpeed ?? 1.0}
                    onChange={(e) => updateSetting('lyricShakeSpeed', Number(e.target.value))}
                    className="luma-range w-full"
                  />
                </div>
              </div>
            </div>

            {/* Darkness & Shimmer Flash quick controls */}
            <div className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] text-white/60">
                  <span>暗部压暗</span>
                  <span className="tabular-nums text-white/80">{Math.round((settings.darknessLevel ?? 0.55) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.95"
                  step="0.05"
                  value={settings.darknessLevel ?? 0.55}
                  onChange={(e) => updateSetting('darknessLevel', Number(e.target.value))}
                  className="luma-range w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                {[
                  { key: 'edgeFlashEnabled', label: '边缘耀斑', def: true },
                  { key: 'lyricShakeEnabled', label: '歌词抖动', def: true },
                ].map((item) => {
                  const on = settings[item.key] ?? item.def;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => updateSetting(item.key, !on)}
                      className={`rounded-lg border py-1 text-[10px] font-medium transition ${
                        on
                          ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                          : 'border-white/10 bg-white/[0.02] text-white/50 hover:bg-white/[0.08]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Thickness */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] text-white/60">
                <span>边框粗细 (Thickness)</span>
                <span className="tabular-nums text-white/80">{settings.edgeGlowThickness ?? 2}px</span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="1"
                value={settings.edgeGlowThickness ?? 2}
                onChange={(e) => updateSetting('edgeGlowThickness', Number(e.target.value))}
                className="luma-range w-full"
              />
            </div>

            {/* Glow / Blur */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] text-white/60">
                <span>柔光扩散 (Blur)</span>
                <span className="tabular-nums text-white/80">{settings.edgeGlowBlur ?? 24}px</span>
              </div>
              <input
                type="range"
                min="4"
                max="64"
                step="2"
                value={settings.edgeGlowBlur ?? 24}
                onChange={(e) => updateSetting('edgeGlowBlur', Number(e.target.value))}
                className="luma-range w-full"
              />
            </div>

            {/* Intensity */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] text-white/60">
                <span>流光亮度</span>
                <span className="tabular-nums text-white/80">{Math.round(settings.edgeGlowIntensity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.2"
                step="0.05"
                value={settings.edgeGlowIntensity}
                onChange={(e) => updateSetting('edgeGlowIntensity', Number(e.target.value))}
                className="luma-range w-full"
              />
            </div>

            {/* Override album color toggle matching Image 2 */}
            <div className="border-t border-white/10 pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-white/80">覆盖封面自动取色</span>
                <button
                  type="button"
                  onClick={() => updateSetting('edgeColorMode', overrideAlbumColor ? 'adaptive' : 'custom')}
                  className={`flex h-5 w-10 items-center rounded-full border p-0.5 transition-colors ${
                    overrideAlbumColor ? 'border-indigo-400/70 bg-indigo-500/80' : 'border-white/15 bg-white/10'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                      overrideAlbumColor ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Dual color preview / pickers (Primary & Secondary) */}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 cursor-pointer hover:border-white/25">
                  <span className="text-[10px] text-white/55">Primary</span>
                  <div
                    className="relative h-11 w-11 overflow-hidden rounded-full ring-2 ring-white/20"
                    style={{
                      background: overrideAlbumColor ? settings.customAccent : palette.primary,
                      boxShadow: `0 0 18px ${overrideAlbumColor ? settings.customAccent : palette.primary}88`,
                    }}
                  >
                    <input
                      type="color"
                      value={overrideAlbumColor ? settings.customAccent : palette.primary}
                      onChange={(e) => {
                        updateSetting('edgeColorMode', 'custom');
                        updateSetting('customAccent', e.target.value);
                      }}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </div>
                </label>

                <label className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 cursor-pointer hover:border-white/25">
                  <span className="text-[10px] text-white/55">Secondary</span>
                  <div
                    className="relative h-11 w-11 overflow-hidden rounded-full ring-2 ring-white/20"
                    style={{
                      background: overrideAlbumColor ? (settings.customSecondary || '#8b5cf6') : palette.secondary,
                      boxShadow: `0 0 18px ${overrideAlbumColor ? (settings.customSecondary || '#8b5cf6') : palette.secondary}88`,
                    }}
                  >
                    <input
                      type="color"
                      value={overrideAlbumColor ? (settings.customSecondary || '#8b5cf6') : palette.secondary}
                      onChange={(e) => {
                        updateSetting('edgeColorMode', 'custom');
                        updateSetting('customSecondary', e.target.value);
                      }}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </div>
                </label>
              </div>
              {!overrideAlbumColor && (
                <button
                  type="button"
                  onClick={() => updateSetting('edgeColorMode', settings.edgeColorMode === 'classic' ? 'adaptive' : 'classic')}
                  className="mt-2 w-full rounded-xl bg-white/[0.05] py-1.5 text-[10px] font-medium text-white/65 hover:bg-white/10 hover:text-white"
                >
                  {settings.edgeColorMode === 'classic' ? '当前：经典蓝紫 · 切回随封面取色' : '当前：已跟随封面自动取色'}
                </button>
              )}
            </div>

            {/* Quick actions */}
            <div className="space-y-1.5 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterImmersive();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-[11px] font-medium text-white/90 transition hover:bg-white/20"
              >
                <MoonStar className="h-3.5 w-3.5" />
                <span>进入沉浸式音乐模式</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullSettings();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] py-2 text-[11px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>完整 Settings</span>
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
