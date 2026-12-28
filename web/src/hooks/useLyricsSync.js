import { useCallback, useEffect, useMemo, useState } from 'react';
import { findActiveLyricIndex, parseLrc, parsePlainLyrics } from '../utils/lrcParser.js';

export function useLyricsSync({ track, positionMs, offsetMs = 0 }) {
  const [lyricsData, setLyricsData] = useState({
    loading: false,
    found: false,
    source: 'none',
    synced: false,
    lines: [],
    error: null,
  });
  const [manualRefreshKey, setManualRefreshKey] = useState(0);

  const trackKey = track?.key || '';
  const title = track?.title || '';
  const artist = track?.artist || '';
  const album = track?.album || '';
  const durationSec = track?.durationMs ? track.durationMs / 1000 : 0;
  const fileBase = track?.fileBase || '';
  const embeddedLrc = track?.embeddedLrc || null;

  useEffect(() => {
    let cancelled = false;

    if (!title) {
      setLyricsData({ loading: false, found: false, source: 'none', synced: false, lines: [], error: null });
      return;
    }

    // Demo / embedded LRC takes priority immediately
    if (embeddedLrc) {
      const { lines } = parseLrc(embeddedLrc);
      setLyricsData({
        loading: false,
        found: lines.length > 0,
        source: 'embedded',
        synced: true,
        lines,
        error: null,
      });
      return;
    }

    setLyricsData((prev) => ({ ...prev, loading: true, error: null }));

    const params = new URLSearchParams({
      title,
      artist,
      album,
      duration: String(Math.round(durationSec)),
      fileBase,
      ...(manualRefreshKey > 0 ? { force: '1' } : {}),
    });

    fetch(`/api/lyrics?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('歌词服务不可用'))))
      .then((data) => {
        if (cancelled) return;
        if (data.instrumental) {
          setLyricsData({
            loading: false,
            found: true,
            source: data.source || 'lrclib',
            synced: false,
            instrumental: true,
            lines: [{ timeMs: 0, text: '纯音乐 · 静享旋律' }],
            error: null,
          });
        } else if (data.syncedLyrics) {
          const { lines } = parseLrc(data.syncedLyrics);
          setLyricsData({
            loading: false,
            found: lines.length > 0,
            source: data.source || 'lrclib',
            synced: true,
            lines,
            error: null,
          });
        } else if (data.plainLyrics) {
          const lines = parsePlainLyrics(data.plainLyrics);
          setLyricsData({
            loading: false,
            found: lines.length > 0,
            source: data.source || 'lrclib',
            synced: false,
            lines,
            error: null,
          });
        } else {
          setLyricsData({
            loading: false,
            found: false,
            source: data.source || 'lrclib',
            synced: false,
            lines: [],
            error: null,
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLyricsData({
          loading: false,
          found: false,
          source: 'error',
          synced: false,
          lines: [],
          error: err.message,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [trackKey, title, artist, album, fileBase, embeddedLrc, manualRefreshKey]);

  const activeIndex = useMemo(() => {
    if (!lyricsData.synced || lyricsData.lines.length === 0) return -1;
    return findActiveLyricIndex(lyricsData.lines, positionMs + offsetMs);
  }, [lyricsData.synced, lyricsData.lines, positionMs, offsetMs]);

  const refreshLyrics = useCallback(() => {
    setManualRefreshKey((k) => k + 1);
  }, []);

  const applyCustomLrc = useCallback(
    async (lrcContent, saveToServer = true) => {
      const { lines } = parseLrc(lrcContent);
      if (lines.length === 0) {
        throw new Error('未检测到有效时间戳歌词（格式如 [00:12.34] 歌词）');
      }
      setLyricsData({
        loading: false,
        found: true,
        source: 'custom',
        synced: true,
        lines,
        error: null,
      });
      if (saveToServer && (title || fileBase)) {
        await fetch('/api/lyrics/custom', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, artist, fileBase, lrcContent }),
        }).catch(() => {});
      }
    },
    [title, artist, fileBase]
  );

  const prevLine = activeIndex > 0 ? lyricsData.lines[activeIndex - 1] : null;
  const currentLine = activeIndex >= 0 ? lyricsData.lines[activeIndex] : null;
  const nextLine = activeIndex >= 0 && activeIndex + 1 < lyricsData.lines.length ? lyricsData.lines[activeIndex + 1] : null;

  return {
    ...lyricsData,
    activeIndex,
    prevLine,
    currentLine,
    nextLine,
    refreshLyrics,
    applyCustomLrc,
  };
}
