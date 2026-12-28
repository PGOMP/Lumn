import { useCallback, useEffect, useRef, useState } from 'react';
import { pickLang } from '../i18n/I18nContext.jsx';

const IGNORED_VER_KEY = 'lumn-ignored-update-version';
const DEFAULT_VERSION = '1.0.3';
const DEFAULT_REPO = 'PGOMP/Lumn';
const DEFAULT_RELEASES_URL = `https://github.com/${DEFAULT_REPO}/releases`;

function parseSemver(ver) {
  const clean = String(ver || '').trim().replace(/^v/i, '').split('-')[0];
  const parts = clean.split('.').map((n) => Number.parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function isNewerVersion(remote, local) {
  const a = parseSemver(remote);
  const b = parseSemver(local);
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

async function fetchReleaseFallback(currentVersion) {
  try {
    const res = await fetch(`https://api.github.com/repos/${DEFAULT_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (res.status === 404) {
      return { ok: true, hasUpdate: false, currentVersion, latestVersion: currentVersion, repo: DEFAULT_REPO, checkedAt: Date.now(), message: '仓库暂无已发布的 Release 版本' };
    }
    if (!res.ok) {
      return { ok: false, hasUpdate: false, currentVersion, repo: DEFAULT_REPO, checkedAt: Date.now(), error: `检查更新失败（HTTP ${res.status}）` };
    }
    const json = await res.json();
    const tagName = String(json.tag_name || '').trim();
    const latestVersion = tagName.replace(/^v/i, '');
    const assets = Array.isArray(json.assets) ? json.assets : [];
    const installer = assets.find((a) => /setup.*\.exe$/i.test(String(a?.name || ''))) || assets.find((a) => /\.exe$/i.test(String(a?.name || ''))) || null;
    return {
      ok: true,
      hasUpdate: Boolean(latestVersion && isNewerVersion(latestVersion, currentVersion)),
      currentVersion,
      latestVersion: latestVersion || currentVersion,
      tagName,
      releaseName: String(json.name || tagName || `v${latestVersion}`),
      releaseNotes: String(json.body || '').trim(),
      publishedAt: json.published_at || '',
      releaseUrl: String(json.html_url || DEFAULT_RELEASES_URL),
      downloadUrl: String(installer?.browser_download_url || json.html_url || `${DEFAULT_RELEASES_URL}/latest`),
      assetName: installer?.name || '',
      assetSize: Number(installer?.size || 0),
      repo: DEFAULT_REPO,
      checkedAt: Date.now(),
    };
  } catch {
    return { ok: false, hasUpdate: false, currentVersion, repo: DEFAULT_REPO, checkedAt: Date.now(), error: '无法连接到 GitHub，请检查网络' };
  }
}

export function useAppUpdater({ onNotify, lang = 'zh-TW' } = {}) {
  const tr = useCallback((tw, cn, en) => pickLang(lang, tw, cn, en), [lang]);
  const desktopApi =
    typeof window !== 'undefined' ? window.lumnDesktop || window.pgDesktop || null : null;

  const [appInfo, setAppInfo] = useState({
    name: 'Lumn',
    version: DEFAULT_VERSION,
    repo: DEFAULT_REPO,
    releasesUrl: DEFAULT_RELEASES_URL,
  });
  const [status, setStatus] = useState('idle'); // 'idle' | 'checking' | 'available' | 'up-to-date' | 'error'
  const [updateInfo, setUpdateInfo] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState(0);
  const autoCheckedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    if (desktopApi?.getAppInfo) {
      desktopApi
        .getAppInfo()
        .then((info) => {
          if (mounted && info?.version) setAppInfo((prev) => ({ ...prev, ...info }));
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, [desktopApi]);

  const checkUpdates = useCallback(
    async ({ manual = false } = {}) => {
      setStatus('checking');
      setErrorMessage('');
      let result = null;
      try {
        if (desktopApi?.checkForUpdates) {
          result = await desktopApi.checkForUpdates();
        } else {
          const resp = await fetch('/api/update-check').catch(() => null);
          if (resp && resp.ok) {
            result = await resp.json();
          } else {
            result = await fetchReleaseFallback(appInfo.version);
          }
        }
      } catch {
        result = await fetchReleaseFallback(appInfo.version);
      }

      setLastCheckedAt(Date.now());
      if (!result || !result.ok) {
        const err = result?.error || tr('檢查更新失敗，請稍後再試', '检查更新失败，请稍后再试', 'Update check failed');
        setStatus('error');
        setErrorMessage(err);
        if (manual) onNotify?.(err, 3200);
        return result;
      }

      if (result.hasUpdate) {
        setUpdateInfo(result);
        setStatus('available');
        let ignoredVer = '';
        try {
          ignoredVer = localStorage.getItem(IGNORED_VER_KEY) || '';
        } catch {
          // ignore storage errors
        }
        if (manual || ignoredVer !== result.latestVersion) {
          setModalOpen(true);
        }
        return result;
      }

      setUpdateInfo(result);
      setStatus('up-to-date');
      if (manual) {
        const curV = result.currentVersion || appInfo.version;
        onNotify?.(
          result.message === '仓库暂无已发布的 Release 版本'
            ? tr('儲存庫尚無已發布的 Release 版本', '仓库暂无已发布的 Release 版本', 'No published releases found')
            : result.message || tr(`目前已是最新版本 v${curV}`, `当前已是最新版本 v${curV}`, `You are up to date (v${curV})`),
          2600
        );
      }
      return result;
    },
    [desktopApi, appInfo.version, onNotify, tr]
  );

  // Silent one-time auto check 4.5s after launch
  useEffect(() => {
    if (autoCheckedRef.current) return undefined;
    const id = setTimeout(() => {
      autoCheckedRef.current = true;
      checkUpdates({ manual: false });
    }, 4500);
    return () => clearTimeout(id);
  }, [checkUpdates]);

  const openExternal = useCallback(
    async (url) => {
      const safe = String(url || '').trim();
      if (!safe.startsWith('https://')) return;
      if (desktopApi?.openExternal) {
        await desktopApi.openExternal(safe);
      } else {
        window.open(safe, '_blank', 'noopener,noreferrer');
      }
    },
    [desktopApi]
  );

  const ignoreCurrentUpdate = useCallback(() => {
    if (updateInfo?.latestVersion) {
      try {
        localStorage.setItem(IGNORED_VER_KEY, updateInfo.latestVersion);
      } catch {
        // ignore storage errors
      }
      onNotify?.(
        tr(
          `已忽略 v${updateInfo.latestVersion} 的自動提醒`,
          `已忽略 v${updateInfo.latestVersion} 的自动提醒`,
          `Skipped automatic reminder for v${updateInfo.latestVersion}`
        ),
        2400
      );
    }
    setModalOpen(false);
  }, [updateInfo, onNotify, tr]);

  const dismissModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const reopenUpdateModal = useCallback(() => {
    if (updateInfo?.hasUpdate) setModalOpen(true);
  }, [updateInfo]);

  return {
    appInfo,
    status,
    updateInfo,
    errorMessage,
    lastCheckedAt,
    modalOpen,
    checkUpdates,
    openExternal,
    ignoreCurrentUpdate,
    dismissModal,
    reopenUpdateModal,
  };
}
