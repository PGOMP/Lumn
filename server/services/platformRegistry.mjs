/**
 * 模式 A：主流音乐平台接口注册表（预留统一跳转接口与 OAuth 扩展槽位）
 * - 当前初版优先走模式 B（Windows SMTC 后台自动探测）实时联动各平台桌面版/网页版。
 * - 后续接入官方 API（如 Spotify Web API / Apple MusicKit）时，只需补全对应 connector 配置。
 */
export const PLATFORM_REGISTRY = [
  {
    id: 'spotify',
    name: 'Spotify',
    shortName: 'Spotify',
    accent: '#1DB954',
    webUrl: 'https://open.spotify.com/',
    desktopProtocol: 'spotify:',
    smtcMatchKeywords: ['spotify'],
    apiStatus: 'ready-stub',
    apiNote: '已预留 OAuth 2.0 PKCE 跳转接口；填入 Client ID 即可启用官方直连控歌。目前可直接通过模式 B 自动同步 Spotify 桌面版/网页版。',
    authConfig: {
      requiredKeys: ['SPOTIFY_CLIENT_ID'],
      redirectPath: '/api/platforms/spotify/callback',
      scopes: ['user-read-playback-state', 'user-modify-playback-state', 'user-read-currently-playing'],
    },
  },
  {
    id: 'youtube-music',
    name: 'YouTube Music',
    shortName: 'YT Music',
    accent: '#FF2D2D',
    webUrl: 'https://music.youtube.com/',
    desktopProtocol: null,
    smtcMatchKeywords: ['chrome', 'msedge', 'firefox', 'brave', 'youtube'],
    apiStatus: 'ready-stub',
    apiNote: 'YouTube Music 暂无官方个人播放控制公开 API；已预留跳转入口，且打开浏览器播放时模式 B 可直接抓取歌名、封面与进度。',
    authConfig: {
      requiredKeys: [],
      redirectPath: '/api/platforms/youtube-music/callback',
      scopes: [],
    },
  },
  {
    id: 'apple-music',
    name: 'Apple Music',
    shortName: 'Apple',
    accent: '#FA243C',
    webUrl: 'https://music.apple.com/',
    desktopProtocol: 'itmss://',
    smtcMatchKeywords: ['applemusic', 'itunes', 'apple'],
    apiStatus: 'ready-stub',
    apiNote: '已预留 Apple MusicKit JS 跳转接口槽位；使用 Windows Apple Music 客户端播放时模式 B 自动兼容。',
    authConfig: {
      requiredKeys: ['APPLE_MUSIC_DEVELOPER_TOKEN'],
      redirectPath: '/api/platforms/apple-music/callback',
      scopes: ['library-read', 'playback'],
    },
  },
  {
    id: 'netease',
    name: '网易云音乐',
    shortName: '网易云',
    accent: '#EC4141',
    webUrl: 'https://music.163.com/',
    desktopProtocol: 'orpheus://',
    smtcMatchKeywords: ['cloudmusic', 'netease'],
    apiStatus: 'ready-stub',
    apiNote: '已预留客户端唤起协议与网页入口；开启客户端播放（并在客户端开启系统媒体控制）后模式 B 可自动同步。',
    authConfig: {
      requiredKeys: [],
      redirectPath: '/api/platforms/netease/callback',
      scopes: [],
    },
  },
  {
    id: 'qq-music',
    name: 'QQ 音乐',
    shortName: 'QQ音乐',
    accent: '#31C27C',
    webUrl: 'https://y.qq.com/',
    desktopProtocol: null,
    smtcMatchKeywords: ['qqmusic', 'tencent'],
    apiStatus: 'ready-stub',
    apiNote: '已预留平台入口与后续扩展槽位；播放时如客户端上报 SMTC，模式 B 会自动捕捉。',
    authConfig: {
      requiredKeys: [],
      redirectPath: '/api/platforms/qq-music/callback',
      scopes: [],
    },
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    shortName: 'SoundCloud',
    accent: '#FF5500',
    webUrl: 'https://soundcloud.com/',
    desktopProtocol: null,
    smtcMatchKeywords: ['soundcloud'],
    apiStatus: 'ready-stub',
    apiNote: '已预留 OAuth 接口槽位与直达链接；网页端播放时模式 B 自动捕捉。',
    authConfig: {
      requiredKeys: ['SOUNDCLOUD_CLIENT_ID'],
      redirectPath: '/api/platforms/soundcloud/callback',
      scopes: ['non-expiring'],
    },
  },
];

export function getPlatformsWithStatus(activeSessions = []) {
  return PLATFORM_REGISTRY.map((p) => {
    const matchedSession = activeSessions.find((s) =>
      p.smtcMatchKeywords.some((kw) => String(s.id || '').toLowerCase().includes(kw))
    );
    return {
      ...p,
      detectedViaSmtc: Boolean(matchedSession),
      smtcSession: matchedSession || null,
      connectedApi: false,
    };
  });
}

export function getPlatformById(id) {
  return PLATFORM_REGISTRY.find((p) => p.id === id) || null;
}
