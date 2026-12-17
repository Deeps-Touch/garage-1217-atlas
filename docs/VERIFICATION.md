# 验证记录 · GARAGE 1217 车模图鉴 v0.1

日期：2026-12-17。环境：Windows，Chrome headless（D3D11 / WebGL2），Playwright-core，视口 1440×980 / 390×844。所有测试脚本在 `app/tests/`；原始日志在 `reports/`。

## 站点与仓库

- 独立新仓库：`garage-1217-atlas`。主站 `garage-1217` 与旧 `car-livery-viewer` 未被本仓库修改。
- 本地预览端口 7336（被占用时自动 +1）；主站用 7327，互不干扰。

## 3D 浏览器实测（本地生产构建，逐个车型）

| 顺序 | 车型 | 结果 | 导航→3D就绪（含网络） |
|---:|---|---|---:|
| 1 | 华境 S | OK | 1.57 s（暖启动首屏，含浏览器、字体首次） |
| 2 | 问界 M9 | OK | 3.07 s |
| 3 | 小米 YU7 | OK | 0.89 s |
| 4 | 小米 SkyNomad N90 | OK | 2.25 s |
| 5 | 兰博基尼 Aventador | OK | 3.12 s |
| 6 | 迈巴赫 S 580 | OK | 3.28 s |
| 7 | AMG W14 | OK | 1.43 s |
| 8 | 保时捷 911 GT3 R | OK | 1.69 s |
| 9 | 尊界 V800 | OK | 4.57 s |
| 10 | 小米 SU7 Ultra | OK | 4.80 s |
| 11 | 问界 M7 | OK | 3.53 s |
| 12 | 尊界 S800 | OK | 6.02 s |

每辆返回 `?car=<id>` 独立导航并等待 `window.__atlas.getState().id === id` 且 UI 进度浮层消失；12/12 通过、控制台 0 错误、0 页面异常。均为本地 127.0.0.1 HTTP 的实测；**没有把它当成线上公网测速**。

- 首屏网络：仅 1 个 GLB 请求 `huajing.glb`（2.39 MB），其余 11 辆的 GLB 在点选前不请求。
- GLB 内部已内嵌所有贴图；海报 12 张 WebP 共约 425 KB（单张约 26–40 KB），另有正侧 / 后斜棚拍 24 张共约 650 KB（点开预览时才加载）。
- 交互：点「侧面」后读取 `window.__atlas.getState()` 视角 yaw/pitch 有变化；拖动旋转后 yaw 145.2°、pitch 2.0°、auto=false；双击复位。`?car=` 深链有效；键盘 ←/→ 换车、Esc 关弹窗；搜索 “lambo” 剩 1 车；分类「赛车」3 车。
- 手机 390×844：小米 SU7 Ultra 成功实时 3D，无横向溢出，底部「车型目录 · 12」抽屉可展开；无页面异常。未做真实 iOS/Android 真机测试。

## 轻量化实测

| | 大小 |
|---|---:|
| 主站 6 辆原色原 GLB 合计 | 96.85 MB（4.27 / 20.85 / 15.37 / 6.51 / 21.92 / 27.93） |
| 6 辆在 atlas 内的 GLB | 37.43 MB（2.39 / 8.47 / 6.18 / 2.75 / 8.38 / 9.26） |
| 新下载 6 辆 atlas GLB | 31.27 MB（11.20 / 3.92 / 3.77 / 5.00 / 2.87 / 4.51） |
| 全 12 辆 atlas GLB | **68.71 MB** |
| JS 传输（gzip） | 约 225 KB |
| CSS 传输（gzip） | 约 5.7 KB |

- 主站六车逐车包围盒核对（three.js `Box3` 世界包围盒）：全部在合法公路车尺度 2.0–5.6m 长、1.1–1.9m 高（SkyNomad 2.57m 含高车顶，另注）。
- 原始下载未改：`assets-src/extras/**`、主站 `app/public/models/**` 以及 Sketchfab 下载 zip 均只读使用。
- 纹理与几何混合压缩，个别车型（S800/V800/M9/SU7 Ultra）为控制体积比首轮减面更激进；这些车在 1440 和 390 截图可辨，但不再与主站高精母版 1:1 像素相同。对模型精度敏感的场景应回主站或原始 GLB。

## 未纳入本版的下载车

| 原始 zip / 模型 | 原因 |
|---|---|
| bmw-m4-widebody / bmw_m4_modified_widebody_knitro_builds.glb | 源文件世界包围盒约 23.7×10.0×6.7 单位，多个车身网格在空间上异常分离；原文件本身如此，轻量查看器无法稳定正确显示，未发布坏模型。 |
| mercedes-amg-gt3-redbull / mercedes_benz_amg_gt3_red_bull.glb | 压后仍 17.31 MB、贴图占 14.09 MB；继续强压会损坏 Red Bull 原涂装，放弃以守住轻量目标。 |
| bmw-m4-gt3 / bmw_m4_gt3_nic.glb | 原始 113.6 MB / 七十二万三角面；简化后仍 9.62 MB 且 72 万面，压不下去不符合轻量定位。保留在原始下载与 `assets-src/extras`。 |
| 其余仅解包 | amg-gt3/widebody 之外还解包了 mclaren-p1、maybach-s-class-2021 等，仅为候选调查，未进入图鉴、未提交站点。 |

（以上「压后」数字来自尝试阶段的 `tools/atlas-existing/work/*.stats.json`；这些 GLB 已从 `app/public/models/extras` 删除，不随站点发布。）

## 诚实边界

- Headless 截图、DOM 状态与真实 GPU WebGL 渲染都已验证，但没做人工长时间帧率拨测、没做真实手机网络/真机测试。
- 页面上的「本次加载实测」是当前浏览器会话实测（含本地网络与缓存状态不同会影响数字），并非营销分。
- 华境 S 图鉴版不加载主站 Livery 贴图，为原厂白漆；其余原模型漆/涂装直接继承。
- 小米 YU7 原模型轮圈白边、SU7 Ultra 偏白的灯组/轮圈和部分材质简化观感来自原素材；未用换色掩盖。
- 图鉴版只读展示，不转动车轮/不响应驾驶输入（非游戏版）。

## 首次打开实际传输对比（同一台机器，1440×980，headless Chrome，公网主站 vs 本地 figure）

脚本 `app/tests/bench-first-load.cjs`；先各访问一次预热，再用新上下文各跑一次。结果文件 `reports/audit/first-load-benchmark.json`。

| | GARAGE 1217 主站 | 本图鉴 |
|---|---:|---:|
| 首屏传输（performance.transferSize 合计，含 HTML/JS/CSS/字体/海报/模型） | **22.26 MB** | **3.67 MB** |
| 首屏 GLB 文件 | car.glb 全尺寸痛车展示车（HTTP content-length 6.57 MB） | huajing.glb 2.39 MB 原色轻量版 |
| 首屏资源数 | 32 | 23 |
| 首屏立即使用的模型数量 | 1 个完整高模 | 1 个减面模型 |

约 **6.1 倍** 的首屏传输差（22.26 / 3.67）。**注意**：主站首屏展示的是当前「绯红终章」痛车高模，而图鉴是原色轻量静态件；两者功能/精度目标不同，这不是等精度优劣测试。主站还提供完整车库与赛道，二者是互补差异，不删减主站。

本机本地 HTTP 导航→3D 就绪（12 次独立导航）见上表 0.5–6.0 s；公网首屏显示主站全部依赖下载完毕约 6.0 s / 图鉴本地约 5.3 s（后者含脚本固定等待 5 s 后再统计，所以不要拿这两个 wallMs 做速度比）。最终以传输字节数作公平对照，并保留原始 JSON 可复查。

## 线上部署复核（2026-12-17）

- 独立仓库：https://github.com/Deeps-Touch/garage-1217-atlas （public，main）。提交 `93ad6850c8a65735ab59c48cf28de53d6ffc0e8b` 包含最终站点与验证说明。
- GitHub Pages：legacy 从 main 根目录发布，状态 `built`，HTTPS 强制开启；线上首页引用的 JS `index-BsK0QZZY.js` / CSS `index-CYeJyU5R.css` 与本机 `app/dist` 完全同名同大小。
- **线上真实 Chrome 复测**：12/12 辆车 `?car=<id>` 逐个加载成功；首屏网络仅 1 个 GLB（huajing.glb）；控制台 0 错误。线上首次就绪约 0.50–6.56 s（含本地到 GitHub Pages 的 CDN 路径延迟；小米 SU7 Ultra 最长 6.56 s）。
- 线上桌面 1440 全页 / 关于弹窗 / 海报弹窗 / 搜索“lambo”→1 辆 / 分类「赛车」→3 辆 / 键盘导航均通过；线上手机 390×844（小米 SU7 Ultra）3D 加载成功、目录抽屉可打开、0 页面异常。
- 浏览器线上截图：`reports/shots/live-hub.png`、`live-aito-m9.png`、`live-xiaomi-skynomad.png`、`live-full.png`、`live-mobile.png`、`live-mobile-list.png`、`live-about.png`、`live-poster-modal.png`。
- 主站继续在线 https://deeps-touch.github.io/garage-1217/ ，其仓库 `Deeps-Touch/garage-1217` 与旧项目未改。主站本地修复启动器已在 7327 实测：服务已运行时再次运行 CMD，直接打印复用地址并 exit 0（不再 EADDRINUSE）。
