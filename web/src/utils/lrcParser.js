/**
 * Parse LRC formatted lyrics into sorted { timeMs, text } entries.
 * Supports multiple timestamps per line, e.g. [00:12.34][01:12.34]Line text
 * Also parses optional [offset:±ms] header.
 */
export function parseLrc(lrcText = '') {
  if (!lrcText || typeof lrcText !== 'string') return { lines: [], offsetMs: 0 };

  let offsetMs = 0;
  const lines = [];
  const rawLines = lrcText.split(/\r?\n/);

  for (const rawLine of rawLines) {
    const offsetMatch = rawLine.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]\s*$/i);
    if (offsetMatch) {
      offsetMs = Number.parseInt(offsetMatch[1], 10) || 0;
      continue;
    }

    const timeTagRegex = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
    const timestamps = [];
    let match;
    while ((match = timeTagRegex.exec(rawLine)) !== null) {
      const min = Number.parseInt(match[1], 10);
      const sec = Number.parseInt(match[2], 10);
      const fracRaw = match[3] || '0';
      const fracMs =
        fracRaw.length === 1
          ? Number.parseInt(fracRaw, 10) * 100
          : fracRaw.length === 2
            ? Number.parseInt(fracRaw, 10) * 10
            : Number.parseInt(fracRaw.slice(0, 3), 10);
      timestamps.push(min * 60000 + sec * 1000 + fracMs);
    }

    if (timestamps.length === 0) continue;
    const text = rawLine.replace(timeTagRegex, '').trim();
    for (const ts of timestamps) {
      lines.push({
        timeMs: Math.max(0, ts + offsetMs),
        text: text || '⋯',
      });
    }
  }

  lines.sort((a, b) => a.timeMs - b.timeMs);
  return { lines, offsetMs };
}

/**
 * Find the active lyric index for the given position in milliseconds.
 */
export function findActiveLyricIndex(lines, positionMs) {
  if (!Array.isArray(lines) || lines.length === 0) return -1;
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].timeMs <= positionMs + 80) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

export function parsePlainLyrics(plainText = '') {
  if (!plainText || typeof plainText !== 'string') return [];
  return plainText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((text, idx) => ({ timeMs: idx * 4000, text, unsynced: true }));
}
