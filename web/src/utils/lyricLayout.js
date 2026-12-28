/**
 * Universal multilingual lyric tokenizer & aesthetic line-breaking engine.
 * Properly handles:
 *  - Pure Chinese / Japanese / Korean (CJK)
 *  - Pure English / Latin / accented European languages
 *  - Mixed CJK + English (never strips English spaces or splits mid-word!)
 *  - Explicit breath spaces in CJK lyrics (e.g. "今年豐收農作物 全部售出")
 *  - Trailing parenthetical ad-libs (e.g. "(Air, air)", "(who?)")
 *  - Balanced aesthetic line breaking with strong orphan prevention
 */

const CJK_CHAR_RE = /[\u2e80-\u9fff\u3040-\u30ff\uac00-\ud7af\uf900-\ufaff]/;
const STRONG_PUNCT_AFTER_RE = /[，。！？；：、,.!?;:—–]$/;
const ENGLISH_CLAUSE_STARTERS = new Set([
  'and', 'but', 'or', 'so', 'then', 'when', 'while', 'where', 'what', "what's",
  'who', "who's", 'which', 'that', "that's", 'if', 'though', 'although', 'unless',
  'because', 'cause', "'cause", 'until', 'since', 'before', 'after', 'without',
  'between', 'through', 'into', 'like', 'with', 'just', 'never', 'always',
]);

export function isCjkChar(ch = '') {
  return CJK_CHAR_RE.test(ch);
}

export function isLatinWordChar(ch = '') {
  return /[a-zA-Z0-9\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u1e00-\u1eff'’\-]/.test(ch);
}

/**
 * Estimates real horizontal visual width in "CJK full-width em" units.
 * CJK char = 1.0, typical Latin char = ~0.52, narrow char = ~0.28.
 */
export function measureVisualUnits(text = '') {
  let u = 0;
  for (const ch of String(text || '')) {
    if (isCjkChar(ch)) u += 1.0;
    else if (ch === ' ') u += 0.3;
    else if (/[ilI1.,'’!|:;()[\]]/.test(ch)) u += 0.28;
    else if (/[WMmwQGOD]/.test(ch)) u += 0.72;
    else if (/[A-Z]/.test(ch)) u += 0.62;
    else u += 0.5;
  }
  return u;
}

/**
 * Splits trailing parenthetical backing vocals / ad-libs so they never wreck main line balance.
 */
export function splitAdlib(raw = '') {
  const s = String(raw || '').trim();
  const m = s.match(/^(.*?)\s*(\([^()]{1,42}\)|（[^（）]{1,24}）)\s*$/);
  if (m && m[1].trim().length >= 2) {
    return { main: m[1].trim(), adlib: m[2].trim() };
  }
  return { main: s, adlib: null };
}

/**
 * Tokenizes a lyric string into indivisible visual tokens:
 *  - Latin/numeric words stay WHOLE (never split mid-word across lines!)
 *  - CJK characters become single-char tokens so Chinese phrases stay animatable & clean
 *  - Leading/trailing punctuation stays attached to its word/character
 *  - Returns { text, type: 'word'|'cjk'|'space', units, spaceBefore, spaceAfter, hasPunctEnd, isAdlib? }
 */
export function tokenizeMultilingual(raw = '') {
  const src = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!src) return [];

  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    // Space token: marks gap & potential breath break
    if (ch === ' ') {
      if (tokens.length > 0) {
        tokens[tokens.length - 1].spaceAfter = true;
      }
      i++;
      continue;
    }

    // CJK character
    if (isCjkChar(ch)) {
      let text = ch;
      let j = i + 1;
      // Attach closing Chinese/English punctuation tightly to this character
      while (j < src.length && /[，。！？；：、,.!?;:）」』”’》】\)]/.test(src[j])) {
        text += src[j];
        j++;
      }
      tokens.push({
        text,
        clean: ch,
        type: 'cjk',
        units: measureVisualUnits(text),
        spaceBefore: i > 0 && src[i - 1] === ' ',
        spaceAfter: j < src.length && src[j] === ' ',
        hasPunctEnd: STRONG_PUNCT_AFTER_RE.test(text),
      });
      i = j;
      continue;
    }

    // Opening punctuation attached tightly to following CJK char or Latin word
    let prefix = '';
    const spaceBeforeToken = i > 0 && src[i - 1] === ' ';
    if (/[（「『“‘《【\(]/.test(ch)) {
      prefix = ch;
      i++;
      if (i >= src.length) {
        tokens.push({
          text: prefix,
          clean: '',
          type: 'punct',
          units: measureVisualUnits(prefix),
          spaceBefore: spaceBeforeToken,
          spaceAfter: false,
          hasPunctEnd: false,
        });
        break;
      }
    }

    const cur = src[i];
    if (prefix && isCjkChar(cur)) {
      let text = prefix + cur;
      let j = i + 1;
      while (j < src.length && /[，。！？；：、,.!?;:）」』”’》】\)]/.test(src[j])) {
        text += src[j];
        j++;
      }
      tokens.push({
        text,
        clean: cur,
        type: 'cjk',
        units: measureVisualUnits(text),
        spaceBefore: spaceBeforeToken,
        spaceAfter: j < src.length && src[j] === ' ',
        hasPunctEnd: STRONG_PUNCT_AFTER_RE.test(text),
      });
      i = j;
      continue;
    }

    if (isLatinWordChar(cur)) {
      let word = '';
      let j = i;
      while (j < src.length && isLatinWordChar(src[j])) {
        word += src[j];
        j++;
      }
      let suffix = '';
      while (j < src.length && /[,.!?;:，。！？；：、）\)"”’\]]/.test(src[j])) {
        suffix += src[j];
        j++;
      }
      const full = prefix + word + suffix;
      tokens.push({
        text: full,
        clean: word,
        type: 'word',
        units: measureVisualUnits(full),
        spaceBefore: spaceBeforeToken,
        spaceAfter: j < src.length && src[j] === ' ',
        hasPunctEnd: STRONG_PUNCT_AFTER_RE.test(full),
      });
      i = j;
      continue;
    }

    // Standalone symbol/punctuation
    const sym = prefix + cur;
    if (tokens.length > 0 && !prefix && /[,.!?;:，。！？；：、]/.test(cur)) {
      tokens[tokens.length - 1].text += cur;
      tokens[tokens.length - 1].units += measureVisualUnits(cur);
      tokens[tokens.length - 1].hasPunctEnd = true;
    } else {
      tokens.push({
        text: sym,
        clean: sym,
        type: 'punct',
        units: measureVisualUnits(sym),
        spaceBefore: i - prefix.length > 0 && src[i - prefix.length - 1] === ' ',
        spaceAfter: i + 1 < src.length && src[i + 1] === ' ',
        hasPunctEnd: STRONG_PUNCT_AFTER_RE.test(sym),
      });
    }
    i++;
  }

  // Ensure optical spacing flag between adjacent Latin words AND CJK<->Latin boundaries
  for (let k = 0; k < tokens.length - 1; k++) {
    const a = tokens[k];
    const b = tokens[k + 1];
    a.gapToNext = a.spaceAfter || b.spaceBefore || (a.type === 'word' && b.type === 'word');
    a.scriptSwitchAfter = (a.type === 'cjk' && b.type === 'word') || (a.type === 'word' && b.type === 'cjk');
  }
  if (tokens.length > 0) {
    tokens[tokens.length - 1].gapToNext = false;
    tokens[tokens.length - 1].scriptSwitchAfter = false;
  }

  return tokens;
}

/**
 * Scores a candidate line break BETWEEN tokens[idx] and tokens[idx + 1].
 * Higher score = more natural, aesthetically pleasing break point.
 */
function breakAffinity(tokens, idx) {
  const prev = tokens[idx];
  const next = tokens[idx + 1];
  if (!next) return -9999;

  // Strong punctuation pause (comma, question mark, period, dash)
  if (prev.hasPunctEnd) return 110;

  // Script transition: CJK <-> English (e.g., "你想要知道" | "what's the difference...")
  if (prev.scriptSwitchAfter) return 96;

  // Explicit breath space inside CJK lyrics (e.g., "今年豐收農作物" | "全部售出")
  if (prev.type === 'cjk' && next.type === 'cjk' && prev.spaceAfter) return 92;

  // Natural English clause starter before conjunction / preposition
  if (next.type === 'word') {
    const low = next.clean.toLowerCase();
    if (ENGLISH_CLAUSE_STARTERS.has(low)) return 46;
  }

  // Standard space between Latin words
  if (prev.type === 'word' && next.type === 'word') return 18;

  // Last resort: break between CJK characters (avoid tiny 1-char breaks)
  return 4;
}

function segmentUnits(tokens, start, end) {
  let total = 0;
  for (let i = start; i < end; i++) {
    total += tokens[i].units;
    if (i < end - 1) {
      if (tokens[i].scriptSwitchAfter) total += 0.35;
      else if (tokens[i].gapToNext) total += 0.28;
    }
  }
  return total;
}

/**
 * Splits a lyric token array into aesthetically balanced lines using dynamic programming
 * so that:
 *  - Words NEVER break mid-letter
 *  - Chinese/English switches break cleanly onto new lines
 *  - Punctuation & Chinese breath spaces trigger natural line breaks
 *  - 1-char / 1-tiny-word orphans are strongly avoided
 */
export function breakTokensIntoLines(tokens, mode = 'smart') {
  if (!Array.isArray(tokens) || tokens.length === 0) return [];
  const totalUnits = segmentUnits(tokens, 0, tokens.length);

  // Target ideal max units per line based on break mode
  const maxSingleUnits = mode === 'compact' ? 9.5 : mode === 'wide' ? 16.5 : 12.2;
  const targetLineUnits = mode === 'compact' ? 8.2 : mode === 'wide' ? 14.0 : 10.6;
  const hardMaxUnits = mode === 'compact' ? 11.2 : mode === 'wide' ? 19.5 : 14.2;

  // Always check if there is a VERY strong natural break (script switch or Chinese breath space or punctuation)
  // even when totalUnits is slightly above compact threshold, e.g. "你想要知道 what's..."
  const hasScriptSwitch = tokens.some((t, i) => i < tokens.length - 1 && t.scriptSwitchAfter);
  const hasCjkBreath = tokens.some(
    (t, i) => i < tokens.length - 1 && t.type === 'cjk' && tokens[i + 1].type === 'cjk' && t.spaceAfter
  );

  // Pure short phrase stays elegantly on 1 crisp centered line
  if (
    totalUnits <= maxSingleUnits &&
    !(hasScriptSwitch && totalUnits > 8.6) &&
    !(hasCjkBreath && totalUnits > 8.8)
  ) {
    return [tokens.map((t, idx) => ({ ...t, globalIndex: idx }))];
  }

  // Decide desired line count (2 or 3 max for long rap lines, rarely 4)
  let lineCount = 2;
  if (totalUnits > hardMaxUnits * 2.15) lineCount = 4;
  else if (
    totalUnits > hardMaxUnits * 1.45 ||
    (mode !== 'wide' && hasScriptSwitch && totalUnits > hardMaxUnits * 1.2)
  ) {
    lineCount = 3;
  }

  // If mixed CJK + English has a clear switch right at the front (like "你想要知道 | what's the difference between me and you")
  // keep the CJK clause together on line 1, then aesthetically balance the rest!
  if (hasScriptSwitch && mode !== 'wide') {
    const switchIdx = tokens.findIndex((t, i) => i < tokens.length - 1 && t.scriptSwitchAfter);
    const leftUnits = segmentUnits(tokens, 0, switchIdx + 1);
    const rightUnits = segmentUnits(tokens, switchIdx + 1, tokens.length);
    if (leftUnits >= 2.0 && leftUnits <= hardMaxUnits && rightUnits >= 2.0) {
      const leftLine = tokens.slice(0, switchIdx + 1).map((t, i) => ({ ...t, globalIndex: i }));
      const rightSub =
        rightUnits <= hardMaxUnits
          ? [tokens.slice(switchIdx + 1)]
          : dpBalanceSplit(tokens.slice(switchIdx + 1), rightUnits > hardMaxUnits * 1.75 ? 3 : 2, targetLineUnits, hardMaxUnits);
      const offset = switchIdx + 1;
      let cursor = offset;
      const rightLines = rightSub.map((seg) => {
        const mapped = seg.map((t) => ({ ...t, globalIndex: cursor++ }));
        return mapped;
      });
      return [leftLine, ...rightLines];
    }
  }

  const rawLines = dpBalanceSplit(tokens, lineCount, targetLineUnits, hardMaxUnits);
  let cursor = 0;
  return rawLines.map((seg) => seg.map((t) => ({ ...t, globalIndex: cursor++ })));
}

function dpBalanceSplit(tokens, k, targetUnits, hardMaxUnits) {
  const n = tokens.length;
  if (k <= 1 || n <= 1) return [tokens];
  const clampedK = Math.min(k, n);

  // Best cost to split tokens[0..i) into parts
  const INF = 1e12;
  const dp = Array.from({ length: clampedK + 1 }, () => new Array(n + 1).fill(INF));
  const prevCut = Array.from({ length: clampedK + 1 }, () => new Array(n + 1).fill(-1));
  dp[0][0] = 0;

  for (let parts = 1; parts <= clampedK; parts++) {
    for (let end = parts; end <= n; end++) {
      for (let start = parts - 1; start < end; start++) {
        if (dp[parts - 1][start] >= INF) continue;
        const u = segmentUnits(tokens, start, end);
        const segLen = end - start;

        // Avoid extreme overflow or tiny ugly 1-char / 1-short-word orphans
        let cost = Math.pow(u - targetUnits, 2) * 2.2;
        if (u > hardMaxUnits) cost += Math.pow(u - hardMaxUnits, 2) * 18;
        if (parts === clampedK && u < 2.2 && n >= 4) cost += 260;
        if (segLen === 1 && u < 1.6 && n >= 4) cost += 320;
        // Prefer slightly top-heavy or evenly balanced lines over tiny top + huge bottom
        if (parts === 1 && u < 2.4 && n >= 5) cost += 120;

        // Subtract reward for natural break right before `start`
        if (start > 0) {
          cost -= breakAffinity(tokens, start - 1) * 1.4;
        }

        const total = dp[parts - 1][start] + cost;
        if (total < dp[parts][end]) {
          dp[parts][end] = total;
          prevCut[parts][end] = start;
        }
      }
    }
  }

  // Reconstruct splits
  const out = [];
  let curEnd = n;
  for (let parts = clampedK; parts >= 1; parts--) {
    const start = prevCut[parts][curEnd];
    if (start < 0) return [tokens];
    out.unshift(tokens.slice(start, curEnd));
    curEnd = start;
  }
  return out;
}

/**
 * High-level helper returning { lines, adlib, maxLineUnits, totalTokens }.
 */
export function layoutLyric(rawText = '', breakMode = 'smart') {
  const { main, adlib } = splitAdlib(rawText);
  const tokens = tokenizeMultilingual(main);
  const lines = breakTokensIntoLines(tokens, breakMode);
  let maxLineUnits = 0;
  for (const ln of lines) {
    let u = 0;
    for (let i = 0; i < ln.length; i++) {
      u += ln[i].units;
      if (i < ln.length - 1) {
        if (ln[i].scriptSwitchAfter) u += 0.35;
        else if (ln[i].gapToNext) u += 0.28;
      }
    }
    if (u > maxLineUnits) maxLineUnits = u;
  }
  return {
    main,
    adlib,
    tokens,
    lines,
    totalTokens: tokens.length,
    maxLineUnits,
  };
}

/**
 * Computes balanced CSS font-size based on actual longest broken line's visual width
 * (CJK full-width vs Latin half-width accurate!).
 */
export function getLyricFontSizeCss(maxLineUnits = 6, lineCount = 1, userScale = 1.15) {
  let base;
  if (maxLineUnits <= 6.5 && lineCount === 1) base = 'clamp(3.3rem, 7.8vw, 6.2rem)';
  else if (maxLineUnits <= 9.5) base = 'clamp(2.7rem, 6.2vw, 4.9rem)';
  else if (maxLineUnits <= 12.5) base = 'clamp(2.2rem, 4.9vw, 4.0rem)';
  else if (maxLineUnits <= 15.5) base = 'clamp(1.85rem, 4.0vw, 3.2rem)';
  else base = 'clamp(1.55rem, 3.2vw, 2.55rem)';
  return `calc(${base} * ${userScale})`;
}
