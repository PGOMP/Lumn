import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ExternalLink, Plug, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.jsx';

function PlatformLogo({ id, color }) {
  switch (id) {
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill={color}>
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.62.62 0 0 1-.86.2c-2.36-1.44-5.32-1.76-8.82-.96a.62.62 0 1 1-.28-1.22c3.82-.87 7.1-.5 9.75 1.12a.62.62 0 0 1 .21.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.7-1.66-6.82-2.14-10.01-1.17a.78.78 0 0 1-.46-1.49c3.64-1.1 8.17-.57 11.28 1.34.36.22.48.7.26 1.06zm.11-2.83C14.68 8.95 9.35 8.77 6.27 9.7a.94.94 0 0 1-.55-1.8c3.54-1.07 9.42-.86 13.14 1.35a.94.94 0 0 1-.95 1.62z" />
        </svg>
      );
    case 'youtube-music':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6">
          <circle cx="12" cy="12" r="10" fill={color} />
          <circle cx="12" cy="12" r="6.2" fill="none" stroke="#fff" strokeWidth="1.3" />
          <polygon points="10.2,9 15.6,12 10.2,15" fill="#fff" />
        </svg>
      );
    case 'apple-music':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill={color}>
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.2 5.4v7.1a2.1 2.1 0 1 1-1.4-2v-3.5l-4.6 1v5.5a2.1 2.1 0 1 1-1.4-2V8.6c0-.4.28-.74.67-.82l5.8-1.24c.51-.11.93.28.93.86z" />
        </svg>
      );
    case 'netease':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6">
          <circle cx="12" cy="12" r="10" fill={color} />
          <path
            d="M14.2 6.8c-1.8-.3-3.1.8-2.9 2.4.1.9.7 1.7 1.5 2.2 1.2.7 1.6 1.8.9 2.8-.6.9-2 1.1-3 .5-1.1-.6-1.5-2.1-.9-3.3.5-1.1 1.7-1.6 2.8-1.3"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'qq-music':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6">
          <circle cx="12" cy="12" r="10" fill={color} />
          <path d="M9.5 16.2a2.2 2.2 0 1 1 1.5-2.1V8.6l5-1.2v6.1a2.2 2.2 0 1 1-1.5-2.1V9.3l-2 .5v6.4h-3z" fill="#fff" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill={color}>
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-5 13v-3h1.2v3H7zm2.2 0V9.5h1.2V15H9.2zm2.2 0V8.2h1.2V15h-1.2zm2.2 0v-5.2h1.4a2.3 2.3 0 0 1 0 4.6h-1.4z" />
        </svg>
      );
  }
}

export default function PlatformHubModal({ open, onClose, onUseSmtcSession }) {
  const { tr } = useI18n();
  const [platforms, setPlatforms] = useState([]);
  const [selectedInfo, setSelectedInfo] = useState(null);

  useEffect(() => {
    if (!open) return;
    fetch('/api/platforms')
      .then((r) => r.json())
      .then((d) => setPlatforms(d.platforms || []))
      .catch(() => {});
  }, [open]);

  const handleConnect = async (platform) => {
    try {
      const resp = await fetch(`/api/platforms/${platform.id}/connect`, { method: 'POST' });
      const info = await resp.json();
      setSelectedInfo({ ...platform, ...info });
    } catch {
      setSelectedInfo({ ...platform, message: platform.apiNote });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm"
          />
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="glass-panel pointer-events-auto flex max-h-[86vh] w-[min(640px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {tr('主流音樂平台中心 · 模式 A 預留接口', '主流音乐平台中心 · 模式 A 预留接口', 'Music Platforms · Mode A Slots')}
                </h2>
                <p className="mt-0.5 text-xs text-white/50">
                  {tr(
                    '點選圖示可喚起平台並檢視狀態；在平台播歌時，模式 B 會自動接管同步。',
                    '点选图标即可唤起平台并查看接口状态；目前只要在平台播歌，模式 B 就会自动接管同步。',
                    'Click a platform to launch it; Mode B automatically syncs active playback.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="luma-scroll overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {platforms.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleConnect(p)}
                    className={`group flex flex-col items-start gap-2.5 rounded-2xl border p-4 text-left transition-all ${
                      selectedInfo?.id === p.id
                        ? 'border-indigo-400/70 bg-indigo-500/15'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <PlatformLogo id={p.id} color={p.accent} />
                      {p.detectedViaSmtc && (
                        <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          {tr('執行中', '运行中', 'Active')}
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">{p.name}</div>
                      <div className="mt-0.5 text-[10px] text-white/45">
                        {p.detectedViaSmtc
                          ? tr('已透過模式 B 自動關聯', '已通过模式 B 自动关联', 'Linked via Mode B')
                          : tr('接口槽位已就緒', '接口槽位已就绪', 'Slot ready')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {selectedInfo && (
                <div className="mt-5 rounded-2xl border border-white/10 bg-black/40 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <PlatformLogo id={selectedInfo.id} color={selectedInfo.accent} />
                      <div>
                        <div className="text-sm font-semibold text-white">{selectedInfo.name}</div>
                        <div className="text-[11px] text-white/45">
                          {tr('回呼槽位：', '回调槽位：', 'Callback: ')}
                          <code className="text-white/75">{selectedInfo.authConfig?.redirectPath}</code>
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-medium text-indigo-300">
                      <Plug className="mr-1 inline h-3 w-3" />
                      {tr('API 接口預留', 'API 接口预留', 'API Slot')}
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-white/70">{selectedInfo.message || selectedInfo.apiNote}</p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={selectedInfo.launchUrl || selectedInfo.webUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black transition hover:bg-white/90"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {tr('開啟網頁版', '打开网页端', 'Open Web Player')}
                    </a>
                    {selectedInfo.desktopProtocol && (
                      <a
                        href={selectedInfo.desktopProtocol}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                      >
                        {tr('喚起桌面用戶端', '唤起桌面客户端', 'Open Desktop App')}
                      </a>
                    )}
                    {selectedInfo.smtcSession && (
                      <button
                        type="button"
                        onClick={() => {
                          onUseSmtcSession(selectedInfo.smtcSession.id);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/25 px-4 py-1.5 text-xs font-medium text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/35"
                      >
                        {tr('立即切換同步此工作階段', '立即切换同步此会话', 'Switch to This Session')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
