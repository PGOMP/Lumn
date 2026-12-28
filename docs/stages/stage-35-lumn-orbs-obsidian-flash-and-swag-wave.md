# Stage 35 — 逆推 IG `Lumn + Verci`：游走光团边框、纯黑剧场、3 套重做闪光与抑扬顿挫 Swag 波浪

## 1. 参考视频拆解（`https://www.instagram.com/share/FQDzEnSfq` → `@arkcurates` `Lumn + Verci`）

通过实际截取连续播放帧（`step_8_shot_6`、`step_39_shot_1..4`），逆推出 3 个核心视觉秘密：
1. **边框不是 spinning `conic-gradient` 贴纸，而是真实的圆角光纤 + 独立游走光团（`Lumn`）**：底层极细深蓝发光管贴合四边圆角，亮点光团沿着真实周长连续移动，同时向纯黑屏幕内部投射大范围柔和 LED 溢光，绝无贴图接缝。
2. **极致的纯 OLED 黑底 (`#000000`)**：关闭杂雾与波纹背景，仅靠四周光团溢光、微弱底边反射与精致歌词撑起高级暗室氛围。
3. **抑扬顿挫的歌词重音节奏（`Verci`）**：不是全句均匀正弦晃，而是焦点词强起落、已唱词柔化回落。

---

## 2. 本阶段改动明细

| 文件 | 变更说明 |
|------|----------|
| [AmbientEdgeGlow.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/AmbientEdgeGlow.jsx) | **彻底重写为高 DPI `<canvas>` 物理周长光效引擎**：沿圆角矩形周长实时采样 `sampleRoundedRect()`，驱动 **3 颗独立速度/方向游走的等离子光团**（白炽核心 + 丝滑连续拖尾 + 向屏内扩散的柔和 LED 溢光）；实测修复首版拖尾圆头接缝圆点（改用 `lineCap: 'butt'` + 双倍采样密度 `34–44` 段）及纯黑模式底边溢光矩形截断线（改用 `scale(1, 0.28)` 椭圆径向渐隐）。保留 `光团环游` / `四边涌动` / `静谧呼吸` 三档。 |
| [MusicLightFlash.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/MusicLightFlash.jsx) | **彻底重做 3 套一眼可区分的架构**并移至 `z-[38]`（避免被边框盖住）：<br>• **`四边光瀑` (`edges`)**：四边聚光从边框向内猛扑，中心保持纯黑。<br>• **`氛围光场` (`pulse`)**：中心扩出电影感双色径向光环 + 脉冲扩散圆环。<br>• **`电音频闪` (`club`)**：每拍自动奇偶交替对角探照光束（左上+右下 ↔ 右上+左下）+ 重拍微白曝光轻闪。 |
| [usePlaybackEngine.js](file:///c:/Users/user/Desktop/music/web/src/hooks/usePlaybackEngine.js) | 下调鼓点自适应阈值（`1.28 → 1.14`、下限 `0.18 → 0.13`）并补充柔和低频起伏托底 `softLift`，避免压缩过的 Spotify 流行/R&B 曲目鼓点漏检；同时在用户图一反馈里发现当时网页端未挂接系统音频（按钮仍显示「捕捉系统音频」）。 |
| [WaveChars.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/WaveChars.jsx)、[index.css](file:///c:/Users/user/Desktop/music/web/src/index.css)、[VerciLyrics.jsx](file:///c:/Users/user/Desktop/music/web/src/components/reactbits/VerciLyrics.jsx) | 升级为 **非对称 Swag 抑扬顿挫波浪**（`22%` 快扬 + `44%` 浮顶微顿 + `74%` 重落收稳）；在 `VerciLyrics` 中给当前焦点词传入 **`emphasis = 1.55`**（已唱词 `0.48`、未唱词 `0.16`），继续锁死周期/延迟保持 Stage 34 零抽搐。 |
| [App.jsx](file:///c:/Users/user/Desktop/music/web/src/App.jsx)、[ImmersiveModeView.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/ImmersiveModeView.jsx)、[MirroredAmbientView.jsx](file:///c:/Users/user/Desktop/music/web/src/components/views/MirroredAmbientView.jsx)、[QuickAppearancePanel.jsx](file:///c:/Users/user/Desktop/music/web/src/components/overlays/QuickAppearancePanel.jsx)、[SettingsDrawer.jsx](file:///c:/Users/user/Desktop/music/web/src/components/overlays/SettingsDrawer.jsx) | 新增 **`纯黑剧场` (`obsidian`)** 模式（放入 `设置 → 外观`、`外观速调` 及右上角特效循环键 `极光 → 丝绸 → 纯黑 → 纯净`），锁定纯 `#000000` OLED 黑底并增强光团溢光与底边反射；抬高 `smartFlashMul` 低谷下限至 `0.24x` 避免闪光在自动模式下几乎消失；更新 3 套闪光模式的直观说明文字。 |

---

## 3. 验证与打磨结果

- **首次浏览器实测（`1280×800`，0 控制台报错、0 非后端请求失败）**：
  - `纯黑剧场` + `光团环游`（`step_502_shot_1` / `t2`）高度还原 `Lumn + Verci` 纯黑暗室质感，两帧之间光团明显沿圆角边缘移动；`here` / `cobalt blue` 呈现清晰的焦点重音扬起效果（`step_519_shot_9`）。
  - 3 套闪光模式空间分布已明显区分（四边向内 / 中心光环 / 角落对角光束）；*诚实说明*：内置无鼓点 Demo 合成波本身偏平缓，所以在纯网页未接 Spotify 真歌音频时闪光较克制，实机 `PG.exe` 自动接通 WASAPI 真实鼓点后冲击感会明显更强。
  - **巡检发现并立刻热修复的两处细节**：光团拖尾圆头接缝圆点（已改为 `butt` + 密采样）与纯黑模式底边椭圆截断微线（已改为 `scale(1, 0.28)` 完整径向渐隐）。
- **最终打包与根目录部署**：由本回合最终 `vite build` 与 `electron-builder --win portable` 完成并覆盖 [PG.exe](file:///c:/Users/user/Desktop/music/PG.exe)。
