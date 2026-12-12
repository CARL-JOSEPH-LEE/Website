# 小宇宙开发指南

[回到项目首页](../README.md) · [在线体验](https://8sora8.com/) · [更新记录](../CHANGELOG.md) · [历史版本](https://github.com/CARL-JOSEPH-LEE/Website/releases)

## 从哪里改起

在仓库根目录运行 `npm run dev`，打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。源码预览只需要 Node.js 20.19 或以上版本。预览服务器以 [src/](../src/) 为站点根目录。直接打开 `src/index.html` 也能播放音乐，实时频谱需要通过 HTTP 或 HTTPS 访问。

| 想修改 | 入口 |
| --- | --- |
| 自我介绍、兴趣、参赛记录、外链、歌单 | [src/index.html](../src/index.html) |
| Pink、Purple、Cyan 配色，手机布局与动效 | [src/styles.css](../src/styles.css) |
| 约会灵感、开场白、问题与挑战，播放器、键盘和偏好设置 | [src/app.js](../src/app.js) |
| 歌曲链接、播放位置、列表循环、单曲循环与随机顺序 | [src/listening.js](../src/listening.js) |
| 频段、峰值、切歌过渡与宽屏波形 | [src/spectrum.js](../src/spectrum.js) |
| 歌单音频、各平台的独立图标 | [src/assets/audio/](../src/assets/audio/) · [src/assets/icons/](../src/assets/icons/) |
| 头像、标签页图标、分享卡片与生成的合图 | [src/assets/](../src/assets/) |
| 历史图片原件 | [originals/](../originals/) |
| 媒体处理、构建和本地预览 | [tools/](../tools/) |
| 源码预览、发布文件和播放器检查 | [tests/](../tests/) |
| README 封面、GitHub 分享卡片与页面截图 | [docs/images/](images/) |

改个人资料时，记得核对 `src/index.html` 头部的描述、Open Graph、Twitter 卡片和 JSON-LD。结构化数据里的 `Person.sameAs` 应与「我的链接」一致。

修改内联脚本、JSON-LD 或内联样式后，运行 `npm run sync:csp`，让源文件中的内容安全策略匹配新内容。发布构建还会按最终 HTML 重新计算一次。

## 更新歌单与图标

### 只改曲名、艺人或顺序

[歌单源文件](../src/index.html)中的 `#musicLibrary` 同时供播放器、无脚本页面、[预览服务器](../tools/serve.cjs)和[构建脚本](../tools/build.cjs)使用。曲名写在链接文字里，艺人填在 `data-artist`，播放顺序取决于链接顺序。

```html
<li><a href="assets/audio/2.mp3" data-wave="1" data-seconds="299" data-artist="dj TAKA">True Blue</a></li>
```

- 调整顺序时，连同属性一起移动整条 `<li>`。首曲有变化时，同步更新 `#trackName` 里的初始曲名和版本名。
- **保留原曲的文件名**。播放链接和续听记录都用文件名里的数字标识歌曲。换成另一首歌时，请给它一个新编号，避免旧链接指向错误的歌曲。
- `data-wave` 是波形图的行号，`data-seconds` 是播放前显示的时长。两者由工具写入，播放后以浏览器报告的时长为准。
- 现有[基础检查](../tests/site.test.cjs)会核对 `1.mp3` 到 `11.mp3` 的顺序。改变顺序、数量或文件名时，一并核对[浏览器检查](../tests/browser.cjs)中的曲目、循环播放和时长预期。

### 更换音频或平台图标

1. 把 MP3 放在 `src/assets/audio/`，文件名使用不重复的正整数。以第 12 首歌为例，在歌单里填写 `href="assets/audio/12.mp3"`、艺人和曲名。构建后它的公开地址为 `/12.mp3`。
2. 平台图标放在 `src/assets/icons/`。使用边长为偶数、最大 64 × 64 像素的正方形 WebP。在 `#linksGrid` 中引用对应文件，例如 `src="assets/icons/github.webp"`。
3. 确认本机能运行 `ffmpeg`、`ffprobe` 和 ImageMagick 7 的 `magick`，再执行以下命令。

```sh
npm run prepare:media
```

只换图标时可以运行 `npm run prepare:media -- --icons-only`。这条命令只用 ImageMagick，沿用已有波形和时长，不会重新解码歌单。

把源素材和下列文件的变更一起提交。日常预览和 Netlify 构建直接读取生成结果，无需安装这些媒体工具。

| 文件 | 生成内容 |
| --- | --- |
| [src/index.html](../src/index.html) | 每首歌对应的波形行号和时长 |
| [src/assets/channels-1x.webp](../src/assets/channels-1x.webp) | 普通屏幕使用的图标合图。每行 26 × 26 像素，与扣除边框后的图标显示区域一致 |
| [src/assets/channels.webp](../src/assets/channels.webp) | 高分屏和旧浏览器使用的原尺寸图标合图。两份 WebP 编码后都逐像素校验可见颜色和透明度 |
| [src/assets/waves.webp](../src/assets/waves.webp) | 每首歌一行的音量包络 |
| [tools/media.json](../tools/media.json) | 相对 `src/` 的路径、行序、尺寸或时长，以及 SHA-256 摘要 |

[路径与歌单规则](../tools/files.cjs)供媒体工具、预览服务器和构建脚本共用。发布构建按文件名和摘要匹配素材。如果只换了源文件，未重新生成合图，变更的图标会单独加载，变更的曲目会暂时失去预计算时长和波形。若合图本身与清单不匹配，构建会报错，重新生成后再构建。

## 分享链接与续听

| 入口 | 点播放时从哪里开始 |
| --- | --- |
| [主页](https://8sora8.com/) | 本机上一次保存的位置。首次访问时从歌单第一首开始 |
| [`#track=9`](https://8sora8.com/#track=9) | `9.mp3` 的开头 |
| [`#track=9&t=108`](https://8sora8.com/#track=9&t=108) | `9.mp3` 的第 108 秒，即 1:48 |

分享参数写在 URL 的 `#` 之后，浏览器请求页面时不会把它们发给服务器。复制的链接只保留站点路径、曲目和可选的整秒数。播放前只显示歌名和起点，`audio` 没有 `src`。打开分享链接本身不会覆盖已有的续听记录。

[播放规则](../src/listening.js)优先读取有效链接，其次读取 `radioBookmark`，最后兼容旧版 `trackIndex`。找不到歌曲或链接格式有误时沿用本机记录。合法曲号配上超出曲长的整秒数时从头播放。切到另一首歌会清除原来的分享片段。

播放时利用 `timeupdate` 事件约每 15 秒保存一次进度，暂停、完成跳转或切到后台时也会保存。开头不足 5 秒和最后 5 秒只记歌名对应的编号。下次访问时仍需手动播放。

单曲循环只在自然结束时重复，上一首和下一首始终可以手动切歌。随机播放按轮洗牌，连续向前时每轮每首歌只出现一次，相邻两轮也会避开首尾重复。播放器最多保留三轮顺序，主动点选另一首歌会重排。播放模式会保存，随机顺序只在当前页面有效。

## 播放器的三种图形

| 看到的图形 | 数据来源 | 何时绘制 |
| --- | --- | --- |
| 曲名旁的彩色频谱 | Web Audio 的频域数据，按对数划分为 28 个频段 | 播放时随音乐变化，暂停时定格 |
| 宽屏播放器中间的曲线 | 同一次采样的时域数据 | 支持悬停的宽屏设备启用氛围动效时，随节拍向两侧传出微光 |
| 进度条上方的波形预览 | 从整首歌预先计算的音量包络 | 进度条可用后，鼠标悬停或手指拖动时显示 |

[媒体工具](../tools/prepare-media.cjs)把每首歌解码为 8 kHz 单声道采样，均分为 320 段。每段计算均方根值，再以该曲第 98 百分位为基准归一化。[样式](../src/styles.css)只在预览时用 84 × 22 像素的窗口显示目标位置附近的片段。进度条底色标出当前播放点所在的连续缓冲区。

频谱分析与音频输出分开。Canvas 将 28 根柱条合成一条路径，依次填充底色、高光和分段纹理。分析器不可用时仍可原生播放，Canvas 不可用时用 HTML 柱条绘制频谱。页面进入后台会停止绘制，静音或音量归零后会等峰值消退再停止采样。

### 键盘、动效与隐私

- 从个人介绍、播放器曲名或宽屏上的「歌单」按钮展开歌单。方向键在曲目间移动，↑ 和 ↓ 跟随实际列数。`Home` 和 `End` 跳到首尾，`Enter` 播放，`Tab` 在控件间移动，`Esc` 关闭并将焦点还给原来的入口。支持 Media Session 的设备还可用系统媒体按键。
- 关闭「氛围动效」仍保留主频谱。系统设为减少动态效果时，页面减少落心并停用背景渐变过渡、结果星芒、播放器倾斜和宽屏波形。
- 主题、曲目、续听位置、播放模式、音量、静音和动效偏好保存在本机 `localStorage`。存储不可用时仍能操作。页面脚本没有接入分析埋点或上传接口。
- 禁用 JavaScript 时，个人资料和外链仍然可见，页尾「私藏电台」可直接打开音乐。设备不支持网页音量调节时，使用设备音量键。

## 构建与部署

**直接部署**　从 [最新 Release](https://github.com/CARL-JOSEPH-LEE/Website/releases/latest) 下载 `*-dist.zip` 和 `SHA256SUMS.txt`，核对压缩包的 SHA-256 后解压。将 `index.html`、`assets/` 和同级的其他文件一起发布到站点根目录。压缩包已包含 11 首歌和 Netlify 的 `_headers` 配置。

**从源码构建**　推荐 Node.js 24，与 [netlify.toml](../netlify.toml) 保持一致。先停止占用同一端口的源码预览，再在仓库根目录运行以下命令。

```sh
npm ci --omit=dev
npm run build
npm run preview
```

打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/) 查看 `dist/`。两个预览命令都支持通过环境变量 `PORT` 指定端口。

当前站点使用 Netlify 从 `main` 自动发布到 [8sora8.com](https://8sora8.com/)。构建环境设置 `NODE_ENV=production`，运行 `node tools/build.cjs`，发布目录为 `dist/`。无需手改或提交这个目录。

- **发布文件**　构建时将 `listening.js` 合入 `app.js`，频谱仍按需加载。esbuild 负责压缩 JS 和 CSS、转换脚本语法。构建会生成带内容哈希的资源和文本的 Brotli、gzip 副本。重复构建时按块比较音频，只重写有变化的 MP3。
- **缓存**　生成的 `_headers` 要求 HTML 重新验证，带哈希的资源可缓存一年，MP3 可缓存一天。Netlify 负责线上压缩协商与音频分段传输。
- **换域名**　同步修改 [src/index.html](../src/index.html) 中的 canonical、分享信息和结构化数据，以及 [src/robots.txt](../src/robots.txt)、[src/sitemap.xml](../src/sitemap.xml)、[构建脚本](../tools/build.cjs)和[站点检查](../tests/site.test.cjs)里的网址。更新后运行 `npm run sync:csp`。

### 读取构建体积

在 `npm run build` 之后运行下面的命令，可以复核首页列出的数据。

```sh
node -p "require('./dist/build-manifest.json').page"
```

`page.requests` 统计 HTML、CSS、主脚本、头像和一张图标合图。浏览器通过 `<picture>` 在两种分辨率间选择一张。`page.brotliBytes` 按 1× 及以下的图标合图计，`page.highDpiBytes` 按更高像素密度计。文本按 Brotli 计算，图片按 WebP 文件大小计算。WebP 标签页图标不超过 512 字节时内嵌在 HTML 中。

统计不含 HTTP 头、备用 PNG 图标、分享卡片、频谱模块、音乐与波形图。波形图单列在 `page.waveformBytes`，各文本文件的原始和压缩体积见 `transfers`。`text` 汇总了包括频谱模块在内的全部文本，所以与首次加载量不同。

### 生成部署包

在 [package.json](../package.json) 和锁文件里同步版本号，安装开发依赖，然后运行[打包工具](../tools/release.cjs)。

```sh
npm ci
npm run release:pack
```

工具会重新构建，按文件名排序，将本次构建清单中的文件和清单本身写入 `release/DJCARL-Website-v<版本号>-dist.zip`，并在同一目录生成 `SHA256SUMS.txt`。文件时间和权限固定，音频按流写入。`dist/` 下的其他临时文件不会进入压缩包。打包命令只生成本地文件，不会推送 Git 标签或发布 Release。

发布时，可对照[线上构建清单](https://8sora8.com/build-manifest.json)中的 `version` 和资源文件名核对部署结果。下载 ZIP 后，在文件所在目录用 `sha256sum -c SHA256SUMS.txt` 核验，也可以在 PowerShell 里运行 `Get-FileHash .\*-dist.zip -Algorithm SHA256`，与清单中的摘要比对。

## 检查改动

基础检查覆盖歌单、分享与续听优先级、随机播放、资源体积、缓存、压缩和音频分段。已执行过 `npm ci --omit=dev` 时，可直接运行 `npm test`。

```sh
npm ci
npm test
```

如果还改动了播放器、键盘交互或响应式布局，可继续运行仓库提供的 Playwright 检查。

```sh
npx playwright install chromium
npm run test:browser
```

安装好浏览器后，`npm run check` 可依次执行两组检查。两组检查各自构建临时发布目录，完成后会清理音频副本并关闭服务。浏览器检查成功时，报告保存在 `test-results/browser.json`。

## 仓库展示素材

[宽幅封面](images/cover.jpg)和 [GitHub 分享图](images/social-preview.jpg)中的 11 道星环取自歌单里 11 首曲子的音量包络，每首 320 段。图片是静态快照，更新曲目时不会自动重绘。更换 GitHub 分享图后，还需在仓库的 **Settings → General → Social preview** 中上传新图。

网站分享时使用 [src/assets/share-card.jpg](../src/assets/share-card.jpg)。[docs/](./) 和 [originals/](../originals/) 下的图片均不进入网站构建产物。
