import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Disc3, GripVertical, ListMusic, Play, RotateCcw, Scissors, Trash2, X } from 'lucide-react';
import Shredder from '../reactbits/Shredder.jsx';
import { formatAppLabel, formatTime } from '../../utils/formatTime.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

/**
 * Spotify-style Queue & Recently Played Drawer (modeled after user's Spotify screenshot)
 * integrating React Bits <Shredder /> so users can drag to reorder OR drag a song into
 * the shredder slit at the bottom to remove it from Up Next!
 */
export default function QueueDrawer({
  open,
  track,
  effectiveSource,
  localTracks = [],
  localIndex = 0,
  recentHistory = [],
  customQueue = [],
  palette,
  onPlayLocalIndex,
  onReorderLocal,
  onRemoveCustomItem,
  onReorderCustom,
  onResetCustomQueue,
  onClearHistory,
  onLoadLocalIntoQueue,
  onClose,
}) {
  const { lang, tr } = useI18n();
  const [activeTab, setActiveTab] = useState('queue'); // 'queue' | 'recent'
  const [useShredder, setUseShredder] = useState(true);

  const isLocal = effectiveSource === 'local';

  // Active Up Next items shown inside the queue
  const queueItems = useMemo(() => {
    if (isLocal && localTracks.length > 0) {
      const next = [];
      for (let i = 1; i < localTracks.length; i++) {
        const idx = (localIndex + i) % localTracks.length;
        const t = localTracks[idx];
        next.push({
          id: t.id,
          title: t.title,
          artist: t.artist,
          artwork: null,
          localIdx: idx,
          source: 'local',
        });
      }
      return next;
    }
    return customQueue;
  }, [isLocal, localTracks, localIndex, customQueue]);

  // Shredder works best with up to 6 tactile rows stacked cleanly above the slit
  const shredderItems = useMemo(() => queueItems.slice(0, 6), [queueItems]);

  const handleShred = (item) => {
    if (isLocal) {
      onReorderLocal?.({ removeId: item.id });
    } else {
      onRemoveCustomItem?.(item.id);
    }
  };

  const handleReorder = (nextTop) => {
    if (isLocal) {
      const rest = queueItems.slice(6);
      onReorderLocal?.({ orderedIds: [...nextTop, ...rest].map((x) => x.id) });
    } else {
      const rest = queueItems.slice(6);
      onReorderCustom?.([...nextTop, ...rest]);
    }
  };

  const sourceHint =
    effectiveSource === 'smtc'
      ? tr(
          `來自：${formatAppLabel(track.appId, lang)}（Windows 無法讀取 Spotify 私有待播清單；此處可管理本機/自訂待播，「最近播放」會自動記錄聽過的歌曲）`,
          `来自：${formatAppLabel(track.appId, lang)}（Windows 无法直读 Spotify 私有待播队列；此队列可自由管理本地/自定义待播，且「最近播放」会自动记录 Spotify 听过的每首歌）`,
          `From: ${formatAppLabel(track.appId, lang)} (Windows cannot read Spotify's private queue; manage local/custom items here while Recently Played logs every track)`
        )
      : effectiveSource === 'local'
        ? tr(
            '來自：模式 C 本機曲庫（拖曳排序與移除會實際改變下一首順序）',
            '来自：模式 C 本地曲库（拖拽排序与碎纸删除会真实改变下一首顺序）',
            'From: Mode C Local Library (reordering & removing updates playback order)'
          )
        : tr(
            '來自：範例預覽（可加入本機歌曲或體驗拖曳移除）',
            '来自：示例预览（可添加本地曲库歌曲或体验 Shredder 碎纸移除）',
            'From: Demo Preview (drag to reorder or shred to remove)'
          );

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
            className="glass-panel fixed bottom-4 right-4 top-4 z-50 flex w-[min(410px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl"
          >
            {/* Spotify-style Tabs Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 pt-3.5">
              <div className="flex items-center gap-5">
                {[
                  { id: 'queue', label: tr('佇列', '队列', 'Queue') },
                  { id: 'recent', label: tr('最近播放', '最近播放', 'Recent') },
                ].map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative pb-3 text-sm font-semibold transition ${
                        selected ? 'text-white' : 'text-white/50 hover:text-white/80'
                      }`}
                    >
                      {tab.label}
                      {selected && (
                        <motion.span
                          layoutId="pg-queue-tab-bar"
                          className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-emerald-400"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeTab === 'queue' ? (
              <div className="flex flex-1 flex-col overflow-hidden">
                {/* Now Playing Hero Row (matches user Spotify screenshot green-accented title) */}
                <div className="px-5 pb-3 pt-4">
                  <div className="mb-2 text-[11px] font-semibold tracking-wide text-white/65">
                    {tr('現正播放', '现正播放', 'Now Playing')}
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <img
                      src={track.artwork}
                      alt={track.title}
                      className="h-11 w-11 shrink-0 rounded-xl object-cover shadow"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-emerald-400">
                        {track.title}
                      </div>
                      <div className="truncate text-xs text-white/55">{track.artist}</div>
                    </div>
                  </div>
                </div>

                {/* Up Next Header */}
                <div className="flex items-center justify-between gap-2 border-t border-white/5 px-5 py-2.5">
                  <div className="text-[11px] font-semibold tracking-wide text-white/75">
                    {tr(`下一首播放（${queueItems.length}）`, `下一首播放（${queueItems.length}）`, `Up Next (${queueItems.length})`)}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setUseShredder((v) => !v)}
                      title={tr('切換拖曳碎紙移除 / 一般清單', '切换 Shredder 拖拽碎纸移除 / 普通列表视图', 'Toggle Shredder / list view')}
                      className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                        useShredder
                          ? 'border-orange-400/50 bg-orange-500/20 text-orange-200'
                          : 'border-white/10 bg-white/[0.04] text-white/60 hover:text-white'
                      }`}
                    >
                      <Scissors className="h-2.5 w-2.5" />
                      <span>{useShredder ? tr('碎紙模式', '碎纸模式', 'Shredder') : tr('一般清單', '普通列表', 'List')}</span>
                    </button>
                    {!isLocal && (
                      <button
                        type="button"
                        onClick={onResetCustomQueue}
                        title={tr('還原預設待播清單', '恢复默认待播列表', 'Restore default queue')}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.05] text-white/55 hover:bg-white/15 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-2 text-[10px] leading-relaxed text-white/42">{sourceHint}</div>

                {/* Shredder Interactive Reorder & Drag-to-Delete OR Full Scrollable List */}
                <div className="luma-scroll flex flex-1 flex-col items-center overflow-y-auto px-3 pb-4">
                  {queueItems.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                      <ListMusic className="mb-3 h-8 w-8 text-white/25" />
                      <p className="text-xs font-medium text-white/65">{tr('待播佇列已清空', '待播队列已清空', 'Queue is empty')}</p>
                      <p className="mt-1 text-[11px] text-white/40">{tr('可一鍵載入本機曲庫或還原範例', '可一键载入本地曲库或恢复示例待播', 'Load local tracks or restore demo items')}</p>
                      <div className="mt-4 flex gap-2">
                        {localTracks.length > 0 && (
                          <button
                            type="button"
                            onClick={onLoadLocalIntoQueue}
                            className="rounded-full bg-emerald-500/25 px-3.5 py-1.5 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/35"
                          >
                            {tr('載入本機曲庫', '载入本地曲库', 'Load Local')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onResetCustomQueue}
                          className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-medium text-white/80 hover:bg-white/12"
                        >
                          {tr('還原範例', '恢复待播示例', 'Restore Demo')}
                        </button>
                      </div>
                    </div>
                  ) : useShredder ? (
                    <div className="flex w-full flex-col items-center pt-1">
                      <div className="mb-1 text-[10px] text-white/40">
                        {tr('上下拖動重排 · ', '上下拖动重排 · ', 'Drag to reorder · ')}
                        <span className="text-orange-300/85">
                          {tr('拖入下方碎紙口移除', '拖入下方橙色碎纸口移除', 'Drop into shredder to remove')}
                        </span>
                      </div>
                      <Shredder
                        items={shredderItems}
                        width={364}
                        height={Math.max(360, Math.min(540, shredderItems.length * 60 + 170))}
                        inset={8}
                        gap={7}
                        slitHeight={4}
                        fallHeight={116}
                        feedSpeed={220}
                        bite={16}
                        stripWidth={10}
                        curl={1.05}
                        slitColor={palette?.primary || '#52525b'}
                        color="#f5f5f5"
                        onShred={handleShred}
                        onReorder={handleReorder}
                        renderItem={(item) => (
                          <div className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-[#141622]/95 px-3 py-2 shadow-sm">
                            <GripVertical className="h-3.5 w-3.5 shrink-0 text-white/30" />
                            {item.artwork ? (
                              <img src={item.artwork} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/55">
                                <Disc3 className="h-4 w-4" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-white/92">{item.title}</div>
                              <div className="truncate text-[10px] text-white/50">{item.artist}</div>
                            </div>
                          </div>
                        )}
                      />
                    </div>
                  ) : (
                    <div className="w-full space-y-1.5 px-2 pt-1">
                      {queueItems.map((item) => (
                        <div
                          key={item.id}
                          className="group flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 transition hover:bg-white/[0.08]"
                        >
                          {item.artwork ? (
                            <img src={item.artwork} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/55">
                              <Disc3 className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-white/90">{item.title}</div>
                            <div className="truncate text-[10px] text-white/50">{item.artist}</div>
                          </div>
                          {item.source === 'local' && (
                            <button
                              type="button"
                              onClick={() => onPlayLocalIndex?.(item.localIdx)}
                              title={tr('立即播放', '立即播放', 'Play now')}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/80 opacity-0 transition hover:bg-emerald-500/35 hover:text-white group-hover:opacity-100"
                            >
                              <Play className="h-3 w-3 translate-x-[0.5px] fill-current" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleShred(item)}
                            title={tr('移出佇列', '移出队列', 'Remove')}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-white/40 transition hover:bg-rose-500/25 hover:text-rose-200"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Recently Played Tab (100% real automatic history across SMTC/Local/Demo!) */
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/5 px-5 py-2.5 text-[11px] text-white/60">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3 w-3" />
                    <span>{tr(`自動記錄（${recentHistory.length} 首）`, `自动记录（${recentHistory.length} 首）`, `Auto-saved (${recentHistory.length})`)}</span>
                  </span>
                  {recentHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearHistory}
                      className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[10px] text-white/60 hover:bg-white/15 hover:text-white"
                    >
                      {tr('清空', '清空', 'Clear')}
                    </button>
                  )}
                </div>
                <div className="luma-scroll flex-1 space-y-1.5 overflow-y-auto px-4 py-3">
                  {recentHistory.length === 0 ? (
                    <p className="py-16 text-center text-xs text-white/45">
                      {tr('播放任意歌曲後，這裡會自動記錄聽歌歷史', '播放任意歌曲后，这里会自动记录你的听歌足迹', 'Played tracks appear here automatically')}
                    </p>
                  ) : (
                    recentHistory.map((item) => (
                      <div
                        key={`${item.key}-${item.playedAt}`}
                        className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-white/[0.06]"
                      >
                        {item.artwork ? (
                          <img src={item.artwork} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/50">
                            <Disc3 className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-white/90">{item.title}</div>
                          <div className="truncate text-[10px] text-white/50">{item.artist}</div>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-white/35">
                          {new Date(item.playedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
