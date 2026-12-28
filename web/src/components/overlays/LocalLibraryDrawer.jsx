import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileAudio, Music2, Trash2, UploadCloud, X } from 'lucide-react';
import { formatBytes } from '../../utils/formatTime.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function LocalLibraryDrawer({
  open,
  tracks,
  activeIndex,
  effectiveSource,
  serverOnline,
  onPlayIndex,
  onImportFiles,
  onDeleteTrack,
  onClose,
}) {
  const { tr } = useI18n();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    if (files && files.length > 0) {
      onImportFiles(files, serverOnline);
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
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="glass-panel fixed bottom-4 right-4 top-4 z-50 flex w-[min(430px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {tr('本機曲庫 · 模式 C', '本地曲库 · 模式 C', 'Local Library · Mode C')}
                </h2>
                <p className="text-[11px] text-white/45">
                  {tr('資料夾：', '目录：', 'Folder: ')}
                  <code className="text-white/70">assets/local-music/</code>
                  {tr(' · 支援同名 .lrc 自動綁定', ' · 支持同名 .lrc 自动绑定', ' · Auto-pairs matching .lrc')}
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

            {/* Drag & Drop Upload Zone */}
            <div className="p-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFiles(e.dataTransfer.files);
                }}
                onClick={() => inputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-6 text-center transition ${
                  dragging
                    ? 'border-indigo-400 bg-indigo-500/20'
                    : 'border-white/20 bg-white/[0.03] hover:border-white/35 hover:bg-white/[0.06]'
                }`}
              >
                <UploadCloud className="h-7 w-7 text-indigo-300" />
                <p className="mt-2 text-xs font-medium text-white/85">
                  {tr(
                    '點擊選擇或拖入音訊（MP3 / FLAC / WAV / M4A）及 .lrc 歌詞',
                    '点击选择或拖入音频（MP3 / FLAC / WAV / M4A）及 .lrc 歌词',
                    'Click or drop audio (MP3 / FLAC / WAV / M4A) & .lrc files'
                  )}
                </p>
                <p className="mt-1 text-[10px] text-white/45">
                  {serverOnline
                    ? tr('自動儲存至 assets/local-music/ 並永久入庫', '自动保存到 assets/local-music/ 并永久入库', 'Saved permanently to assets/local-music/')
                    : tr('離線暫時播放', '离线会话临时播放', 'Temporary offline session')}
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  accept=".mp3,.flac,.wav,.ogg,.m4a,.aac,.webm,.lrc"
                  onChange={(e) => {
                    handleFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
            </div>

            {/* Track List */}
            <div className="luma-scroll flex-1 space-y-1.5 overflow-y-auto px-4 pb-5">
              {tracks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-white/45">
                  <Music2 className="h-8 w-8 opacity-40" />
                  <p className="mt-2 text-xs">{tr('尚無本機音樂', '暂无本地音乐', 'No local tracks yet')}</p>
                  <p className="mt-1 text-[11px] text-white/35">
                    {tr('拖入任意歌曲即可啟用真實頻譜與獨立播放', '拖入任意一首歌即可启用真 FFT 音频频谱与独立播放', 'Drop a track to enable local playback & real FFT spectrum')}
                  </p>
                </div>
              ) : (
                tracks.map((t, idx) => {
                  const isCurrent = effectiveSource === 'local' && idx === activeIndex;
                  return (
                    <div
                      key={t.id}
                      className={`group flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition ${
                        isCurrent
                          ? 'border-indigo-400/55 bg-indigo-500/20'
                          : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.07]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onPlayIndex(idx)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300">
                          <FileAudio className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-white">{t.title}</div>
                          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-white/50">
                            <span className="truncate">{t.artist}</span>
                            <span>· {formatBytes(t.size)}</span>
                            {t.hasLrc && (
                              <span className="rounded bg-emerald-500/20 px-1.5 text-emerald-300">LRC</span>
                            )}
                          </div>
                        </div>
                      </button>

                      {!t.temporary && (
                        <button
                          type="button"
                          onClick={() => onDeleteTrack(t.filename)}
                          title={tr('從本機資料夾移除', '从本地目录移除', 'Remove from local folder')}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-white/35 opacity-0 transition hover:bg-rose-500/20 hover:text-rose-300 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
