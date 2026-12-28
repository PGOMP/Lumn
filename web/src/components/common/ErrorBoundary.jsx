import React from 'react';
import { pickLang } from '../../i18n/I18nContext.jsx';

const STORAGE_KEY = 'pg-music-settings-v1';

function readSavedLang() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw)?.language || 'zh-TW' : 'zh-TW';
  } catch {
    return 'zh-TW';
  }
}

/**
 * Top-level React crash shield.
 * Prevents white/black blank screens if any component, lyric parser, or WebGL shader throws.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || String(error || '未知界面异常'),
    };
  }

  componentDidCatch(error, info) {
    try {
      console.error('[Lumn ErrorBoundary]', error, info?.componentStack);
    } catch {
      // ignore
    }
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  handleSafeMode = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      parsed.rippleEnabled = false;
      parsed.backgroundEffect = 'none';
      parsed.lightFlashEnabled = false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  handleResetAll = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const lang = readSavedLang();
    const tr = (tw, cn, en) => pickLang(lang, tw, cn, en);

    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#04040a] p-6 text-white">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/[0.06] p-7 text-center shadow-2xl backdrop-blur-xl">
          <img
            src="/lumn-icon.png"
            alt="Lumn"
            className="mx-auto mb-4 h-12 w-12 rounded-2xl border border-white/10 shadow-lg"
          />
          <h1 className="text-lg font-semibold text-white">
            {tr('介面發生異常，已自動攔截', '界面遇到了小故障，已自动拦截', 'Something went wrong')}
          </h1>
          <p className="mt-2 break-words text-xs leading-relaxed text-white/60">
            {this.state.message}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full rounded-full bg-indigo-500 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-400"
            >
              {tr('立即恢復介面（保留所有設定）', '立即恢复界面（保留所有设置）', 'Recover UI (Keep Settings)')}
            </button>
            <button
              type="button"
              onClick={this.handleSafeMode}
              className="w-full rounded-full border border-white/15 bg-white/[0.06] py-2.5 text-xs font-medium text-white/85 transition hover:bg-white/12"
            >
              {tr('安全模式重新啟動（關閉水波與光效）', '安全模式重启（关闭水波与光效）', 'Restart in Safe Mode')}
            </button>
            <button
              type="button"
              onClick={this.handleResetAll}
              className="w-full rounded-full py-2 text-[11px] text-white/45 transition hover:text-white/80"
            >
              {tr('重設預設設定並重新整理', '重置默认设置并刷新', 'Reset Settings & Reload')}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
