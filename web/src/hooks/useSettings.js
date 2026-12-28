import { useEffect, useState } from 'react';

export const DEFAULT_SETTINGS = {
  // Language selection (defaults to Traditional Chinese 'zh-TW')
  language: 'zh-TW', // 'zh-TW' | 'zh-CN' | 'en'
  // Visual presentation
  viewMode: 'minimal', // 'minimal' | 'mirrored' | 'immersive'
  expandedBgStyle: 'ambient', // 'ambient' (无缝柔光大气扩展，适合所有封面) | 'mirrored' (水平镜像，适合风景图)
  edgeGlowEnabled: true,
  edgeGlowIntensity: 0.85,
  edgeGlowThickness: 2, // px filament thickness
  edgeGlowBlur: 24, // px bloom blur
  edgeGlowStyle: 'flow', // 'flow' (四边流光) | 'wave' (光波涌动) | 'breathe' (呼吸光晕)
  edgeGlowSpeed: 1.0, // 0.2 .. 3.0
  edgeFlashEnabled: true, // 边缘白炽脉冲闪光（独立开关）
  edgeFlashIntensity: 0.62,
  edgeColorMode: 'adaptive', // 'adaptive' (随封面取色) | 'classic' | 'custom'
  customAccent: '#3f5eff',
  customSecondary: '#8b5cf6',
  backgroundEffect: 'aurora', // 'none' | 'aurora' | 'silk'
  effectIntensity: 0.34,
  darknessLevel: 0.58, // 0 .. 0.95 (独立暗部压暗强度，越大越接近纯黑 OLED)
  // Music-reactive volumetric light flash (replaces cartoon star particles)
  autoSystemAudioSync: true, // PG 桌面端启动自动静默同步系统音频（驱动声纹与闪光）
  smartDynamicEnabled: false, // 统一智能动态模式：低谷柔收、副歌高潮自动拉满特效与抖动
  smartDynamicSensitivity: 1.0, // 0.5 .. 1.8 动态响应幅度
  lightFlashEnabled: true,
  lightFlashStyle: 'edges', // 'edges' (四边光瀑闪动) | 'pulse' (氛围光场脉冲) | 'club' (炫彩双边频闪)
  lightFlashIntensity: 0.85, // 0 .. 1.4
  lightFlashSensitivity: 1.0, // 0.4 .. 2.0
  // Independent Lyric Shake & Kinetic Transitions
  lyricShakeEnabled: true,
  lyricShakeMode: 'wave', // 'wave' (主打：逐字海浪波纹) | 'float' (轻盈微抖) | 'beat' (节拍震颤) | 'glitch' (故障闪抖)
  lyricShakeIntensity: 0.65, // 0 .. 2.0
  lyricShakeSpeed: 1.0, // 0.3 .. 3.0 (歌词本身抖动速度/频率)
  lyricTransitionStyle: 'impact', // 'blur' (柔雾聚焦) | 'impact' (震荡切换) | 'glitch-cut' (故障闪切)
  lyricFlashOnChange: true, // 切句瞬间微闪光环
  // React Bits RippleDistortion (water ripple displacement on covers & pure modes)
  rippleEnabled: true,
  rippleScope: 'all', // 'all' | 'cover' | 'pure'
  rippleTrigger: 'both', // 'hover' | 'click' | 'both'
  rippleBrushSize: 150,
  rippleStrength: 0.16,
  rippleSwirl: 0.85,
  rippleRings: 4,
  rippleDispersion: 0.25,
  rippleGlint: 0.35,
  rippleGrayscale: false,
  rippleQuality: 'medium', // 'low' | 'medium' | 'high'
  visualizerEnabled: true,
  shinyTitles: true,
  coverHaloIntensity: 0.72,
  showNextLyricInImmersive: true,
  clockFormat: '12h', // '12h' | '24h'
  immersiveLyricStyle: 'emoji', // 'classic' (纯净文字) | 'emoji' (Emoji/剪影图标混排)
  lyricScrollMode: 'verci', // 'verci' (Verci 逐词上推模糊残影) | 'classic' (经典整句居中)
  verciLowercase: true, // Verci 模式下英文小写排版
  verciShowPrevTrail: true, // 上一句上移高斯模糊残影
  verciTrailStyle: 'mist-wave', // 'mist-wave' (主打：逐词云雾弧形上散，复刻 IG Verci) | 'slide' (整句经典上推)
  verciRevealRatio: 0.85, // 逐词浮现占整句时长比例 (0.45 .. 1.0)
  verciScrollSpeed: 1.0, // 0.3 .. 3.0 (歌词上滚与切换速度)
  lyricEmojiVariant: 'icon', // 'icon' (极简剪影图标如 with 👤 you) | 'emoji' (彩色 Emoji)
  lyricEmojiMax: 2, // 1 .. 8 or 99 (不限)
  lyricBreakMode: 'smart', // 'smart' (智能语义断句) | 'compact' (紧凑多行) | 'wide' (宽屏少行)
  lyricFontScale: 1.15,
  lyricBlurAmount: 14,
  lyricOffsetMs: 0,
  // Global lyric font color (syncs across main app, immersive stage, mini & desktop overlay)
  lyricColorMode: 'classic', // 'classic' (冷雾白) | 'adaptive' (随封面柔染) | 'custom' (自定义)
  lyricCustomColor: '#f5f8ff',
  // Mini floating widget appearance (eliminates muddy outer black halo by default)
  miniShadowStyle: 'none', // 'none' (纯净无影) | 'rim' (专辑微光边) | 'soft' (柔和暗影)
  miniOpacity: 0.92, // 0.45 .. 1.0
  // Desktop floating lyrics overlay customization & realistic luxury effects
  desktopLyricsFontScale: 1.0, // 0.7 .. 1.6
  desktopLyricsOpacity: 0.98, // 0.45 .. 1.0
  desktopLyricsShowNext: true,
  desktopLyricsShadow: 'crisp', // 'crisp' (极细清晰) | 'glow' (柔光弥散) | 'none' (纯净无影)
  desktopLyricsEffect: 'both', // 'none' | 'visualizer' (奢华声纹) | 'ocean' (写实海浪) | 'both'
  desktopLyricsEffectIntensity: 0.85, // 0.2 .. 1.5
  // Screensaver / Immersive auto-enter
  autoImmersiveSeconds: 0, // 0 = off, else e.g. 60 / 120 / 300
  exitImmersiveOnMouseMove: false, // false = mouse reveals subtle controls; ESC/button exits
  skipImmersiveLockTip: false, // true = lock immediately without showing double-Esc modal
  // Lyric clip export defaults (universal H.264 High MP4 + WASAPI 32-bit float -> AAC 320k)
  clipCodec: 'mp4', // 'mp4' (H.264 High + AAC 320k) | 'mov' (H.264 High + PCM 24-bit) | 'webm' (VP9 + Opus 256k)
  clipFps: 60, // 30 | 60
  clipBitrateMbps: 24, // 16 | 24 | 32 (raw capture ceiling before ffmpeg x264 master)
  clipFadeInSec: 0.8, // 0 .. 3.0
  clipFadeOutSec: 1.2, // 0 .. 3.5
  clipPadStartSec: 0.4, // 0 .. 2.0
  clipPadEndSec: 0.8, // 0 .. 3.0
  clipNormalizeAudio: true, // linear flat-EQ loudness boost (-14.5 dB mean + -1 dBTP safety limiter)
  clipAutoSeekOnSelect: true, // 点选歌词时立即跳转播放到那一秒方便试听
  // Playback source preference
  sourceMode: 'auto', // 'auto' (B优先，无歌曲则示例) | 'smtc' (B) | 'local' (C) | 'demo'
  autoSwitchToSmtcOnPlay: true,
  volume: 0.75,
};

const STORAGE_KEY = 'pg-music-settings-v1';
const LEGACY_STORAGE_KEY = 'luma-music-stage-settings-v3';

export function useSettings() {
  const [settings, setSettings] = useState(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!saved) return DEFAULT_SETTINGS;
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  return { settings, updateSetting, resetSettings };
}
