# Stage 37 · rAF 连续相位海浪引擎与智能乐段导演系统

## 1. 背景与根因

用户反馈两个核心体验问题：
1. **海浪歌词依然不够丝滑**（即使 Stage 34 锁定了速度）。
2. **智能动态高潮模式行为怪异、不够智能**，且大幅度的动态波动直接拖垮了海浪歌词的观感。

排查后定位到 6 个根因：
- **海浪 CSS 架构缺陷**：`CSS @property` 过渡 + `@keyframes lyricWaveChar` 读取 `calc(var(--wave-amp) * ...)` 会将 Chromium 推离 GPU 合成器、触发主线程每帧样式重算；且多段 `cubic-bezier` 关键帧导致速度折点（不连续加速度）。
- **强调权重跳变与焦点重置**：`VerciLyrics.jsx` 此前在 `isRevealed`/`isCurrent` 切换时大幅跳变 `wordEmphasis`（`0.16 → 1.55 → 0.48`）并让未揭示模糊词也参与抖动；同时 `WaveGlyph` / `WaveIcon` 初版把 `emphasis` 放进带 `unregisterWaveNode` 清理的同一个 `useEffect`，每次焦点变化都会卸载节点、清零 `transform` 并重置平滑插值。
- **Windows 位图 Emoji 闪烁**：对 Segoe UI Emoji 做旋转/缩放会出现像素栅格抖动。
- **60s 滑动分位数失忆**：旧版动态检测器使用 60s `p20/p92` 窗口，遇到 60s 长副歌时 `p20` 会爬升到副歌响度，反而把副歌误判成主歌。
- **瞬态鼓点污染与启动假地板**：`beatPulse` 污染乐段判断且 `shortTermERef` 初始值为硬编码 `0.2`，在首帧真实音频到来时（实测模拟暴露）将曲目地板锁死在 `0.18` 长达 3 分钟，导致 `FlatWall` 飙到 `1.00`、`verse1` 误判为 `chorus (0.73)`。
- **播放引擎循环频繁重建**：`usePlaybackEngine.js` 的 `tick()` 此前依赖 `smtcState` 对象引用，每次 SMTC 轮询都会 teardown/重建 `rAF`；同时歌词抖动被耦合进剧烈的高潮倍率区间。

## 2. 架构改造

### 2.1 单例直写 DOM 海浪引擎（`web/src/utils/waveEngine.js` + `WaveChars.jsx`）
- 新增共享 `requestAnimationFrame` 引擎 `waveEngine.js`，彻底取代 CSS `@keyframes + @property` 逐字海浪驱动：
  - **连续相位积分**：`phi += omega * dt`，动态调速/强度永不重置相位、不可能跳帧。
  - **C∞ 双谐波涌浪 + 导数斜率倾角**：垂直位移 `sin(phase) + 0.28 * sin(0.52 * phase - 0.7)`，倾斜角正比于一阶导数 `cos(...)`（波峰/波谷自然放平，波腰顺坡微倾）。
  - **零 React 重渲染**：每帧直接写 GPU `translate3d(...) rotate(...)` 到已挂载节点；对 `isEmoji` 节点仅写 `translate3d` 避免 Windows 位图闪烁。
  - **平滑低通滤波**：振幅/倾角/速度与每词 `curEmp` 在循环内按指数低通平滑。
- **`WaveChars.jsx` 拆分生命周期**：注册/注销（仅 mount/unmount）与参数更新（`absIdx`/`emphasis`/`isEmoji`）拆成两个 `useEffect`，确保词焦点从 `1.24` 过渡到 `0.72` 时不触发卸载归零，完整走 `empSmooth` 曲线。
- **`VerciLyrics.jsx` / `BlurText.jsx` / `PerspectiveLyrics.jsx` 接入**：
  - 未揭示模糊词保持静止（`wordWaveOn = isWaveActive && isRevealed`）；
  - 平滑强调区间（`!isRevealed ? 0.2 : isCurrent ? 1.24 : 0.72`）；
  - 传递 `isEmoji={emojiVariant === 'emoji'}`。

### 2.2 整曲记忆乐段导演系统（`web/src/hooks/usePlaybackEngine.js`）
- **首帧真实音频播种**：`shortTermERef`/`shortFullnessRef` 默认 `0`，在首帧 `rawEnergy >= 0.045` 时直接用真实音频初始化地板与天花板，消除 `0.2` 假锚点。
- **3 分钟记忆整曲包络**：地板下降 `tau=4.0s` / 上升 `tau=180s`，天花板上升 `tau=2.2s` / 下降 `tau=180s`；以 `1.5s` 乐句响度与频谱丰满度（`0.72 / 0.28`）驱动，彻底剔除 `beatPulse` 噪声。
- **动态范围置信度融合**：以 `energyConf = clamp((rawSpread - 0.05) / 0.14, 0, 1)` 在平坦曲风中枢（`0.42`）与整曲归一化之间平滑过渡，避免突变断层与压缩响度砖墙曲目误判 `chorus`。
- **6s 暖机 + 非对称响应 + 迟滞乐段状态机**：进入 `chorus ≥ 0.68` / 退出 `< 0.56`、进入 `verse ≤ 0.34` / 退出 `> 0.44`，驻留 `1.6s` 才切换 `songSection`（`verse` / `build` / `chorus` → `舒缓主歌` / `情绪推进` / `副歌高潮`）。
- **持久化单 `rAF` 循环**：`useEffect(..., [])` + `engineLoopRef` 彻底消除 SMTC 轮询引发的循环重启；`audioEnergy`/`beatPulse` 加 delta 阈值节流。

### 2.3 灯光/海浪解耦与乐段 UI（`App.jsx`、`QuickAppearancePanel.jsx`、`SettingsDrawer.jsx`）
- 灯光维持强对比戏剧感（`smartFxMul` / `smartFlashMul`），海浪歌词独立解耦为柔和呼吸区间（`smartShakeMul: 0.68x ~ 1.22x`，强度上限 `1.25`，速度始终锁定用户设置）。
- 面板展示 `当前乐段`（`舒缓主歌` / `情绪推进` / `副歌高潮`）、`34%` / `68%` 分界刻度以及 `灯光 X.Xx` / `海浪 X.Xx` 实时倍率。

## 3. 验证记录

### 3.1 离线 5 曲风动态仿真（`sim_stage37_dynamic.mjs`）
修正 `0.2` 假锚点后全部 5 类曲风通过：
- `PopWith60sChorus`：`intro -> verse (0.42)`、`verse1 -> build (0.56)`、`chorus_60s -> chorus (1.00, 0 抖动)`、`verse2 -> verse (0.00)`、`outro -> verse (0.00)`
- `FlatWall`：`part1 -> verse (0.42)`、`part2 -> build (0.44)`（全程不误判 `chorus`）
- `QuietBallad`：`intro -> verse (0.42)`、`verse1 -> build (0.52)`、`chorus -> chorus (1.00)`、`verse2 -> verse (0.00)`
- `LoudEDM`：`verse1 -> verse (0.42)`、`drop -> chorus (1.00)`、`break -> verse (0.00)`、`drop2 -> chorus (1.00)`
- `ImmediateChorusStart`：`chorus1 -> verse (0.42)`、`verse -> verse (0.00)`、`chorus2 -> chorus (1.00)`

### 3.2 Web 构建与浏览器实测
- `npm --prefix web run build` 通过（`dist/assets/index-07j6qjCY.js` `703.82 kB`，`dist/assets/index-DeuB4pO5.css` `56.97 kB`，耗时 `5.70s`）。
- 浏览器（`http://localhost:5173/`）实测零 JS/React 运行报错：
  - `Verci` 活跃歌词字符 (`"Breathe in the silence after midnight"`) 间隔 400ms 采样显示真实行波传播：波谷 `a` 由 `y=2.99px, rot=-0.07deg` 演进为 `y=-0.24px, rot=-1.30deg`，无任何 CSS `lyricWaveChar` 绑定。
  - 未揭示模糊词（`opacity: 0.14; filter: blur(4.2px)`）包含 `0` 个活跃波浪变换节点。
  - `设置 → 外观` 临时开启 `智能动态高潮模式` 后，`当前乐段：情绪推进`、`灯光倍率：1.13x`、`海浪倍率：0.99x` 及 `34%` / `68%` 刻度渲染整齐无重叠；核验后已恢复默认关闭状态。

### 3.3 便携版 `PG.exe` 部署与健康检查
- `npx electron-builder --win portable` 成功构建 `release\PG.exe`（退出码 `0`）。
- 已覆盖部署至根目录 `C:\Users\user\Desktop\music\PG.exe`（`111,806,941` bytes，mtime `2026-12-28 20:58:35`）并启动（包装 PID `2948`，6 个进程稳定运行）。
- `GET http://127.0.0.1:3001/api/health` 于 `5s` 返回 `{"ok":true,"service":"pg-music-server","platform":"win32","smtcBridgeStatus":"starting"}`。
- `logs/pg-app.log` 确认：`backend healthy on port 3001 after 600ms`、`globalShortcut Ctrl+Shift+L registered=true`。

## 4. 遗留小项
- `SettingsDrawer.jsx` 里 `智能动态高潮模式` 关闭态副标题仍写着旧版文案“按整曲分位数自动联动…”，后续随界面迭代一并更新为“按整曲包络与乐段识别自动联动…”，不影响当前算法运行。
