<h1 align="center">DJ CARL · 李忠恕的小宇宙</h1>

<p align="center">听 11 首私藏选曲，看看我写的代码、参加的比赛和写下的诗。</p>
<p align="center"><a href="https://8sora8.com/">在线体验</a> · <a href="#development">本地开发</a> · <a href="#deployment">自动部署</a> · <a href="https://github.com/CARL-JOSEPH-LEE/Website/releases">版本记录</a> · <a href="LICENSE">代码许可</a></p>

<p align="center"><a href="https://8sora8.com/"><img src="assets/share-card.jpg" width="960" alt="DJ CARL 的私藏电台，黑胶唱盘与橙色唱片标签" /></a></p>

<h2>一页介绍，也是一间私藏电台</h2>

<ul>
  <li>唱盘封面采用响应式 WebP。新访客从余烬橙开始，也可选择玫瑰粉、紫夜或冰青。老访客的配色随本机偏好恢复。</li>
  <li>电台待播时展示当前曲目的离线 RMS 音量轮廓。播放后，Web Audio 和 Canvas 呈现 28 个对数频段及峰值，暂停时定格。</li>
  <li>完整播放器：11 首歌单显示音频原始标签中的真实曲名，支持进度定位、音量与静音、自动下一首；支持的设备可通过 Media Session 查看歌名、艺人并控制播放。</li>
  <li>滚过首屏后，播放器停靠在顶部。小唱盘随播放转动，封面悬停与节拍反馈遵循动效开关和系统减少动态效果设置。</li>
  <li>作品区收录第一届 CACC 总决赛安全赛道第十名与银奖、开源 AoF GTO 求解器和五绝《清室夜吟》，分别直达官方证书、代码与原诗。</li>
  <li>唱片背面列出个人兴趣，话题卡支持抽取见面灵感、问题和小挑战，也可以复制卡片或开场白。</li>
</ul>

<h2>实现与隐私</h2>

<p>HTML、CSS、JavaScript 原生实现，无框架、无后端、无第三方浏览器运行依赖。页面脚本、样式、图片和音频均从本站加载，不依赖外部字体或脚本 CDN。</p>

<p>首次播放前不请求 MP3，也不创建音频分析器。构建原样复制音频。播放期间复用一个音频图，暂停、切到后台或移出频谱可视区时停止取样和绘制。桌面与手机分别加载合适尺寸的唱盘封面，站内托管字体与图像。</p>

<p>项目代码不接入分析埋点或上传接口。主题、上次曲目、音量、静音和动效偏好保存在本机 localStorage；禁用存储仍可使用。音量与动效开关在歌单面板中，关闭装饰动效会保留音乐频谱。</p>

<h2 id="development">本地开发</h2>

<p>要求 Node.js 20.19 或更新版本，推荐使用与 Netlify 一致的 Node.js 24。在项目目录启动开发预览，无需先安装依赖：</p>

<pre><code>npm run dev</code></pre>

<p>访问 <a href="http://127.0.0.1:4173/">http://127.0.0.1:4173/</a>。实时频谱请通过 HTTP 或 HTTPS 使用；直接打开 index.html 时，播放器使用原生音频路径。</p>

<p>安装构建依赖，生成并预览发布目录：</p>

<pre><code>npm ci --omit=dev
npm run build
npm run preview</code></pre>

<p><a href="https://esbuild.github.io/">esbuild</a> 只在构建时参与脚本压缩、语法转换与样式压缩，不进入网页运行时。dist 为生成目录，不要手工修改。</p>

<details>
<summary>需要验证改动时</summary>

<p>基础检查覆盖构建、资源引用、缓存规则、压缩和音频分段请求。浏览器检查覆盖配色、播放器状态、键盘操作、手机布局和兼容回退。</p>

<pre><code>npm ci
npm test
npx playwright install chromium
npm run test:browser</code></pre>

<p>npm run check 会连续运行基础与浏览器检查，结果存入已忽略的 test-results 目录。</p>
</details>

<h2 id="deployment">GitHub → Netlify → 8sora8.com</h2>

<p>当前 Netlify 项目已连接本仓库 main 分支，推送提交后自动构建并发布到 <a href="https://8sora8.com/">8sora8.com</a>。仓库中的 <a href="netlify.toml">netlify.toml</a> 固定构建命令、发布目录和 Node 版本；无需提交 dist。</p>

<pre><code>构建命令  node tools/build.cjs
发布目录  dist
构建环境  Node.js 24 / NODE_ENV=production</code></pre>

<p>构建生成资源内容哈希、Brotli/gzip 副本、build-manifest.json 和 Netlify _headers。HTML 重新验证，哈希资源长期缓存，MP3 保留可更新的有界缓存；CSP、nosniff 与 Referrer-Policy 提供轻量防护。Netlify 负责线上压缩协商与音频分段传输。</p>

<h2>换成你的故事</h2>

<table>
  <tr><th>位置</th><th>内容</th></tr>
  <tr><td>index.html</td><td>姓名、介绍、兴趣、社交入口、页面语义与分享信息</td></tr>
  <tr><td>styles.css</td><td>四种配色、响应式布局、唱盘与封面动效</td></tr>
  <tr><td>app.js</td><td>互动文案、偏好保存、播放器、真实频谱和兼容回退</td></tr>
  <tr><td>assets/</td><td>唱盘封面、原站星空、头像、图标、本地字体与分享卡片</td></tr>
  <tr><td>1.mp3 … 11.mp3</td><td>歌单原文件；更改数量时同步 app.js、HTML 说明与构建复制清单</td></tr>
  <tr><td>tools/、tests/</td><td>构建与本地预览工具、基础与浏览器检查</td></tr>
  <tr><td>netlify.toml、robots.txt、sitemap.xml</td><td>托管配置、爬虫规则与站点地图</td></tr>
</table>

<p>替换音频后，可在装有 FFmpeg 的本机运行 <code>node tools/track-preview.cjs 1.mp3</code>，将输出的时长与音量轮廓更新到 app.js 中的对应曲目。线上构建只使用存储好的数据。</p>

<p>换域名时同步 index.html 中的 canonical、分享与结构化数据，以及 robots.txt、sitemap.xml 和 tools/build.cjs 的站点地址。仓库根目录的历史 JPG/PNG 不参与发布，线上使用 assets 中的资源。</p>

<h2>兼容与许可</h2>

<p>歌单弹窗兼容缺少原生 dialog 的环境，复制支持 Clipboard API、传统选区和手动复制。音频分析不可用时使用原生播放。设备不支持网页音量控制时提示使用设备音量键。</p>

<p>唱盘主图由 ImageGen 为本站生成，诗歌封面取自仓库原有的 star.jpg。英文字标采用 <a href="https://github.com/google/fonts/tree/main/ofl/barlowcondensed">Barlow Condensed</a>，随附 <a href="assets/barlow-ofl.txt">SIL Open Font License</a>。</p>

<p>代码沿用仓库已有的 <a href="LICENSE">MIT License</a>。音频、头像及第三方平台图标的来源和授权需单独确认，代码许可不代表这些素材的授权证明；复用时请使用自己有权使用的素材。</p>
