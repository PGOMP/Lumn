import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MoonStar, Settings2, X } from 'lucide-react';
import { LANGUAGES, useI18n } from '../../i18n/I18nContext.jsx';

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
  const { lang, setLang, tr } = useI18n();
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
            <span className="text-xs font-semibold tracking-wide text-white/90">
              {tr('Lumn · 外觀速調', 'Lumn · 外观速调', 'Lumn · Appearance')}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-6 w-6 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="luma-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-xs">
            {/* Compact Language Switcher */}
            <div>
              <div className="mb-1.5 text-[11px] text-white/55">{tr('介面語言', '界面语言', 'Language')}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLang(l.id)}
                    className={`rounded-lg border py-1 text-[10.5px] font-medium transition ${
                      lang === l.id
                        ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                    }`}
                  >
                    {l.id === 'zh-TW' ? '繁體' : l.id === 'zh-CN' ? '简体' : 'EN'}
                  </button>
                ))}
              </div>
            </div>

            {/* Desktop Window Mode */}
            {desktopApi && desktopState && (
              <div>
                <div className="mb-1.5 text-[11px] text-white/55">
                  {tr('視窗模式（桌面端）', '窗口模式（桌面端）', 'Window Mode')}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'frameless', label: tr('無邊框', '无缝', 'Borderless') },
                    { id: 'windowed', label: tr('視窗', '窗口', 'Windowed') },
                    { id: 'fullscreen', label: tr('全螢幕', '全屏', 'Fullscreen') },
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

            {/* Dynamic Lighting Mode */}
            <div className="space-y-2 rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/[0.1] via-indigo-500/[0.08] to-transparent px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-white">
                    {tr('動態光效調節', '动态光效调节', 'Dynamic Lighting')}
                  </div>
                  <div className="text-[10px] text-white/55">
                    {tr('依樂曲強弱自動調整亮度與抖動', '依乐曲强弱自动调整亮度与抖动', 'Scales glow & wave motion with dynamics')}
                  </div>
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
                        {tr('目前段落：', '当前段落：', 'Section: ')}
                        <span className="font-medium text-amber-200">
                          {songSection === 'chorus'
                            ? tr('高強度段落', '高强度段落', 'High')
                            : songSection === 'build'
                              ? tr('過渡推進', '过渡推进', 'Mid')
                              : tr('舒緩段落', '舒缓段落', 'Low')}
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
                      <span>{tr('燈光', '灯光', 'Light')} {smartFxMul.toFixed(2)}x</span>
                      <span>{tr('海浪', '海浪', 'Wave')} {smartShakeMul.toFixed(2)}x</span>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] text-white/60">
                      <span>{tr('動態響應幅度', '动态响应幅度', 'Sensitivity')}</span>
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

            {/* Music-Reactive Light Flash */}
            <div className="space-y-2.5 rounded-2xl border border-indigo-400/30 bg-indigo-500/[0.08] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-white">
                    {tr('音樂隨動閃光', '音乐随动闪光', 'Beat Light Flash')}
                  </div>
                  <div className="text-[10px] text-white/55">
                    {tr('隨鼓點閃動的邊緣光效', '随鼓点闪动的边缘光效', 'Edge pulses synced to beats')}
                  </div>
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
                      { id: 'edges', label: tr('四邊光瀑', '四边光瀑', 'Edges') },
                      { id: 'pulse', label: tr('氛圍光場', '氛围光场', 'Pulse') },
                      { id: 'club', label: tr('電音頻閃', '电音频闪', 'Strobe') },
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
                      <span>{tr('閃光強度', '闪光强度', 'Intensity')}</span>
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
                      ? tr('● 正在即時同步系統音訊', '● 正在实时同步系统音频', '● Syncing Live System Audio')
                      : tr('捕捉系統音訊（讓頻譜與閃光跟真歌跳動）', '捕捉系统音频（让声纹与闪光真跟 Spotify 跳动）', 'Capture System Audio')}
                  </button>
                </>
              )}
            </div>

            {/* Background expand style */}
            <div>
              <div className="mb-1.5 text-[11px] text-white/55">{tr('展開背景風格', '展开背景风格', 'Backdrop Style')}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'ambient', label: tr('漸隱柔光', '无缝柔光', 'Feathered') },
                  { id: 'mirrored', label: tr('鏡像對稱', '镜像对称', 'Mirrored') },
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

            {/* Effect layer */}
            <div>
              <div className="mb-1.5 text-[11px] text-white/55">{tr('背景特效層', 'React Bits 特效层', 'Background Effect')}</div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { id: 'aurora', label: tr('極光', '极光', 'Aurora') },
                  { id: 'silk', label: tr('絲綢', '丝绸', 'Silk') },
                  { id: 'obsidian', label: tr('純黑', '纯黑', 'Black') },
                  { id: 'none', label: tr('純淨', '纯净', 'Off') },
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
                <div className="text-[11px] font-medium text-white/85">{tr('水波漣漪特效', '水波涟漪特效', 'Water Ripple')}</div>
                <div className="text-[10px] text-white/45">{tr('滑動封面 / 純淨背景', '滑动封面 / 纯净背景', 'Hover cover or backdrop')}</div>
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
              <div className="mb-1.5 text-[11px] text-white/55">{tr('四邊流動光效', '四边流动光效', 'Edge Glow')}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'flow', label: tr('光團', '光团', 'Orbs') },
                  { id: 'wave', label: tr('湧動', '涌动', 'Wave') },
                  { id: 'breathe', label: tr('呼吸', '呼吸', 'Breathe') },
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
                  <span>{tr('流動速度', '流动速度', 'Speed')}</span>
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
              <div className="mb-1.5 text-[11px] text-white/55">{tr('歌詞滾動模式', '歌词滚动模式', 'Lyric Mode')}</div>
              <div className="mb-2 grid grid-cols-3 gap-1.5">
                {[
                  { id: 'verci', label: 'Verci' },
                  { id: 'classic', label: tr('經典', '经典', 'Classic') },
                  { id: 'crawl', label: tr('縱深', '纵深', 'Depth') },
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
                  <div className="mb-1 text-[10px] text-white/55">{tr('上一句退場', '上一句退场走向', 'Previous Line Exit')}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'mist-wave', label: tr('逐詞雲霧', '逐词云雾', 'Mist Drift') },
                      { id: 'slide', label: tr('整句上推', '整句上推', 'Slide Up') },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSetting('verciTrailStyle', opt.id)}
                        className={`rounded-lg border py-1 text-[10px] font-medium transition ${
                          (settings.verciTrailStyle || 'mist-wave') === opt.id
                            ? 'border-indigo-400/70 bg-indigo-500/25 text-white'
                            : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.08]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="mb-1 text-[11px] text-white/55">{tr('字幕斷句排版', '字幕断句排版', 'Line Breaking')}</div>
              <div className="mb-2 grid grid-cols-3 gap-1.5">
                {[
                  { id: 'smart', label: tr('智慧', '智能', 'Smart') },
                  { id: 'compact', label: tr('緊湊', '紧凑', 'Compact') },
                  { id: 'wide', label: tr('寬螢幕', '宽屏', 'Wide') },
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
              <div className="mb-1.5 text-[11px] text-white/55">{tr('歌詞圖示與字級', '歌词图标 & 字号', 'Decorations & Scale')}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'classic', label: tr('純淨', '纯净', 'None') },
                  { id: 'icon', label: tr('圖示', '剪影', 'Icons') },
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
                  <span>{tr('歌詞縮放', '歌词缩放', 'Scale')}</span>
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
                  <span>{tr('滾動速度', '滚动速度', 'Scroll Speed')}</span>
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
                <div className="mb-1 text-[10px] text-white/55">{tr('抖動樣式', '抖动样式', 'Motion Style')}</div>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'wave', label: tr('海浪', '海浪', 'Wave') },
                    { id: 'float', label: tr('微抖', '微抖', 'Float') },
                    { id: 'beat', label: tr('震顫', '震颤', 'Beat') },
                    { id: 'glitch', label: tr('故障', '故障', 'Glitch') },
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
                    <span>{tr('強度', '抖动强度', 'Strength')}</span>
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
                    <span>{tr('速度', '抖动速度', 'Speed')}</span>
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
                  <span>{tr('暗部壓暗', '暗部压暗', 'Dimming')}</span>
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
                  { key: 'edgeFlashEnabled', label: tr('邊緣耀斑', '边缘耀斑', 'Edge Pulse'), def: true },
                  { key: 'lyricShakeEnabled', label: tr('歌詞抖動', '歌词抖动', 'Wave Motion'), def: true },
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
                <span>{tr('邊框粗細', '边框粗细', 'Thickness')}</span>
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
                <span>{tr('柔光擴散', '柔光扩散', 'Blur')}</span>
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
                <span>{tr('流光亮度', '流光亮度', 'Glow Brightness')}</span>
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

            {/* Override album color */}
            <div className="border-t border-white/10 pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-white/80">
                  {tr('覆蓋封面自動取色', '覆盖封面自动取色', 'Override Album Color')}
                </span>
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

              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 hover:border-white/25">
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

                <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 hover:border-white/25">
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
                  {settings.edgeColorMode === 'classic'
                    ? tr('目前：經典藍紫 · 切回隨封面取色', '当前：经典蓝紫 · 切回随封面取色', 'Classic · Switch to Adaptive')
                    : tr('目前：已跟隨封面自動取色', '当前：已跟随封面自动取色', 'Adaptive color active')}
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
                <span>{tr('進入沉浸歌詞模式', '进入沉浸歌词模式', 'Fullscreen Lyrics')}</span>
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
                <span>{tr('完整設定', '完整设置', 'Full Settings')}</span>
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
