export function formatTime(ms = 0) {
  const safe = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatClock(date = new Date(), lang = 'zh-TW') {
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  const displayH = h % 12 || 12;
  const locale = lang === 'zh-CN' ? 'zh-CN' : lang === 'en' ? 'en-US' : 'zh-TW';
  return {
    time24: `${String(h).padStart(2, '0')}:${m}`,
    time12: `${displayH}:${m}`,
    dateLabel: date.toLocaleDateString(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }),
  };
}

export function formatAppLabel(appId = '', lang = 'zh-TW') {
  if (!appId) return lang === 'en' ? 'Background Media' : lang === 'zh-CN' ? '后台媒体' : '背景媒體';
  const low = appId.toLowerCase();
  if (low.includes('spotify')) return 'Spotify';
  if (low.includes('chrome')) return 'Chrome';
  if (low.includes('msedge') || low.includes('edge')) return 'Edge';
  if (low.includes('firefox')) return 'Firefox';
  if (low.includes('brave')) return 'Brave';
  if (low.includes('cloudmusic') || low.includes('netease'))
    return lang === 'en' ? 'NetEase Cloud Music' : lang === 'zh-CN' ? '网易云音乐' : '網易雲音樂';
  if (low.includes('qqmusic'))
    return lang === 'en' ? 'QQ Music' : lang === 'zh-CN' ? 'QQ 音乐' : 'QQ 音樂';
  if (low.includes('applemusic') || low.includes('itunes')) return 'Apple Music';
  if (low.includes('vlc')) return 'VLC';
  if (low.includes('foobar')) return 'foobar2000';
  if (low.includes('zunemusic')) return 'Windows Media Player';
  const cleaned = appId.replace(/\.exe$/i, '').split('!')[0];
  return cleaned.length > 22 ? `${cleaned.slice(0, 20)}…` : cleaned;
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
