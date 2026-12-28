import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Disc3, ExternalLink, Monitor, RefreshCw, RotateCcw, Sparkles, SunMedium, Type, X } from 'lucide-react';
import { formatAppLabel } from '../../utils/formatTime.js';
import { KEYWORD_RULE_COUNT } from '../../utils/lyricEmoji.js';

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
  const [activeTab, setActiveTab] = useState('lighting');
  const sessions = smtcState?.sessions || [];
  const desktopApi = typeof window !== 'undefined' ? window.pgDesktop : null;
  const [desktopState, setDesktopState] = useState(null);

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
                <h2 className="text-sm font-semibold text-white">Settings · 控制中心</h2>
                <p className="text-[10.5px] text-white/45">
                  {serverOnline ? '后端已连接 · SMTC 实时监听中' : '后端未连接（仅本地/示例可用）'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={resetSettings}
                  title="恢复默认设置"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Clean 5-Tab Navigation Bar */}
            <div className="border-b border-white/[0.08] px-4 py-2.5">
              <div className="grid grid-cols-5 gap-1 rounded-2xl border border-white/[0.08] bg-black/30 p-1">
                {TABS.map(({ id, label, Icon }) => {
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
              {/* TAB 1: 外观 */}
              {activeTab === 'lighting' && (
                <>
                  <Card title="智能动态高潮模式" badge={settings.smartDynamicEnabled ? '运行中' : '已关闭'}>
                    <ToggleRow
                      label="弱段柔收 · 副歌爆发"
                      hint="按整曲包络与乐段识别自动联动背景、闪光、流光与歌词抖动，不改原始滑块"
                      checked={Boolean(settings.smartDynamicEnabled)}
                      onChange={(v) => updateSetting('smartDynamicEnabled', v)}
                    />
                    {settings.smartDynamicEnabled && (
                      <>
                        <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.06] px-3 py-2">
                          <div className="mb-1.5 flex items-center justify-between text-[11px] text-white/75">
                            <span>
                              当前乐段：
                              <strong className="font-semibold text-amber-200">
                                {songSection === 'chorus' ? '副歌高潮' : songSection === 'build' ? '情绪推进' : '舒缓主歌'}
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
                            <span>灯光倍率：{smartFxMul.toFixed(2)}x</span>
                            <span>海浪倍率：{smartShakeMul.toFixed(2)}x</span>
                          </div>
                        </div>
                        <SliderRow
                          label="动态响应幅度"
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

                  <Card title="背景氛围与暗部">
                    <PillGroup
                      cols={4}
                      value={settings.backgroundEffect || 'aurora'}
                      onChange={(v) => updateSetting('backgroundEffect', v)}
                      options={[
                        { id: 'aurora', label: '极光' },
                        { id: 'silk', label: '丝绸' },
                        { id: 'obsidian', label: '纯黑剧场' },
                        { id: 'none', label: '纯净' },
                      ]}
                    />
                    {settings.backgroundEffect === 'obsidian' && (
                      <div className="rounded-xl border border-indigo-400/20 bg-black/55 px-3 py-2 text-[10.5px] leading-relaxed text-white/62">
                        已启用纯 OLED 黑底（参考 Lumn + Verci 暗室氛围）：关闭杂乱背景雾层，仅保留四周游走光团、边框溢光与随鼓点闪光。
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <SliderRow
                        label="背景浓度"
                        valueLabel={`${Math.round(settings.effectIntensity * 100)}%`}
                        min={0}
                        max={0.85}
                        step={0.02}
                        value={settings.effectIntensity}
                        onChange={(v) => updateSetting('effectIntensity', v)}
                      />
                      <SliderRow
                        label="暗部压暗"
                        valueLabel={`${Math.round((settings.darknessLevel ?? 0.58) * 100)}%`}
                        min={0}
                        max={0.95}
                        step={0.05}
                        value={settings.darknessLevel ?? 0.58}
                        onChange={(v) => updateSetting('darknessLevel', v)}
                      />
                    </div>
                  </Card>

                  <Card title="音乐随动闪光" badge="鼓点驱动">
                    <ToggleRow
                      label="启用随动光瀑闪动"
                      checked={settings.lightFlashEnabled !== false}
                      onChange={(v) => updateSetting('lightFlashEnabled', v)}
                    />
                    {settings.lightFlashEnabled !== false && (
                      <>
                        <PillGroup
                          value={settings.lightFlashStyle || 'edges'}
                          onChange={(v) => updateSetting('lightFlashStyle', v)}
                          options={[
                            { id: 'edges', label: '四边光瀑' },
                            { id: 'pulse', label: '氛围光场' },
                            { id: 'club', label: '电音频闪' },
                          ]}
                        />
                        <div className="text-[10px] leading-snug text-white/45">
                          {(settings.lightFlashStyle || 'edges') === 'edges'
                            ? '四边光瀑：鼓点从上下左右边框向内猛扑，画面中心保持干净'
                            : settings.lightFlashStyle === 'pulse'
                              ? '氛围光场：中心扩出电影感双色光环与脉冲波，无刺眼边框爆闪'
                              : '电音频闪：对角角落探照光束随节拍交替切换 + 重拍微白闪光'}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <SliderRow
                            label="闪光强度"
                            valueLabel={`${Math.round((settings.lightFlashIntensity ?? 0.85) * 100)}%`}
                            min={0}
                            max={1.4}
                            step={0.05}
                            value={settings.lightFlashIntensity ?? 0.85}
                            onChange={(v) => updateSetting('lightFlashIntensity', v)}
                          />
                          <SliderRow
                            label="鼓点灵敏度"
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

                  <Card title="四边流动光效 & 主题色">
                    <ToggleRow
                      label="启用四边流动光效"
                      checked={settings.edgeGlowEnabled}
                      onChange={(v) => updateSetting('edgeGlowEnabled', v)}
                    />
                    {settings.edgeGlowEnabled && (
                      <>
                        <PillGroup
                          value={settings.edgeGlowStyle || 'flow'}
                          onChange={(v) => updateSetting('edgeGlowStyle', v)}
                          options={[
                            { id: 'flow', label: '光团环游' },
                            { id: 'wave', label: '四边涌动' },
                            { id: 'breathe', label: '静谧呼吸' },
                          ]}
                        />
                        <Collapsible
                          label="光带与耀斑高级参数"
                          summary={`${settings.edgeGlowThickness ?? 2}px · ${Math.round(settings.edgeGlowIntensity * 100)}%`}
                        >
                          <div className="grid grid-cols-2 gap-3">
                            <SliderRow
                              label="流动速度"
                              valueLabel={`${(settings.edgeGlowSpeed ?? 1.0).toFixed(1)}x`}
                              min={0.2}
                              max={3.0}
                              step={0.1}
                              value={settings.edgeGlowSpeed ?? 1.0}
                              onChange={(v) => updateSetting('edgeGlowSpeed', v)}
                            />
                            <SliderRow
                              label="流光亮度"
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
                              label="光带粗细"
                              valueLabel={`${settings.edgeGlowThickness ?? 2}px`}
                              min={1}
                              max={10}
                              step={1}
                              value={settings.edgeGlowThickness ?? 2}
                              onChange={(v) => updateSetting('edgeGlowThickness', v)}
                            />
                            <SliderRow
                              label="柔光扩散"
                              valueLabel={`${settings.edgeGlowBlur ?? 24}px`}
                              min={4}
                              max={64}
                              step={2}
                              value={settings.edgeGlowBlur ?? 24}
                              onChange={(v) => updateSetting('edgeGlowBlur', v)}
                            />
                          </div>
                          <ToggleRow
                            label="边缘白炽闪光脉冲"
                            checked={settings.edgeFlashEnabled !== false}
                            onChange={(v) => updateSetting('edgeFlashEnabled', v)}
                          />
                          {settings.edgeFlashEnabled !== false && (
                            <SliderRow
                              label="脉冲亮度"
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
                      <div className="mb-1.5 text-[11px] text-white/58">边缘配色来源</div>
                      <PillGroup
                        value={settings.edgeColorMode}
                        onChange={(v) => updateSetting('edgeColorMode', v)}
                        options={[
                          { id: 'classic', label: '经典蓝紫' },
                          { id: 'adaptive', label: '随封面取色' },
                          { id: 'custom', label: '自定义色' },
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

              {/* TAB 2: 歌词 */}
              {activeTab === 'lyrics' && (
                <>
                  <Card title="全局歌词字体颜色" badge="全模式 + 桌词同步">
                    <PillGroup
                      value={settings.lyricColorMode || 'classic'}
                      onChange={(v) => updateSetting('lyricColorMode', v)}
                      options={[
                        { id: 'classic', label: '冷雾白' },
                        { id: 'adaptive', label: '随封面柔染' },
                        { id: 'custom', label: '自定义色' },
                      ]}
                    />
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {LYRIC_COLOR_PRESETS.map((p) => {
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
                        title="自定义取色器"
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

                  <Card title="滚动模式与排版">
                    <PillGroup
                      cols={3}
                      value={settings.lyricScrollMode || 'verci'}
                      onChange={(v) => updateSetting('lyricScrollMode', v)}
                      options={[
                        { id: 'verci', label: 'Verci 逐词' },
                        { id: 'classic', label: '经典居中' },
                        { id: 'crawl', label: '剧场纵深' },
                      ]}
                    />
                    <PillGroup
                      value={settings.lyricBreakMode || 'smart'}
                      onChange={(v) => updateSetting('lyricBreakMode', v)}
                      options={[
                        { id: 'smart', label: '智能断句' },
                        { id: 'compact', label: '紧凑多行' },
                        { id: 'wide', label: '宽屏少行' },
                      ]}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <SliderRow
                        label="歌词缩放"
                        valueLabel={`${Math.round((settings.lyricFontScale || 1.15) * 100)}%`}
                        min={0.6}
                        max={2.2}
                        step={0.05}
                        value={settings.lyricFontScale || 1.15}
                        onChange={(v) => updateSetting('lyricFontScale', v)}
                      />
                      <SliderRow
                        label="滚动速度"
                        valueLabel={`${(settings.verciScrollSpeed ?? 1.0).toFixed(1)}x`}
                        min={0.3}
                        max={3.0}
                        step={0.1}
                        value={settings.verciScrollSpeed ?? 1.0}
                        onChange={(v) => updateSetting('verciScrollSpeed', v)}
                      />
                    </div>
                    <Collapsible label="排版与时钟细节" summary={settings.clockFormat === '24h' ? '24 小时' : '12 小时'}>
                      {(settings.lyricScrollMode || 'verci') === 'verci' ? (
                        <>
                          <SliderRow
                            label="逐词推进节奏"
                            valueLabel={`${Math.round((settings.verciRevealRatio ?? 0.85) * 100)}%`}
                            min={0.45}
                            max={1.0}
                            step={0.05}
                            value={settings.verciRevealRatio ?? 0.85}
                            onChange={(v) => updateSetting('verciRevealRatio', v)}
                          />
                          <ToggleRow
                            label="上一句退场动画"
                            checked={settings.verciShowPrevTrail !== false}
                            onChange={(v) => updateSetting('verciShowPrevTrail', v)}
                          />
                          {settings.verciShowPrevTrail !== false && (
                            <PillGroup
                              cols={2}
                              value={settings.verciTrailStyle || 'mist-wave'}
                              onChange={(v) => updateSetting('verciTrailStyle', v)}
                              options={[
                                { id: 'mist-wave', label: '逐词云雾（主打）' },
                                { id: 'slide', label: '整句上推' },
                              ]}
                            />
                          )}
                          <ToggleRow
                            label="英文克制小写排版"
                            checked={settings.verciLowercase !== false}
                            onChange={(v) => updateSetting('verciLowercase', v)}
                          />
                        </>
                      ) : (
                        <ToggleRow
                          label="大字下方显示下一句预告"
                          checked={settings.showNextLyricInImmersive}
                          onChange={(v) => updateSetting('showNextLyricInImmersive', v)}
                        />
                      )}
                      <SliderRow
                        label="模糊入场强度"
                        valueLabel={`${settings.lyricBlurAmount}px`}
                        min={0}
                        max={26}
                        step={1}
                        value={settings.lyricBlurAmount}
                        onChange={(v) => updateSetting('lyricBlurAmount', v)}
                      />
                      <div className="flex items-center justify-between text-xs text-white/75">
                        <span>沉浸模式时钟制式</span>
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
                              {fmt === '12h' ? '12 小时' : '24 小时'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </Collapsible>
                  </Card>

                  <Card title="抖动与切句动效" badge="主打海浪">
                    <ToggleRow
                      label="歌词停留持续抖动"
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
                            { id: 'wave', label: '海浪波浪（主打）' },
                            { id: 'float', label: '轻盈微抖' },
                            { id: 'beat', label: '节拍震颤' },
                            { id: 'glitch', label: '故障闪抖' },
                          ]}
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <SliderRow
                            label="抖动强度"
                            valueLabel={`${Math.round((settings.lyricShakeIntensity ?? 0.65) * 100)}%`}
                            min={0}
                            max={2.0}
                            step={0.05}
                            value={settings.lyricShakeIntensity ?? 0.65}
                            onChange={(v) => updateSetting('lyricShakeIntensity', v)}
                          />
                          <SliderRow
                            label="抖动速度"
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
                    <Collapsible label="切句动画与光晕">
                      <PillGroup
                        value={settings.lyricTransitionStyle || 'impact'}
                        onChange={(v) => updateSetting('lyricTransitionStyle', v)}
                        options={[
                          { id: 'blur', label: '柔雾聚焦' },
                          { id: 'impact', label: '震荡切换' },
                          { id: 'glitch-cut', label: '故障闪切' },
                        ]}
                      />
                      <ToggleRow
                        label="切句瞬间闪光辉光"
                        checked={settings.lyricFlashOnChange !== false}
                        onChange={(v) => updateSetting('lyricFlashOnChange', v)}
                      />
                    </Collapsible>
                  </Card>

                  <Card title="Emoji / 剪影图标混排" badge={`${KEYWORD_RULE_COUNT} 词库`}>
                    <PillGroup
                      cols={2}
                      value={settings.immersiveLyricStyle || 'emoji'}
                      onChange={(v) => updateSetting('immersiveLyricStyle', v)}
                      options={[
                        { id: 'classic', label: '纯净文字' },
                        { id: 'emoji', label: '混排装饰' },
                      ]}
                    />
                    {(settings.immersiveLyricStyle || 'emoji') === 'emoji' && (
                      <>
                        <PillGroup
                          cols={2}
                          value={settings.lyricEmojiVariant || 'icon'}
                          onChange={(v) => updateSetting('lyricEmojiVariant', v)}
                          options={[
                            { id: 'icon', label: '极简剪影图标' },
                            { id: 'emoji', label: '彩色 Emoji' },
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
                            { id: 99, label: '不限' },
                          ]}
                        />
                        {emojiMax < 99 && (
                          <SliderRow
                            label="每句最多数量"
                            valueLabel={`${emojiMax} 个`}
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

              {/* TAB 3: 桌面（迷你悬浮条 + 桌面悬浮歌词 + 窗口与屏保） */}
              {activeTab === 'desktop' && (
                <>
                  <Card title="桌面悬浮纯歌词" badge="快捷键 Ctrl+Shift+L">
                    <div>
                      <div className="mb-1.5 text-[11px] text-white/60">悬浮歌词奢华背景特效</div>
                      <PillGroup
                        cols={4}
                        value={settings.desktopLyricsEffect || 'both'}
                        onChange={(v) => updateSetting('desktopLyricsEffect', v)}
                        options={[
                          { id: 'none', label: '纯净' },
                          { id: 'visualizer', label: '声纹' },
                          { id: 'ocean', label: '海浪' },
                          { id: 'both', label: '双效' },
                        ]}
                      />
                    </div>
                    {(settings.desktopLyricsEffect || 'both') !== 'none' && (
                      <SliderRow
                        label="特效浓度（声纹 / 写实海浪）"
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
                        label="桌词字号"
                        valueLabel={`${Math.round((settings.desktopLyricsFontScale ?? 1.0) * 100)}%`}
                        min={0.7}
                        max={1.6}
                        step={0.05}
                        value={settings.desktopLyricsFontScale ?? 1.0}
                        onChange={(v) => updateSetting('desktopLyricsFontScale', v)}
                      />
                      <SliderRow
                        label="整体透明度"
                        valueLabel={`${Math.round((settings.desktopLyricsOpacity ?? 0.98) * 100)}%`}
                        min={0.45}
                        max={1.0}
                        step={0.02}
                        value={settings.desktopLyricsOpacity ?? 0.98}
                        onChange={(v) => updateSetting('desktopLyricsOpacity', v)}
                      />
                    </div>
                    <div>
                      <div className="mb-1.5 text-[11px] text-white/60">文字描边阴影（浅色壁纸推荐「极细清晰」）</div>
                      <PillGroup
                        value={settings.desktopLyricsShadow || 'crisp'}
                        onChange={(v) => updateSetting('desktopLyricsShadow', v)}
                        options={[
                          { id: 'crisp', label: '极细清晰' },
                          { id: 'glow', label: '柔光弥散' },
                          { id: 'none', label: '纯净无影' },
                        ]}
                      />
                    </div>
                    <ToggleRow
                      label="显示下一句小字预告"
                      hint="字体颜色会自动同步「歌词 → 全局字体颜色」"
                      checked={settings.desktopLyricsShowNext !== false}
                      onChange={(v) => updateSetting('desktopLyricsShowNext', v)}
                    />
                  </Card>

                  <Card title="迷你悬浮条（Mini Player）">
                    <div>
                      <div className="mb-1.5 text-[11px] text-white/60">外边缘阴影模式</div>
                      <PillGroup
                        value={settings.miniShadowStyle || 'none'}
                        onChange={(v) => updateSetting('miniShadowStyle', v)}
                        options={[
                          { id: 'none', label: '纯净无影' },
                          { id: 'rim', label: '微光边' },
                          { id: 'soft', label: '柔和暗影' },
                        ]}
                      />
                      <div className="mt-1 text-[10px] text-white/42">
                        浅色壁纸推荐使用「纯净无影」或「微光边」，彻底避免周围黑影黑边
                      </div>
                    </div>
                    <SliderRow
                      label="迷你卡片不透明度"
                      valueLabel={`${Math.round((settings.miniOpacity ?? 0.92) * 100)}%`}
                      min={0.45}
                      max={1.0}
                      step={0.02}
                      value={settings.miniOpacity ?? 0.92}
                      onChange={(v) => updateSetting('miniOpacity', v)}
                    />
                  </Card>

                  <Card title="窗口与屏保">
                    {desktopApi && desktopState && (
                      <>
                        <PillGroup
                          value={desktopState.windowMode}
                          onChange={(v) => desktopApi.setWindowMode(v)}
                          options={[
                            { id: 'frameless', label: '无缝窗口' },
                            { id: 'windowed', label: '系统边框' },
                            { id: 'fullscreen', label: '全屏 (F11)' },
                          ]}
                        />
                        <ToggleRow
                          label="主窗口始终置顶"
                          checked={Boolean(desktopState.alwaysOnTop)}
                          onChange={() => desktopApi.toggleAlwaysOnTop()}
                        />
                      </>
                    )}
                    <div className="flex items-center justify-between text-xs text-white/75">
                      <span>无操作自动进入沉浸模式</span>
                      <select
                        value={settings.autoImmersiveSeconds}
                        onChange={(e) => updateSetting('autoImmersiveSeconds', Number(e.target.value))}
                        className="rounded-lg border border-white/15 bg-black/60 px-2.5 py-1 text-xs text-white outline-none"
                      >
                        <option value={0}>关闭</option>
                        <option value={30}>30 秒</option>
                        <option value={60}>1 分钟</option>
                        <option value={180}>3 分钟</option>
                        <option value={300}>5 分钟</option>
                      </select>
                    </div>
                    <ToggleRow
                      label="沉浸锁定前提示双击 Esc"
                      checked={!settings.skipImmersiveLockTip}
                      onChange={(v) => updateSetting('skipImmersiveLockTip', !v)}
                    />
                  </Card>
                </>
              )}

              {/* TAB 4: 特效 */}
              {activeTab === 'effects' && (
                <>
                  <Card title="水波涟漪特效（RippleDistortion）" badge="WebGL">
                    <ToggleRow
                      label="启用水波滑动涟漪"
                      hint="鼠标滑过或点击封面 / 纯净背景产生水波折射"
                      checked={settings.rippleEnabled !== false}
                      onChange={(v) => updateSetting('rippleEnabled', v)}
                    />
                    {settings.rippleEnabled !== false && (
                      <>
                        <PillGroup
                          value={settings.rippleScope || 'all'}
                          onChange={(v) => updateSetting('rippleScope', v)}
                          options={[
                            { id: 'all', label: '全部模式' },
                            { id: 'cover', label: '仅专辑封面' },
                            { id: 'pure', label: '仅纯净背景' },
                          ]}
                        />
                        <PillGroup
                          value={settings.rippleTrigger || 'both'}
                          onChange={(v) => updateSetting('rippleTrigger', v)}
                          options={[
                            { id: 'hover', label: '悬停滑动' },
                            { id: 'click', label: '点击涟漪' },
                            { id: 'both', label: '两者皆可' },
                          ]}
                        />
                        <Collapsible
                          label="着色器精细参数"
                          summary={`强度 ${(settings.rippleStrength ?? 0.16).toFixed(2)} · 直径 ${settings.rippleBrushSize ?? 150}px`}
                        >
                          <div className="grid grid-cols-2 gap-3">
                            <SliderRow
                              label="折射强度"
                              valueLabel={(settings.rippleStrength ?? 0.16).toFixed(2)}
                              min={0.04}
                              max={0.45}
                              step={0.02}
                              value={settings.rippleStrength ?? 0.16}
                              onChange={(v) => updateSetting('rippleStrength', v)}
                            />
                            <SliderRow
                              label="漩涡焦散"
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
                              label="棱镜色散"
                              valueLabel={(settings.rippleDispersion ?? 0.25).toFixed(2)}
                              min={0}
                              max={1.2}
                              step={0.05}
                              value={settings.rippleDispersion ?? 0.25}
                              onChange={(v) => updateSetting('rippleDispersion', v)}
                            />
                            <SliderRow
                              label="水波高光"
                              valueLabel={(settings.rippleGlint ?? 0.35).toFixed(2)}
                              min={0}
                              max={1}
                              step={0.05}
                              value={settings.rippleGlint ?? 0.35}
                              onChange={(v) => updateSetting('rippleGlint', v)}
                            />
                          </div>
                          <SliderRow
                            label="波纹直径"
                            valueLabel={`${settings.rippleBrushSize ?? 150}px`}
                            min={60}
                            max={260}
                            step={10}
                            value={settings.rippleBrushSize ?? 150}
                            onChange={(v) => updateSetting('rippleBrushSize', v)}
                          />
                          <div className="flex items-center justify-between text-[11px] text-white/65">
                            <span>渲染精度</span>
                            <div className="flex gap-1">
                              {[
                                { id: 'low', label: '低' },
                                { id: 'medium', label: '中' },
                                { id: 'high', label: '高' },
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
                            label="黑白水墨滤镜 (Grayscale)"
                            checked={Boolean(settings.rippleGrayscale)}
                            onChange={(v) => updateSetting('rippleGrayscale', v)}
                          />
                        </Collapsible>
                      </>
                    )}
                  </Card>

                  <Card title="画面细节">
                    <PillGroup
                      value={settings.viewMode}
                      onChange={(v) => updateSetting('viewMode', v)}
                      options={[
                        { id: 'minimal', label: '极简悬浮' },
                        { id: 'mirrored', label: '镜像背景' },
                        { id: 'immersive', label: '沉浸模式' },
                      ]}
                    />
                    <ToggleRow
                      label="歌名扫光文字 (ShinyText)"
                      checked={settings.shinyTitles}
                      onChange={(v) => updateSetting('shinyTitles', v)}
                    />
                    <ToggleRow
                      label="音频律动频谱条"
                      checked={settings.visualizerEnabled}
                      onChange={(v) => updateSetting('visualizerEnabled', v)}
                    />
                  </Card>
                </>
              )}

              {/* TAB 5: 音源 */}
              {activeTab === 'source' && (
                <>
                  <Card title="音源调度（A / B / C）">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'auto', title: '智能自动', desc: 'B 优先，无歌则示例' },
                        { id: 'smtc', title: '模式 B · 后台探测', desc: '自动抓 Spotify / 浏览器' },
                        { id: 'local', title: '模式 C · 独立播放', desc: '本地 MP3/FLAC/LRC' },
                        { id: 'demo', title: '示例预览', desc: '内置氛围音轨测试' },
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
                      配置模式 A · 打开主流音乐平台中心 →
                    </button>
                  </Card>

                  <Card title="真实系统音频与会话">
                    {desktopApi && (
                      <ToggleRow
                        label="桌面端自动同步系统音频"
                        hint="启动 Lumn 后静默捕捉系统声音，驱动声纹/海浪/闪光/高潮检测"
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
                        ? '● 系统音频捕捉已开启（声纹与闪光正跟真歌跳动）'
                        : '开启系统音频捕捉（让声纹与闪光真跟 Spotify 跳动）'}
                    </button>

                    {sessions.length > 0 && (
                      <div className="rounded-xl border border-white/10 bg-black/25 p-2.5">
                        <div className="mb-1.5 text-[10.5px] font-medium text-white/55">
                          检测到的后台媒体会话（点选锁定）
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
                              <span className="truncate">{formatAppLabel(s.id)}</span>
                              <span className="ml-2 text-[10px] text-white/50">{s.status}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <SliderRow
                      label="本地音量（模式 C / 示例音轨）"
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

            {/* Slim persistent footer: version badge & manual GitHub update checker */}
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
                      v{updater?.appInfo?.version || '1.0.1'}
                    </span>
                    {updater?.status === 'available' && (
                      <button
                        type="button"
                        onClick={() => updater?.reopenUpdateModal?.()}
                        className="rounded-full bg-indigo-500/30 px-1.5 py-0.5 text-[9.5px] font-medium text-indigo-200 ring-1 ring-indigo-400/40 transition hover:bg-indigo-500/45"
                      >
                        有新版 v{updater.updateInfo?.latestVersion}
                      </button>
                    )}
                  </div>
                  <div className="truncate text-[9.5px] text-white/40">
                    {updater?.status === 'checking'
                      ? '正在连接 GitHub 检查更新…'
                      : updater?.status === 'error'
                        ? updater.errorMessage || '检查失败，点击重试'
                        : updater?.status === 'up-to-date'
                          ? '当前已是最新版本'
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
                  <span>{updater?.status === 'checking' ? '检查中' : '检查更新'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updater?.openExternal?.(`https://github.com/${updater?.appInfo?.repo || 'PGOMP/Lumn'}`)}
                  title="打开 GitHub 仓库"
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
