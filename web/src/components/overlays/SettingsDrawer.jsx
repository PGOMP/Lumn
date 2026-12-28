import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Disc3, ExternalLink, Monitor, RefreshCw, RotateCcw, Sparkles, SunMedium, Type, X } from 'lucide-react';
import { formatAppLabel } from '../../utils/formatTime.js';
import { KEYWORD_RULE_COUNT } from '../../utils/lyricEmoji.js';
import { LANGUAGES, useI18n } from '../../i18n/I18nContext.jsx';

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="min-w-0">
        <div className="text-xs font-medium text-white/90">{label}</div>
        {hint && <div className="text-[10.5px] leading-snug text-white/45">{hint}</div>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`flex h-5 w-9 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
          checked ? 'border-indigo-400/70 bg-indigo-500/85' : 'border-white/15 bg-white/10'
        }`}
      >
        <span
          className={`h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

function Card({ title, badge, children }) {
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
      {title && (
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold tracking-wide text-white/80">{title}</h3>
          {badge && (
            <span className="rounded-full bg-indigo-500/18 px-2 py-0.5 text-[10px] font-medium text-indigo-200/95">
              {badge}
            </span>
          )}
        </div>
      )}
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

function Collapsible({ label, summary, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-white/[0.07] bg-black/20">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-medium text-white/70 transition hover:text-white"
      >
        <span>{label}</span>
        <span className="flex items-center gap-1.5 text-[10px] text-white/45">
          {summary && <span>{summary}</span>}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {open && <div className="space-y-2.5 border-t border-white/[0.06] px-3 pb-3 pt-2.5">{children}</div>}
    </div>
  );
}

function SliderRow({ label, valueLabel, min, max, step, value, onChange }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px] text-white/62">
        <span>{label}</span>
        <span className="tabular-nums text-white/85">{valueLabel}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="luma-range w-full"
      />
    </div>
  );
}

function PillGroup({ options, value, onChange, cols = 3 }) {
  const colClass =
    cols === 2 ? 'grid-cols-2' : cols === 4 ? 'grid-cols-4' : cols === 5 ? 'grid-cols-5' : 'grid-cols-3';
  return (
    <div className={`grid ${colClass} gap-1.5`}>
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
            value === opt.id
              ? 'border-indigo-400/75 bg-indigo-500/25 text-white'
              : 'border-white/10 bg-white/[0.03] text-white/62 hover:bg-white/[0.08] hover:text-white/90'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

const LYRIC_COLOR_PRESETS = [
  { hex: '#eef3fc', name: '冷雾白' },
  { hex: '#f7e2b5', name: '香槟金' },
  { hex: '#c8e4ff', name: '冰川蓝' },
  { hex: '#ffd8e8', name: '樱雾粉' },
  { hex: '#cbf7ea', name: '薄荷玉' },
  { hex: '#ffd09b', name: '琥珀橙' },
];

const TABS = [
  { id: 'lighting', label: '外观', Icon: SunMedium },
  { id: 'lyrics', label: '歌词', Icon: Type },
  { id: 'desktop', label: '桌面', Icon: Monitor },
  { id: 'effects', label: '特效', Icon: Sparkles },
  { id: 'source', label: '音源', Icon: Disc3 },
];

export default function SettingsDrawer({
  open,
  settings,
  dynamicLevel = 0.28,
  songSection = 'verse',
  smartFxMul = 1,
  smartShakeMul = 1,
  updateSetting,
  resetSettings,
  smtcState,
  serverOnline,
  liveAudioActive = false,
  onToggleLiveAudio,
  onSelectSession,
  onOpenPlatforms,
  updater,
  onClose,
}) {
  const { lang, setLang, tr } = useI18n();
  const [activeTab, setActiveTab] = useState('lighting');
  const sessions = smtcState?.sessions || [];
  const desktopApi = typeof window !== 'undefined' ? window.pgDesktop : null;
  const [desktopState, setDesktopState] = useState(null);

  const tabs = [
    { id: 'lighting', label: tr('外觀', '外观', 'Look'), Icon: SunMedium },
    { id: 'lyrics', label: tr('歌詞', '歌词', 'Lyrics'), Icon: Type },
    { id: 'desktop', label: tr('桌面', '桌面', 'Desktop'), Icon: Monitor },
    { id: 'effects', label: tr('特效', '特效', 'Effects'), Icon: Sparkles },
    { id: 'source', label: tr('音源', '音源', 'Audio'), Icon: Disc3 },
  ];

  const lyricColorPresets = [
    { hex: '#eef3fc', name: tr('冷霧白', '冷雾白', 'Mist White') },
    { hex: '#f7e2b5', name: tr('香檳金', '香槟金', 'Champagne') },
    { hex: '#c8e4ff', name: tr('冰川藍', '冰川蓝', 'Ice Blue') },
    { hex: '#ffd8e8', name: tr('櫻霧粉', '樱雾粉', 'Soft Pink') },
    { hex: '#cbf7ea', name: tr('薄荷玉', '薄荷玉', 'Mint') },
    { hex: '#ffd09b', name: tr('琥珀橙', '琥珀橙', 'Amber') },
  ];

  useEffect(() => {
    if (!desktopApi) return;
    desktopApi.getWindowState().then((s) => s && setDesktopState(s));
    const unsub = desktopApi.onWindowState((s) => s && setDesktopState(s));
    return () => unsub && unsub();
  }, [desktopApi]);

  const emojiMax = settings.lyricEmojiMax ?? 2;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '-100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="glass-panel fixed bottom-4 left-4 top-4 z-50 flex w-[min(438px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {tr('設定 · 控制中心', '设置 · 控制中心', 'Settings')}
                </h2>
                <p className="text-[10.5px] text-white/45">
                  {serverOnline
                    ? tr('後端已連線 · SMTC 即時監聽中', '后端已连接 · SMTC 实时监听中', 'Backend connected · SMTC active')
                    : tr('後端未連線（僅本機/範例可用）', '后端未连接（仅本地/示例可用）', 'Offline (local / demo mode)')}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <div className="mr-1 flex rounded-full border border-white/10 bg-black/30 p-0.5">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setLang(l.id)}
                      title={l.label}
                      className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold transition ${
                        lang === l.id
                          ? 'bg-indigo-500/45 text-white'
                          : 'text-white/50 hover:text-white/85'
                      }`}
                    >
                      {l.short}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={resetSettings}
                  title={tr('恢復預設設定', '恢复默认设置', 'Reset to defaults')}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title={tr('關閉', '关闭', 'Close')}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Clean 5-Tab Navigation Bar */}
            <div className="border-b border-white/[0.08] px-4 py-2.5">
              <div className="grid grid-cols-5 gap-1 rounded-2xl border border-white/[0.08] bg-black/30 p-1">
                {tabs.map(({ id, label, Icon }) => {
                  const selected = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10.5px] font-medium transition ${
                        selected
                          ? 'bg-indigo-500/35 text-white ring-1 ring-indigo-400/50'
                          : 'text-white/52 hover:bg-white/5 hover:text-white/85'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Body */}
            <div className="luma-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
              {/* TAB 1: 外觀 */}
              {activeTab === 'lighting' && (
                <>
                  <Card title={tr('動態光效調節', '动态光效调节', 'Dynamic Lighting')} badge={settings.smartDynamicEnabled ? tr('執行中', '运行中', 'On') : tr('已關閉', '已关闭', 'Off')}>
                    <ToggleRow
                      label={tr('依樂曲強弱自動調節', '依乐曲强弱自动调节', 'Adapt to song dynamics')}
                      hint={tr('依整曲音量變化平滑調整背景、閃光與抖動，不改原始滑桿', '按整曲包络与乐段识别自动联动背景、闪光、流光与歌词抖动，不改原始滑块', 'Smoothly scales effects based on song envelope without modifying your sliders')}
                      checked={Boolean(settings.smartDynamicEnabled)}
                      onChange={(v) => updateSetting('smartDynamicEnabled', v)}
                    />
                    {settings.smartDynamicEnabled && (
                      <>
                        <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.06] px-3 py-2">
                          <div className="mb-1.5 flex items-center justify-between text-[11px] text-white/75">
                            <span>
                              {tr('目前段落：', '当前乐段：', 'Section: ')}
                              <strong className="font-semibold text-amber-200">
                                {songSection === 'chorus'
                                  ? tr('高強度段落', '高强度段落', 'High')
                                  : songSection === 'build'
                                    ? tr('過渡推進', '过渡推进', 'Mid')
                                    : tr('舒緩段落', '舒缓段落', 'Low')}
                              </strong>
                            </span>
                            <span className="tabular-nums text-white/90">{Math.round(dynamicLevel * 100)}%</span>
                          </div>
                          <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-sky-300 to-amber-300 transition-[width] duration-300"
                              style={{ width: `${Math.max(4, Math.round(dynamicLevel * 100))}%` }}
                            />
                            <span className="pointer-events-none absolute inset-y-0 left-[34%] w-px bg-white/30" />
                            <span className="pointer-events-none absolute inset-y-0 left-[68%] w-px bg-amber-200/55" />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[10px] tabular-nums text-white/55">
                            <span>{tr('燈光倍率：', '灯光倍率：', 'Light: ')}{smartFxMul.toFixed(2)}x</span>
                            <span>{tr('海浪倍率：', '海浪倍率：', 'Wave: ')}{smartShakeMul.toFixed(2)}x</span>
                          </div>
                        </div>
                        <SliderRow
                          label={tr('動態響應幅度', '动态响应幅度', 'Sensitivity')}
                          valueLabel={`${(settings.smartDynamicSensitivity ?? 1.0).toFixed(1)}x`}
                          min={0.5}
                          max={1.8}
                          step={0.1}
                          value={settings.smartDynamicSensitivity ?? 1.0}
                          onChange={(v) => updateSetting('smartDynamicSensitivity', v)}
                        />
                      </>
                    )}
                  </Card>

                  <Card title={tr('背景氛圍與暗部', '背景氛围与暗部', 'Background & Dimming')}>
                    <PillGroup
                      cols={4}
                      value={settings.backgroundEffect || 'aurora'}
                      onChange={(v) => updateSetting('backgroundEffect', v)}
                      options={[
                        { id: 'aurora', label: tr('極光', '极光', 'Aurora') },
                        { id: 'silk', label: tr('絲綢', '丝绸', 'Silk') },
                        { id: 'obsidian', label: tr('純黑', '纯黑', 'Black') },
                        { id: 'none', label: tr('純淨', '纯净', 'Off') },
                      ]}
                    />
                    {settings.backgroundEffect === 'obsidian' && (
                      <div className="rounded-xl border border-indigo-400/20 bg-black/55 px-3 py-2 text-[10.5px] leading-relaxed text-white/62">
                        {tr(
                          '純黑底色模式：關閉背景霧層，僅保留邊緣光效與隨節拍閃光。',
                          '纯黑底色模式：关闭背景雾层，仅保留四周游走光团与随鼓点闪光。',
                          'Pure black background with background shaders hidden, keeping edge glow and beat flashes.'
                        )}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <SliderRow
                        label={tr('背景濃度', '背景浓度', 'Intensity')}
                        valueLabel={`${Math.round(settings.effectIntensity * 100)}%`}
                        min={0}
                        max={0.85}
                        step={0.02}
                        value={settings.effectIntensity}
                        onChange={(v) => updateSetting('effectIntensity', v)}
                      />
                      <SliderRow
                        label={tr('暗部壓暗', '暗部压暗', 'Dimming')}
                        valueLabel={`${Math.round((settings.darknessLevel ?? 0.58) * 100)}%`}
                        min={0}
                        max={0.95}
                        step={0.05}
                        value={settings.darknessLevel ?? 0.58}
                        onChange={(v) => updateSetting('darknessLevel', v)}
                      />
                    </div>
                  </Card>

                  <Card title={tr('音樂隨動閃光', '音乐随动闪光', 'Beat Light Flash')} badge={tr('鼓點驅動', '鼓点驱动', 'Beat-Synced')}>
                    <ToggleRow
                      label={tr('啟用隨動閃光', '启用随动光瀑闪动', 'Enable beat flash')}
                      checked={settings.lightFlashEnabled !== false}
                      onChange={(v) => updateSetting('lightFlashEnabled', v)}
                    />
                    {settings.lightFlashEnabled !== false && (
                      <>
                        <PillGroup
                          value={settings.lightFlashStyle || 'edges'}
                          onChange={(v) => updateSetting('lightFlashStyle', v)}
                          options={[
                            { id: 'edges', label: tr('四邊光瀑', '四边光瀑', 'Edges') },
                            { id: 'pulse', label: tr('氛圍光場', '氛围光场', 'Pulse') },
                            { id: 'club', label: tr('電音頻閃', '电音频闪', 'Strobe') },
                          ]}
                        />
                        <div className="text-[10px] leading-snug text-white/45">
                          {(settings.lightFlashStyle || 'edges') === 'edges'
                            ? tr('四邊光瀑：從上下左右邊框向內脈衝，中央保持清晰', '四边光瀑：鼓点从上下左右边框向内猛扑，画面中心保持干净', 'Pulses inward from all four edges while keeping the center clean.')
                            : settings.lightFlashStyle === 'pulse'
                              ? tr('氛圍光場：中心擴散雙色光環，無邊框閃爍', '氛围光场：中心扩出电影感双色光环与脉冲波，无刺眼边框爆闪', 'Radial dual-tone center pulse without harsh edge strobes.')
                              : tr('電音頻閃：對角光束隨節拍交替切換並伴隨微閃', '电音频闪：对角角落探照光束随节拍交替切换 + 重拍微白闪光', 'Alternating diagonal corner beams synced to heavy beats.')}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <SliderRow
                            label={tr('閃光強度', '闪光强度', 'Intensity')}
                            valueLabel={`${Math.round((settings.lightFlashIntensity ?? 0.85) * 100)}%`}
                            min={0}
                            max={1.4}
                            step={0.05}
                            value={settings.lightFlashIntensity ?? 0.85}
                            onChange={(v) => updateSetting('lightFlashIntensity', v)}
                          />
                          <SliderRow
                            label={tr('鼓點靈敏度', '鼓点灵敏度', 'Sensitivity')}
                            valueLabel={`${(settings.lightFlashSensitivity ?? 1.0).toFixed(1)}x`}
                            min={0.4}
                            max={2.0}
                            step={0.1}
                            value={settings.lightFlashSensitivity ?? 1.0}
                            onChange={(v) => updateSetting('lightFlashSensitivity', v)}
                          />
                        </div>
                      </>
                    )}
                  </Card>

                  <Card title={tr('四邊流動光效與配色', '四边流动光效 & 主题色', 'Edge Glow & Colors')}>
                    <ToggleRow
                      label={tr('啟用四邊流動光效', '启用四边流动光效', 'Enable edge glow')}
                      checked={settings.edgeGlowEnabled}
                      onChange={(v) => updateSetting('edgeGlowEnabled', v)}
                    />
                    {settings.edgeGlowEnabled && (
                      <>
                        <PillGroup
                          value={settings.edgeGlowStyle || 'flow'}
                          onChange={(v) => updateSetting('edgeGlowStyle', v)}
                          options={[
                            { id: 'flow', label: tr('光團環遊', '光团环游', 'Orbs') },
                            { id: 'wave', label: tr('四邊湧動', '四边涌动', 'Wave') },
                            { id: 'breathe', label: tr('靜謐呼吸', '静谧呼吸', 'Breathe') },
                          ]}
                        />
                        <Collapsible
                          label={tr('光帶進階參數', '光带与耀斑高级参数', 'Advanced edge settings')}
                          summary={`${settings.edgeGlowThickness ?? 2}px · ${Math.round(settings.edgeGlowIntensity * 100)}%`}
                        >
                          <div className="grid grid-cols-2 gap-3">
                            <SliderRow
                              label={tr('流動速度', '流动速度', 'Speed')}
                              valueLabel={`${(settings.edgeGlowSpeed ?? 1.0).toFixed(1)}x`}
                              min={0.2}
                              max={3.0}
                              step={0.1}
                              value={settings.edgeGlowSpeed ?? 1.0}
                              onChange={(v) => updateSetting('edgeGlowSpeed', v)}
                            />
                            <SliderRow
                              label={tr('流光亮度', '流光亮度', 'Brightness')}
                              valueLabel={`${Math.round(settings.edgeGlowIntensity * 100)}%`}
                              min={0}
                              max={1.2}
                              step={0.05}
                              value={settings.edgeGlowIntensity}
                              onChange={(v) => updateSetting('edgeGlowIntensity', v)}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <SliderRow
                              label={tr('光帶粗細', '光带粗细', 'Thickness')}
                              valueLabel={`${settings.edgeGlowThickness ?? 2}px`}
                              min={1}
                              max={10}
                              step={1}
                              value={settings.edgeGlowThickness ?? 2}
                              onChange={(v) => updateSetting('edgeGlowThickness', v)}
                            />
                            <SliderRow
                              label={tr('柔光擴散', '柔光扩散', 'Blur')}
                              valueLabel={`${settings.edgeGlowBlur ?? 24}px`}
                              min={4}
                              max={64}
                              step={2}
                              value={settings.edgeGlowBlur ?? 24}
                              onChange={(v) => updateSetting('edgeGlowBlur', v)}
                            />
                          </div>
                          <ToggleRow
                            label={tr('邊緣白光脈衝', '边缘白炽闪光脉冲', 'White edge pulse')}
                            checked={settings.edgeFlashEnabled !== false}
                            onChange={(v) => updateSetting('edgeFlashEnabled', v)}
                          />
                          {settings.edgeFlashEnabled !== false && (
                            <SliderRow
                              label={tr('脈衝亮度', '脉冲亮度', 'Pulse intensity')}
                              valueLabel={`${Math.round((settings.edgeFlashIntensity ?? 0.62) * 100)}%`}
                              min={0}
                              max={1.2}
                              step={0.05}
                              value={settings.edgeFlashIntensity ?? 0.62}
                              onChange={(v) => updateSetting('edgeFlashIntensity', v)}
                            />
                          )}
                        </Collapsible>
                      </>
                    )}
                    <div className="border-t border-white/[0.08] pt-2">
                      <div className="mb-1.5 text-[11px] text-white/58">{tr('邊緣配色來源', '边缘配色来源', 'Color Source')}</div>
                      <PillGroup
                        value={settings.edgeColorMode}
                        onChange={(v) => updateSetting('edgeColorMode', v)}
                        options={[
                          { id: 'classic', label: tr('經典藍紫', '经典蓝紫', 'Classic') },
                          { id: 'adaptive', label: tr('隨封面取色', '随封面取色', 'Adaptive') },
                          { id: 'custom', label: tr('自訂色', '自定义色', 'Custom') },
                        ]}
                      />
                      {settings.edgeColorMode === 'custom' && (
                        <div className="mt-2 flex items-center gap-3">
                          <input
                            type="color"
                            value={settings.customAccent}
                            onChange={(e) => updateSetting('customAccent', e.target.value)}
                            className="h-8 w-12 cursor-pointer rounded border border-white/20 bg-transparent"
                          />
                          <span className="font-mono text-xs text-white/60">{settings.customAccent}</span>
                        </div>
                      )}
                    </div>
                  </Card>
                </>
              )}

              {/* TAB 2: 歌詞 */}
              {activeTab === 'lyrics' && (
                <>
                  <Card title={tr('全域歌詞字體顏色', '全局歌词字体颜色', 'Global Lyric Color')} badge={tr('含桌面歌詞同步', '全模式 + 桌词同步', 'All Modes')}>
                    <PillGroup
                      value={settings.lyricColorMode || 'classic'}
                      onChange={(v) => updateSetting('lyricColorMode', v)}
                      options={[
                        { id: 'classic', label: tr('冷霧白', '冷雾白', 'White') },
                        { id: 'adaptive', label: tr('隨封面柔染', '随封面柔染', 'Adaptive') },
                        { id: 'custom', label: tr('自訂色', '自定义色', 'Custom') },
                      ]}
                    />
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {lyricColorPresets.map((p) => {
                        const active =
                          (settings.lyricColorMode || 'classic') === 'custom' &&
                          (settings.lyricCustomColor || '').toLowerCase() === p.hex.toLowerCase();
                        return (
                          <button
                            key={p.hex}
                            type="button"
                            onClick={() => {
                              updateSetting('lyricColorMode', 'custom');
                              updateSetting('lyricCustomColor', p.hex);
                            }}
                            title={p.name}
                            className={`h-6 w-6 rounded-full border transition ${
                              active ? 'scale-110 border-white ring-2 ring-indigo-400/70' : 'border-white/25 hover:scale-105'
                            }`}
                            style={{ backgroundColor: p.hex }}
                          />
                        );
                      })}
                      <label
                        title={tr('自訂取色器', '自定义取色器', 'Color picker')}
                        className="flex h-6 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2 text-[10px] text-white/75 hover:bg-white/10"
                      >
                        <input
                          type="color"
                          value={settings.lyricCustomColor || '#f5f8ff'}
                          onChange={(e) => {
                            updateSetting('lyricColorMode', 'custom');
                            updateSetting('lyricCustomColor', e.target.value);
                          }}
                          className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="font-mono">{(settings.lyricCustomColor || '#f5f8ff').toUpperCase()}</span>
                      </label>
                    </div>
                  </Card>

                  <Card title={tr('滾動模式與排版', '滚动模式与排版', 'Layout & Scroll Mode')}>
                    <PillGroup
                      cols={3}
                      value={settings.lyricScrollMode || 'verci'}
                      onChange={(v) => updateSetting('lyricScrollMode', v)}
                      options={[
                        { id: 'verci', label: tr('Verci 逐詞', 'Verci 逐词', 'Verci') },
                        { id: 'classic', label: tr('經典置中', '经典居中', 'Classic') },
                        { id: 'crawl', label: tr('縱深滾動', '纵深滚动', 'Depth') },
                      ]}
                    />
                    <PillGroup
                      value={settings.lyricBreakMode || 'smart'}
                      onChange={(v) => updateSetting('lyricBreakMode', v)}
                      options={[
                        { id: 'smart', label: tr('智慧斷句', '智能断句', 'Smart') },
                        { id: 'compact', label: tr('緊湊多行', '紧凑多行', 'Compact') },
                        { id: 'wide', label: tr('寬螢幕少行', '宽屏少行', 'Wide') },
                      ]}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <SliderRow
                        label={tr('歌詞縮放', '歌词缩放', 'Scale')}
                        valueLabel={`${Math.round((settings.lyricFontScale || 1.15) * 100)}%`}
                        min={0.6}
                        max={2.2}
                        step={0.05}
                        value={settings.lyricFontScale || 1.15}
                        onChange={(v) => updateSetting('lyricFontScale', v)}
                      />
                      <SliderRow
                        label={tr('滾動速度', '滚动速度', 'Scroll Speed')}
                        valueLabel={`${(settings.verciScrollSpeed ?? 1.0).toFixed(1)}x`}
                        min={0.3}
                        max={3.0}
                        step={0.1}
                        value={settings.verciScrollSpeed ?? 1.0}
                        onChange={(v) => updateSetting('verciScrollSpeed', v)}
                      />
                    </div>
                    <Collapsible label={tr('排版與時鐘細節', '排版与时钟细节', 'Typography & Clock')} summary={settings.clockFormat === '24h' ? '24h' : '12h'}>
                      {(settings.lyricScrollMode || 'verci') === 'verci' ? (
                        <>
                          <SliderRow
                            label={tr('逐詞推進節奏', '逐词推进节奏', 'Reveal pacing')}
                            valueLabel={`${Math.round((settings.verciRevealRatio ?? 0.85) * 100)}%`}
                            min={0.45}
                            max={1.0}
                            step={0.05}
                            value={settings.verciRevealRatio ?? 0.85}
                            onChange={(v) => updateSetting('verciRevealRatio', v)}
                          />
                          <ToggleRow
                            label={tr('上一句退場動畫', '上一句退场动画', 'Previous line exit')}
                            checked={settings.verciShowPrevTrail !== false}
                            onChange={(v) => updateSetting('verciShowPrevTrail', v)}
                          />
                          {settings.verciShowPrevTrail !== false && (
                            <PillGroup
                              cols={2}
                              value={settings.verciTrailStyle || 'mist-wave'}
                              onChange={(v) => updateSetting('verciTrailStyle', v)}
                              options={[
                                { id: 'mist-wave', label: tr('逐詞雲霧', '逐词云雾', 'Mist Drift') },
                                { id: 'slide', label: tr('整句上推', '整句上推', 'Slide Up') },
                              ]}
                            />
                          )}
                          <ToggleRow
                            label={tr('英文小寫排版', '英文克制小写排版', 'Lowercase English')}
                            checked={settings.verciLowercase !== false}
                            onChange={(v) => updateSetting('verciLowercase', v)}
                          />
                        </>
                      ) : (
                        <ToggleRow
                          label={tr('大字下方顯示下一句預告', '大字下方显示下一句预告', 'Show next line preview')}
                          checked={settings.showNextLyricInImmersive}
                          onChange={(v) => updateSetting('showNextLyricInImmersive', v)}
                        />
                      )}
                      <SliderRow
                        label={tr('模糊入場強度', '模糊入场强度', 'Blur Amount')}
                        valueLabel={`${settings.lyricBlurAmount}px`}
                        min={0}
                        max={26}
                        step={1}
                        value={settings.lyricBlurAmount}
                        onChange={(v) => updateSetting('lyricBlurAmount', v)}
                      />
                      <div className="flex items-center justify-between text-xs text-white/75">
                        <span>{tr('沉浸模式時鐘制式', '沉浸模式时钟制式', 'Clock Format')}</span>
                        <div className="flex gap-1.5">
                          {['12h', '24h'].map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => updateSetting('clockFormat', fmt)}
                              className={`rounded-lg px-3 py-1 text-[11px] ${
                                settings.clockFormat === fmt ? 'bg-indigo-500/40 text-white' : 'bg-white/10 text-white/60'
                              }`}
                            >
                              {fmt === '12h' ? '12h' : '24h'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </Collapsible>
                  </Card>

                  <Card title={tr('抖動與切句動效', '抖动与切句动效', 'Motion & Transitions')} badge={tr('預設海浪', '默认海浪', 'Wave')}>
                    <ToggleRow
                      label={tr('歌詞停留持續抖動', '歌词停留持续抖动', 'Continuous motion')}
                      checked={settings.lyricShakeEnabled !== false}
                      onChange={(v) => updateSetting('lyricShakeEnabled', v)}
                    />
                    {settings.lyricShakeEnabled !== false && (
                      <>
                        <PillGroup
                          cols={2}
                          value={settings.lyricShakeMode || 'wave'}
                          onChange={(v) => updateSetting('lyricShakeMode', v)}
                          options={[
                            { id: 'wave', label: tr('海浪波浪', '海浪波浪', 'Ocean Wave') },
                            { id: 'float', label: tr('輕盈微抖', '轻盈微抖', 'Float') },
                            { id: 'beat', label: tr('節拍震顫', '节拍震颤', 'Beat Bounce') },
                            { id: 'glitch', label: tr('故障閃抖', '故障闪抖', 'Glitch') },
                          ]}
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <SliderRow
                            label={tr('抖動強度', '抖动强度', 'Strength')}
                            valueLabel={`${Math.round((settings.lyricShakeIntensity ?? 0.65) * 100)}%`}
                            min={0}
                            max={2.0}
                            step={0.05}
                            value={settings.lyricShakeIntensity ?? 0.65}
                            onChange={(v) => updateSetting('lyricShakeIntensity', v)}
                          />
                          <SliderRow
                            label={tr('抖動速度', '抖动速度', 'Speed')}
                            valueLabel={`${(settings.lyricShakeSpeed ?? 1.0).toFixed(1)}x`}
                            min={0.3}
                            max={3.0}
                            step={0.1}
                            value={settings.lyricShakeSpeed ?? 1.0}
                            onChange={(v) => updateSetting('lyricShakeSpeed', v)}
                          />
                        </div>
                      </>
                    )}
                    <Collapsible label={tr('切句動畫與光暈', '切句动画与光晕', 'Line transitions')}>
                      <PillGroup
                        value={settings.lyricTransitionStyle || 'impact'}
                        onChange={(v) => updateSetting('lyricTransitionStyle', v)}
                        options={[
                          { id: 'blur', label: tr('柔霧聚焦', '柔雾聚焦', 'Blur') },
                          { id: 'impact', label: tr('震盪切換', '震荡切换', 'Impact') },
                          { id: 'glitch-cut', label: tr('故障閃切', '故障闪切', 'Glitch Cut') },
                        ]}
                      />
                      <ToggleRow
                        label={tr('切句瞬間閃光', '切句瞬间闪光辉光', 'Flash on line change')}
                        checked={settings.lyricFlashOnChange !== false}
                        onChange={(v) => updateSetting('lyricFlashOnChange', v)}
                      />
                    </Collapsible>
                  </Card>

                  <Card title={tr('Emoji / 圖示混排', 'Emoji / 剪影图标混排', 'Inline Icons & Emoji')} badge={`${KEYWORD_RULE_COUNT}`}>
                    <PillGroup
                      cols={2}
                      value={settings.immersiveLyricStyle || 'emoji'}
                      onChange={(v) => updateSetting('immersiveLyricStyle', v)}
                      options={[
                        { id: 'classic', label: tr('純淨文字', '纯净文字', 'Text Only') },
                        { id: 'emoji', label: tr('混排裝飾', '混排装饰', 'Decorated') },
                      ]}
                    />
                    {(settings.immersiveLyricStyle || 'emoji') === 'emoji' && (
                      <>
                        <PillGroup
                          cols={2}
                          value={settings.lyricEmojiVariant || 'icon'}
                          onChange={(v) => updateSetting('lyricEmojiVariant', v)}
                          options={[
                            { id: 'icon', label: tr('極簡圖示', '极简剪影图标', 'Minimal Icons') },
                            { id: 'emoji', label: tr('彩色 Emoji', '彩色 Emoji', 'Color Emoji') },
                          ]}
                        />
                        <PillGroup
                          cols={5}
                          value={emojiMax >= 99 ? 99 : emojiMax}
                          onChange={(v) => updateSetting('lyricEmojiMax', v)}
                          options={[
                            { id: 1, label: '1' },
                            { id: 2, label: '2' },
                            { id: 3, label: '3' },
                            { id: 5, label: '5' },
                            { id: 99, label: tr('不限', '不限', 'All') },
                          ]}
                        />
                        {emojiMax < 99 && (
                          <SliderRow
                            label={tr('每句最多數量', '每句最多数量', 'Max per line')}
                            valueLabel={`${emojiMax}`}
                            min={1}
                            max={8}
                            step={1}
                            value={emojiMax}
                            onChange={(v) => updateSetting('lyricEmojiMax', v)}
                          />
                        )}
                      </>
                    )}
                  </Card>
                </>
              )}

              {/* TAB 3: 桌面 */}
              {activeTab === 'desktop' && (
                <>
                  <Card title={tr('桌面懸浮歌詞', '桌面悬浮纯歌词', 'Desktop Floating Lyrics')} badge="Ctrl+Shift+L">
                    <div>
                      <div className="mb-1.5 text-[11px] text-white/60">{tr('背景特效', '悬浮歌词背景特效', 'Background Effect')}</div>
                      <PillGroup
                        cols={4}
                        value={settings.desktopLyricsEffect || 'both'}
                        onChange={(v) => updateSetting('desktopLyricsEffect', v)}
                        options={[
                          { id: 'none', label: tr('純淨', '纯净', 'None') },
                          { id: 'visualizer', label: tr('聲紋', '声纹', 'Spectrum') },
                          { id: 'ocean', label: tr('海浪', '海浪', 'Wave') },
                          { id: 'both', label: tr('雙效', '双效', 'Both') },
                        ]}
                      />
                    </div>
                    {(settings.desktopLyricsEffect || 'both') !== 'none' && (
                      <SliderRow
                        label={tr('特效濃度', '特效浓度', 'Effect Strength')}
                        valueLabel={`${Math.round((settings.desktopLyricsEffectIntensity ?? 0.85) * 100)}%`}
                        min={0.2}
                        max={1.5}
                        step={0.05}
                        value={settings.desktopLyricsEffectIntensity ?? 0.85}
                        onChange={(v) => updateSetting('desktopLyricsEffectIntensity', v)}
                      />
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <SliderRow
                        label={tr('字級縮放', '桌词字号', 'Font Scale')}
                        valueLabel={`${Math.round((settings.desktopLyricsFontScale ?? 1.0) * 100)}%`}
                        min={0.7}
                        max={1.6}
                        step={0.05}
                        value={settings.desktopLyricsFontScale ?? 1.0}
                        onChange={(v) => updateSetting('desktopLyricsFontScale', v)}
                      />
                      <SliderRow
                        label={tr('不透明度', '整体透明度', 'Opacity')}
                        valueLabel={`${Math.round((settings.desktopLyricsOpacity ?? 0.98) * 100)}%`}
                        min={0.45}
                        max={1.0}
                        step={0.02}
                        value={settings.desktopLyricsOpacity ?? 0.98}
                        onChange={(v) => updateSetting('desktopLyricsOpacity', v)}
                      />
                    </div>
                    <div>
                      <div className="mb-1.5 text-[11px] text-white/60">
                        {tr('文字陰影（淺色桌布建議「極細清晰」）', '文字描边阴影（浅色壁纸推荐「极细清晰」）', 'Text Shadow')}
                      </div>
                      <PillGroup
                        value={settings.desktopLyricsShadow || 'crisp'}
                        onChange={(v) => updateSetting('desktopLyricsShadow', v)}
                        options={[
                          { id: 'crisp', label: tr('極細清晰', '极细清晰', 'Crisp') },
                          { id: 'glow', label: tr('柔光擴散', '柔光弥散', 'Glow') },
                          { id: 'none', label: tr('無陰影', '纯净无影', 'None') },
                        ]}
                      />
                    </div>
                    <ToggleRow
                      label={tr('顯示下一句小字', '显示下一句小字预告', 'Show next line')}
                      hint={tr('字體顏色自動同步「歌詞 → 全域歌詞字體顏色」', '字体颜色会自动同步「歌词 → 全局字体颜色」', 'Color syncs with Global Lyric Color')}
                      checked={settings.desktopLyricsShowNext !== false}
                      onChange={(v) => updateSetting('desktopLyricsShowNext', v)}
                    />
                  </Card>

                  <Card title={tr('迷你懸浮條', '迷你悬浮条', 'Mini Player')}>
                    <div>
                      <div className="mb-1.5 text-[11px] text-white/60">{tr('外邊緣陰影模式', '外边缘阴影模式', 'Outer Shadow')}</div>
                      <PillGroup
                        value={settings.miniShadowStyle || 'none'}
                        onChange={(v) => updateSetting('miniShadowStyle', v)}
                        options={[
                          { id: 'none', label: tr('純淨無影', '纯净无影', 'None') },
                          { id: 'rim', label: tr('微光邊', '微光边', 'Rim Glow') },
                          { id: 'soft', label: tr('柔和陰影', '柔和暗影', 'Soft') },
                        ]}
                      />
                      <div className="mt-1 text-[10px] text-white/42">
                        {tr('淺色桌布建議「純淨無影」或「微光邊」，避免黑邊', '浅色壁纸推荐使用「纯净无影」或「微光边」，避免周围黑边', 'Use None or Rim Glow on bright wallpapers.')}
                      </div>
                    </div>
                    <SliderRow
                      label={tr('不透明度', '迷你卡片不透明度', 'Opacity')}
                      valueLabel={`${Math.round((settings.miniOpacity ?? 0.92) * 100)}%`}
                      min={0.45}
                      max={1.0}
                      step={0.02}
                      value={settings.miniOpacity ?? 0.92}
                      onChange={(v) => updateSetting('miniOpacity', v)}
                    />
                  </Card>

                  <Card title={tr('視窗與螢幕保護', '窗口与屏保', 'Window & Screensaver')}>
                    {desktopApi && desktopState && (
                      <>
                        <PillGroup
                          value={desktopState.windowMode}
                          onChange={(v) => desktopApi.setWindowMode(v)}
                          options={[
                            { id: 'frameless', label: tr('無邊框', '无缝窗口', 'Frameless') },
                            { id: 'windowed', label: tr('系統邊框', '系统边框', 'Windowed') },
                            { id: 'fullscreen', label: tr('全螢幕 (F11)', '全屏 (F11)', 'Fullscreen') },
                          ]}
                        />
                        <ToggleRow
                          label={tr('主視窗始終置頂', '主窗口始终置顶', 'Always on top')}
                          checked={Boolean(desktopState.alwaysOnTop)}
                          onChange={() => desktopApi.toggleAlwaysOnTop()}
                        />
                      </>
                    )}
                    <div className="flex items-center justify-between text-xs text-white/75">
                      <span>{tr('閒置自動進入沉浸歌詞', '无操作自动进入沉浸模式', 'Auto fullscreen lyrics')}</span>
                      <select
                        value={settings.autoImmersiveSeconds}
                        onChange={(e) => updateSetting('autoImmersiveSeconds', Number(e.target.value))}
                        className="rounded-lg border border-white/15 bg-black/60 px-2.5 py-1 text-xs text-white outline-none"
                      >
                        <option value={0}>{tr('關閉', '关闭', 'Off')}</option>
                        <option value={30}>{tr('30 秒', '30 秒', '30s')}</option>
                        <option value={60}>{tr('1 分鐘', '1 分钟', '1 min')}</option>
                        <option value={180}>{tr('3 分鐘', '3 分钟', '3 min')}</option>
                        <option value={300}>{tr('5 分鐘', '5 分钟', '5 min')}</option>
                      </select>
                    </div>
                    <ToggleRow
                      label={tr('鎖定前提示連按兩下 Esc', '沉浸锁定前提示双击 Esc', 'Confirm before screen lock')}
                      checked={!settings.skipImmersiveLockTip}
                      onChange={(v) => updateSetting('skipImmersiveLockTip', !v)}
                    />
                  </Card>
                </>
              )}

              {/* TAB 4: 特效 */}
              {activeTab === 'effects' && (
                <>
                  <Card title={tr('水波漣漪特效 (RippleDistortion)', '水波涟漪特效 (RippleDistortion)', 'Water Ripple (RippleDistortion)')} badge="WebGL">
                    <ToggleRow
                      label={tr('啟用水波滑動漣漪', '启用水波滑动涟漪', 'Enable water ripple')}
                      hint={tr('滑鼠滑過或點擊封面 / 純淨背景產生折射', '鼠标滑过或点击封面 / 纯净背景产生水波折射', 'Pointer motion or clicks refract the surface')}
                      checked={settings.rippleEnabled !== false}
                      onChange={(v) => updateSetting('rippleEnabled', v)}
                    />
                    {settings.rippleEnabled !== false && (
                      <>
                        <PillGroup
                          value={settings.rippleScope || 'all'}
                          onChange={(v) => updateSetting('rippleScope', v)}
                          options={[
                            { id: 'all', label: tr('全部模式', '全部模式', 'All') },
                            { id: 'cover', label: tr('僅封面', '仅专辑封面', 'Cover Only') },
                            { id: 'pure', label: tr('僅純淨背景', '仅纯净背景', 'Backdrop') },
                          ]}
                        />
                        <PillGroup
                          value={settings.rippleTrigger || 'both'}
                          onChange={(v) => updateSetting('rippleTrigger', v)}
                          options={[
                            { id: 'hover', label: tr('滑過觸發', '悬停滑动', 'Hover') },
                            { id: 'click', label: tr('點擊觸發', '点击涟漪', 'Click') },
                            { id: 'both', label: tr('兩者皆可', '两者皆可', 'Both') },
                          ]}
                        />
                        <Collapsible
                          label={tr('著色器進階參數', '着色器精细参数', 'Shader parameters')}
                          summary={`${(settings.rippleStrength ?? 0.16).toFixed(2)} · ${settings.rippleBrushSize ?? 150}px`}
                        >
                          <div className="grid grid-cols-2 gap-3">
                            <SliderRow
                              label={tr('折射強度', '折射强度', 'Strength')}
                              valueLabel={(settings.rippleStrength ?? 0.16).toFixed(2)}
                              min={0.04}
                              max={0.45}
                              step={0.02}
                              value={settings.rippleStrength ?? 0.16}
                              onChange={(v) => updateSetting('rippleStrength', v)}
                            />
                            <SliderRow
                              label={tr('漩渦焦散', '漩涡焦散', 'Swirl')}
                              valueLabel={(settings.rippleSwirl ?? 0.85).toFixed(2)}
                              min={0}
                              max={2.5}
                              step={0.05}
                              value={settings.rippleSwirl ?? 0.85}
                              onChange={(v) => updateSetting('rippleSwirl', v)}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <SliderRow
                              label={tr('色散強度', '棱镜色散', 'Dispersion')}
                              valueLabel={(settings.rippleDispersion ?? 0.25).toFixed(2)}
                              min={0}
                              max={1.2}
                              step={0.05}
                              value={settings.rippleDispersion ?? 0.25}
                              onChange={(v) => updateSetting('rippleDispersion', v)}
                            />
                            <SliderRow
                              label={tr('高光強度', '水波高光', 'Glint')}
                              valueLabel={(settings.rippleGlint ?? 0.35).toFixed(2)}
                              min={0}
                              max={1}
                              step={0.05}
                              value={settings.rippleGlint ?? 0.35}
                              onChange={(v) => updateSetting('rippleGlint', v)}
                            />
                          </div>
                          <SliderRow
                            label={tr('波紋直徑', '波纹直径', 'Brush Size')}
                            valueLabel={`${settings.rippleBrushSize ?? 150}px`}
                            min={60}
                            max={260}
                            step={10}
                            value={settings.rippleBrushSize ?? 150}
                            onChange={(v) => updateSetting('rippleBrushSize', v)}
                          />
                          <div className="flex items-center justify-between text-[11px] text-white/65">
                            <span>{tr('渲染解析度', '渲染精度', 'Quality')}</span>
                            <div className="flex gap-1">
                              {[
                                { id: 'low', label: tr('低', '低', 'Low') },
                                { id: 'medium', label: tr('中', '中', 'Med') },
                                { id: 'high', label: tr('高', '高', 'High') },
                              ].map((q) => (
                                <button
                                  key={q.id}
                                  type="button"
                                  onClick={() => updateSetting('rippleQuality', q.id)}
                                  className={`rounded-md px-2.5 py-0.5 text-[10px] ${
                                    (settings.rippleQuality || 'medium') === q.id
                                      ? 'bg-indigo-500/45 text-white'
                                      : 'bg-white/10 text-white/60 hover:bg-white/20'
                                  }`}
                                >
                                  {q.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <ToggleRow
                            label={tr('黑白濾鏡 (Grayscale)', '黑白水墨滤镜 (Grayscale)', 'Grayscale')}
                            checked={Boolean(settings.rippleGrayscale)}
                            onChange={(v) => updateSetting('rippleGrayscale', v)}
                          />
                        </Collapsible>
                      </>
                    )}
                  </Card>

                  <Card title={tr('畫面細節', '画面细节', 'Display')}>
                    <PillGroup
                      value={settings.viewMode}
                      onChange={(v) => updateSetting('viewMode', v)}
                      options={[
                        { id: 'minimal', label: tr('極簡懸浮', '极简悬浮', 'Minimal') },
                        { id: 'mirrored', label: tr('展開背景', '镜像背景', 'Backdrop') },
                        { id: 'immersive', label: tr('沉浸歌詞', '沉浸模式', 'Lyrics') },
                      ]}
                    />
                    <ToggleRow
                      label={tr('歌名掃光文字 (ShinyText)', '歌名扫光文字 (ShinyText)', 'Shiny title text')}
                      checked={settings.shinyTitles}
                      onChange={(v) => updateSetting('shinyTitles', v)}
                    />
                    <ToggleRow
                      label={tr('音訊頻譜條', '音频律动频谱条', 'Audio visualizer')}
                      checked={settings.visualizerEnabled}
                      onChange={(v) => updateSetting('visualizerEnabled', v)}
                    />
                  </Card>
                </>
              )}

              {/* TAB 5: 音源 */}
              {activeTab === 'source' && (
                <>
                  <Card title={tr('音源排程（A / B / C）', '音源调度（A / B / C）', 'Audio Source (A / B / C)')}>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'auto', title: tr('自動切換', '智能自动', 'Auto'), desc: tr('B 優先，無歌則範例', 'B 优先，无歌则示例', 'Prefer B, else demo') },
                        { id: 'smtc', title: tr('模式 B · 背景偵測', '模式 B · 后台探测', 'Mode B · System Sync'), desc: tr('自動抓 Spotify / 瀏覽器', '自动抓 Spotify / 浏览器', 'Spotify / browsers') },
                        { id: 'local', title: tr('模式 C · 本機播放', '模式 C · 独立播放', 'Mode C · Local Files'), desc: tr('本機 MP3/FLAC/LRC', '本地 MP3/FLAC/LRC', 'MP3 / FLAC / LRC') },
                        { id: 'demo', title: tr('範例預覽', '示例预览', 'Demo'), desc: tr('內建音軌測試', '内置氛围音轨测试', 'Built-in preview') },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateSetting('sourceMode', opt.id)}
                          className={`rounded-2xl border p-2.5 text-left transition ${
                            settings.sourceMode === opt.id
                              ? 'border-indigo-400/70 bg-indigo-500/20 text-white'
                              : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]'
                          }`}
                        >
                          <div className="text-xs font-semibold">{opt.title}</div>
                          <div className="mt-0.5 text-[10px] text-white/48">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPlatforms();
                      }}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left text-[11px] font-medium text-indigo-300 transition hover:bg-white/[0.08]"
                    >
                      {tr('設定模式 A · 開啟主流音樂平台中心 →', '配置模式 A · 打开主流音乐平台中心 →', 'Configure Mode A · Platform Hub →')}
                    </button>
                  </Card>

                  <Card title={tr('系統音訊與工作階段', '真实系统音频与会话', 'System Audio & Sessions')}>
                    {desktopApi && (
                      <ToggleRow
                        label={tr('桌面端自動同步系統音訊', '桌面端自动同步系统音频', 'Auto-capture system audio')}
                        hint={tr('啟動 Lumn 後自動捕捉系統聲音以驅動頻譜與光效', '启动 Lumn 后静默捕捉系统声音，驱动声纹/海浪/闪光', 'Silently attaches WASAPI audio for visuals')}
                        checked={settings.autoSystemAudioSync !== false}
                        onChange={(v) => updateSetting('autoSystemAudioSync', v)}
                      />
                    )}
                    <button
                      type="button"
                      onClick={onToggleLiveAudio}
                      className={`w-full rounded-xl border py-2 text-[11px] font-medium transition ${
                        liveAudioActive
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/15 bg-white/[0.06] text-white/85 hover:bg-white/12'
                      }`}
                    >
                      {liveAudioActive
                        ? tr('● 系統音訊捕捉已開啟', '● 系统音频捕捉已开启（声纹与闪光正跟真歌跳动）', '● Live system audio active')
                        : tr('開啟系統音訊捕捉', '开启系统音频捕捉（让声纹与闪光真跟 Spotify 跳动）', 'Capture live system audio')}
                    </button>

                    {sessions.length > 0 && (
                      <div className="rounded-xl border border-white/10 bg-black/25 p-2.5">
                        <div className="mb-1.5 text-[10.5px] font-medium text-white/55">
                          {tr('偵測到的背景媒體（點選鎖定）', '检测到的后台媒体会话（点选锁定）', 'Detected media sessions')}
                        </div>
                        <div className="space-y-1">
                          {sessions.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => onSelectSession(s.id)}
                              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                                smtcState.preferredAppId === s.id || (!smtcState.preferredAppId && s.isCurrent)
                                  ? 'bg-indigo-500/25 text-white ring-1 ring-indigo-400/40'
                                  : 'bg-white/5 text-white/70 hover:bg-white/10'
                              }`}
                            >
                              <span className="truncate">{formatAppLabel(s.id, lang)}</span>
                              <span className="ml-2 text-[10px] text-white/50">{s.status}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <SliderRow
                      label={tr('本機音量（模式 C / 範例）', '本地音量（模式 C / 示例音轨）', 'Local / Demo Volume')}
                      valueLabel={`${Math.round(settings.volume * 100)}%`}
                      min={0}
                      max={1}
                      step={0.02}
                      value={settings.volume}
                      onChange={(v) => updateSetting('volume', v)}
                    />
                  </Card>
                </>
              )}
            </div>

            {/* Persistent footer: version badge & manual GitHub update checker */}
            <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-black/25 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src="/lumn-icon.png"
                  alt="Lumn"
                  className="h-6 w-6 shrink-0 rounded-lg border border-white/10"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
                    <span>{updater?.appInfo?.name || 'Lumn'}</span>
                    <span className="font-mono text-[10px] font-normal text-white/50">
                      v{updater?.appInfo?.version || '1.0.3'}
                    </span>
                    {updater?.status === 'available' && (
                      <button
                        type="button"
                        onClick={() => updater?.reopenUpdateModal?.()}
                        className="rounded-full bg-indigo-500/30 px-1.5 py-0.5 text-[9.5px] font-medium text-indigo-200 ring-1 ring-indigo-400/40 transition hover:bg-indigo-500/45"
                      >
                        {tr('新版', '新版', 'New')} v{updater.updateInfo?.latestVersion}
                      </button>
                    )}
                  </div>
                  <div className="truncate text-[9.5px] text-white/40">
                    {updater?.status === 'checking'
                      ? tr('正在檢查更新…', '正在连接 GitHub 检查更新…', 'Checking for updates…')
                      : updater?.status === 'error'
                        ? updater.errorMessage || tr('檢查失敗，點擊重試', '检查失败，点击重试', 'Check failed')
                        : updater?.status === 'up-to-date'
                          ? tr('目前已是最新版本', '当前已是最新版本', 'Up to date')
                          : updater?.appInfo?.repo || 'PGOMP/Lumn'}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={updater?.status === 'checking'}
                  onClick={() => updater?.checkUpdates?.({ manual: true })}
                  className="flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.06] px-2.5 py-1.5 text-[10.5px] font-medium text-white/85 transition hover:bg-white/12 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${updater?.status === 'checking' ? 'animate-spin' : ''}`} />
                  <span>
                    {updater?.status === 'checking'
                      ? tr('檢查中', '检查中', 'Checking')
                      : tr('檢查更新', '检查更新', 'Check Updates')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => updater?.openExternal?.(`https://github.com/${updater?.appInfo?.repo || 'PGOMP/Lumn'}`)}
                  title={tr('開啟 GitHub 儲存庫', '打开 GitHub 仓库', 'Open GitHub Repository')}
                  className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/60 transition hover:bg-white/10 hover:text-white"
                >
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
