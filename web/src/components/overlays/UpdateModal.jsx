import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Download, ExternalLink, Sparkles, X } from 'lucide-react';

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (n <= 0) return '';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
  } catch {
    return '';
  }
}

export default function UpdateModal({
  open,
  updateInfo,
  onDownload,
  onOpenReleasePage,
  onLater,
  onIgnore,
}) {
  if (!updateInfo) return null;
  const sizeLabel = formatBytes(updateInfo.assetSize);
  const dateLabel = formatDate(updateInfo.publishedAt);
  const notes = String(updateInfo.releaseNotes || '').trim() || '本次更新包含体验优化与问题修复。';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onLater}
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative z-10 w-full max-w-[440px] overflow-hidden rounded-3xl border border-white/[0.14] bg-[#0b0e1c]/95 shadow-[0_32px_90px_rgba(0,0,0,0.75)] backdrop-blur-2xl"
          >
            {/* Subtle top luminous wash */}
            <div className="pointer-events-none absolute -top-24 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full bg-indigo-500/25 blur-3xl" />

            <div className="relative px-6 pb-5 pt-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <img
                    src="/lumn-icon.png"
                    alt="Lumn"
                    className="h-12 w-12 rounded-2xl border border-white/10 shadow-[0_8px_24px_rgba(79,118,255,0.28)]"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-indigo-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>发现新版本</span>
                    </div>
                    <h3 className="mt-0.5 text-base font-semibold tracking-tight text-white">
                      {updateInfo.releaseName || `Lumn v${updateInfo.latestVersion}`}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLater}
                  title="关闭"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/45 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Version jump badge */}
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs">
                <span className="rounded-lg bg-white/10 px-2 py-0.5 font-mono text-white/70">
                  v{updateInfo.currentVersion}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-indigo-300" />
                <span className="rounded-lg bg-indigo-500/25 px-2 py-0.5 font-mono font-semibold text-indigo-200 ring-1 ring-indigo-400/40">
                  v{updateInfo.latestVersion}
                </span>
                {(sizeLabel || dateLabel) && (
                  <span className="ml-auto text-[10.5px] text-white/45">
                    {[dateLabel, sizeLabel].filter(Boolean).join(' · ')}
                  </span>
                )}
              </div>

              {/* Release notes */}
              <div className="mt-3.5">
                <div className="mb-1.5 text-[11px] font-medium text-white/55">更新内容</div>
                <div className="luma-scroll max-h-48 overflow-y-auto rounded-2xl border border-white/[0.08] bg-black/35 px-3.5 py-3 text-[12px] leading-relaxed text-white/80 whitespace-pre-wrap">
                  {notes}
                </div>
              </div>

              {updateInfo.assetName && (
                <div className="mt-2.5 truncate text-[10.5px] text-white/45">
                  安装包：{updateInfo.assetName}
                </div>
              )}

              {/* Actions */}
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onDownload?.(updateInfo.downloadUrl)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 via-blue-500 to-violet-500 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(99,102,241,0.38)] transition hover:brightness-110 active:scale-[0.98]"
                >
                  <Download className="h-4 w-4" />
                  <span>下载安装包</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReleasePage?.(updateInfo.releaseUrl)}
                  title="查看 GitHub Release 页面"
                  className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.05] text-white/75 transition hover:bg-white/12 hover:text-white"
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-white/45">
                <button
                  type="button"
                  onClick={onIgnore}
                  className="transition hover:text-white/75"
                >
                  忽略此版本
                </button>
                <button
                  type="button"
                  onClick={onLater}
                  className="transition hover:text-white/80"
                >
                  稍后提醒
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
